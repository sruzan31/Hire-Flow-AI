import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Application, IApplication } from '../models/Application.model.js';
import { Job } from '../models/Job.model.js';
import { User } from '../models/User.model.js';
import { CandidateEvaluation } from '../models/CandidateEvaluation.model.js';

const updateTagsSchema = z.object({
  tags: z.array(z.string().trim()).default([]),
});

const assignRecruiterSchema = z.object({
  assignedTo: z.string().nullable().optional(),
});

const bulkActionSchema = z.object({
  applicationIds: z.array(z.string()).min(1, 'At least one application must be selected'),
  action: z.enum(['stage', 'tag', 'assign', 'reject']),
  payload: z.object({
    stage: z.string().optional(),
    tags: z.array(z.string()).optional(),
    assignedTo: z.string().nullable().optional(),
    note: z.string().optional(),
  }),
});

/**
 * Get workspace candidates with multi-facet filtering, duplicate detection, and search.
 */
export async function getCandidates(req: Request, res: Response): Promise<void> {
  try {
    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();
    if (!currentWorkspaceId) {
      res.status(400).json({ success: false, message: 'Workspace context is required' });
      return;
    }

    const {
      search,
      jobId,
      stage,
      tag,
      assignedTo,
      minScore,
      page = '1',
      limit = '25',
      sortBy = 'submittedAt',
      sortOrder = 'desc',
    } = req.query;

    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit as string, 10) || 25));
    const skip = (pageNum - 1) * limitNum;

    const query: any = { workspaceId: new mongoose.Types.ObjectId(currentWorkspaceId) };

    if (jobId && typeof jobId === 'string' && mongoose.Types.ObjectId.isValid(jobId)) {
      query.jobId = new mongoose.Types.ObjectId(jobId);
    }

    if (stage && typeof stage === 'string' && stage !== 'all') {
      query.status = stage;
    }

    if (tag && typeof tag === 'string' && tag !== 'all') {
      query.tags = tag;
    }

    if (assignedTo && typeof assignedTo === 'string') {
      if (assignedTo === 'unassigned') {
        query.assignedTo = { $exists: false };
      } else if (mongoose.Types.ObjectId.isValid(assignedTo)) {
        query.assignedTo = new mongoose.Types.ObjectId(assignedTo);
      }
    }

    if (minScore) {
      const min = parseInt(minScore as string, 10);
      if (!isNaN(min)) {
        query.aiScore = { $gte: min };
      }
    }

    if (search && typeof search === 'string' && search.trim()) {
      const term = search.trim();
      query.$or = [
        { candidateName: { $regex: term, $options: 'i' } },
        { candidateEmail: { $regex: term, $options: 'i' } },
        { skills: { $regex: term, $options: 'i' } },
      ];
    }

    const sort: any = {};
    const sortField = typeof sortBy === 'string' ? sortBy : 'submittedAt';
    sort[sortField] = sortOrder === 'asc' ? 1 : -1;

    const [applications, totalMatching, allWorkspaceEmails] = await Promise.all([
      Application.find(query)
        .populate('jobId', 'title department')
        .populate('assignedTo', 'name email avatarUrl')
        .populate('candidateId', 'avatarUrl')
        .sort(sort)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Application.countDocuments(query),
      Application.aggregate([
        { $match: { workspaceId: new mongoose.Types.ObjectId(currentWorkspaceId) } },
        { $group: { _id: '$candidateEmail', count: { $sum: 1 } } },
      ]),
    ]);

    // Construct duplicate map based on email occurrence across applications in the workspace
    const duplicateEmailSet = new Set<string>();
    for (const item of allWorkspaceEmails) {
      if (item.count > 1 && item._id) {
        duplicateEmailSet.add(item._id.toLowerCase());
      }
    }

    // Attach isDuplicate flag
    const enrichedCandidates = applications.map((app: any) => ({
      ...app,
      isDuplicate: duplicateEmailSet.has(app.candidateEmail?.toLowerCase()),
    }));

    res.status(200).json({
      success: true,
      data: {
        candidates: enrichedCandidates,
        pagination: {
          total: totalMatching,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(totalMatching / limitNum) || 1,
        },
        stats: {
          totalCandidates: totalMatching,
          duplicateCandidates: duplicateEmailSet.size,
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch candidates',
      error: (error as Error).message,
    });
  }
}

/**
 * Get comprehensive candidate profile with application history, scorecard, notes & activity timeline.
 */
export async function getCandidateProfile(req: Request, res: Response): Promise<void> {
  try {
    const applicationId = req.params.applicationId as string;
    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();

    if (!mongoose.Types.ObjectId.isValid(applicationId)) {
      res.status(400).json({ success: false, message: 'Invalid application ID' });
      return;
    }

    const application = await Application.findById(applicationId)
      .populate('jobId', 'title department screeningWeights requiredSkills preferredSkills pipelineStages')
      .populate('assignedTo', 'name email avatarUrl')
      .populate('candidateId', 'name email avatarUrl')
      .lean();

    if (!application) {
      res.status(404).json({ success: false, message: 'Candidate application not found' });
      return;
    }

    if (currentWorkspaceId && application.workspaceId.toString() !== currentWorkspaceId) {
      res.status(403).json({ success: false, message: 'Forbidden: Access to candidate from another workspace is denied' });
      return;
    }

    // Fetch related application history across the same workspace for this candidate email
    const [applicationHistory, evaluation] = await Promise.all([
      Application.find({
        workspaceId: application.workspaceId,
        candidateEmail: application.candidateEmail,
        _id: { $ne: application._id },
      })
        .populate('jobId', 'title department')
        .select('jobId status submittedAt aiScore aiRecommendation')
        .lean(),
      CandidateEvaluation.findOne({ applicationId: application._id }).lean(),
    ]);

    res.status(200).json({
      success: true,
      data: {
        candidate: application,
        applicationHistory,
        evaluation,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch candidate profile',
      error: (error as Error).message,
    });
  }
}

/**
 * Update tags for a candidate application.
 */
export async function updateCandidateTags(req: Request, res: Response): Promise<void> {
  try {
    const applicationId = req.params.applicationId as string;
    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();

    if (!mongoose.Types.ObjectId.isValid(applicationId)) {
      res.status(400).json({ success: false, message: 'Invalid application ID' });
      return;
    }

    const parsed = updateTagsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid tags data',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const application = await Application.findById(applicationId);
    if (!application) {
      res.status(404).json({ success: false, message: 'Application not found' });
      return;
    }

    if (currentWorkspaceId && application.workspaceId.toString() !== currentWorkspaceId) {
      res.status(403).json({ success: false, message: 'Forbidden' });
      return;
    }

    const oldTags = application.tags || [];
    application.tags = parsed.data.tags;

    // Log to activity timeline
    application.activityTimeline.push({
      action: 'tag_updated',
      performedBy: req.user?.userId ? new mongoose.Types.ObjectId(req.user.userId) : undefined,
      performerName: req.user?.doc?.name || req.user?.email || 'Recruiter',
      timestamp: new Date(),
      details: `Tags updated from [${oldTags.join(', ')}] to [${parsed.data.tags.join(', ')}]`,
      metadata: { oldTags, newTags: parsed.data.tags },
    });

    await application.save();

    res.status(200).json({
      success: true,
      message: 'Candidate tags updated successfully',
      data: { tags: application.tags, activityTimeline: application.activityTimeline },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update candidate tags',
      error: (error as Error).message,
    });
  }
}

/**
 * Assign recruiter to a candidate application.
 */
export async function assignRecruiter(req: Request, res: Response): Promise<void> {
  try {
    const applicationId = req.params.applicationId as string;
    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();

    if (!mongoose.Types.ObjectId.isValid(applicationId)) {
      res.status(400).json({ success: false, message: 'Invalid application ID' });
      return;
    }

    const parsed = assignRecruiterSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid assignment data',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const application = await Application.findById(applicationId);
    if (!application) {
      res.status(404).json({ success: false, message: 'Application not found' });
      return;
    }

    if (currentWorkspaceId && application.workspaceId.toString() !== currentWorkspaceId) {
      res.status(403).json({ success: false, message: 'Forbidden' });
      return;
    }

    let recruiterName = 'Unassigned';
    if (parsed.data.assignedTo) {
      const user = await User.findById(parsed.data.assignedTo);
      if (user) {
        recruiterName = user.name;
        application.assignedTo = user._id as any;
      }
    } else {
      application.assignedTo = undefined;
    }

    // Log to activity timeline
    application.activityTimeline.push({
      action: 'assigned',
      performedBy: req.user?.userId ? new mongoose.Types.ObjectId(req.user.userId) : undefined,
      performerName: req.user?.doc?.name || req.user?.email || 'Recruiter',
      timestamp: new Date(),
      details: `Candidate assigned to ${recruiterName}`,
      metadata: { assignedTo: parsed.data.assignedTo, recruiterName },
    });

    await application.save();

    res.status(200).json({
      success: true,
      message: `Candidate assigned to ${recruiterName}`,
      data: { assignedTo: application.assignedTo, activityTimeline: application.activityTimeline },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to assign recruiter',
      error: (error as Error).message,
    });
  }
}

/**
 * Bulk candidate actions: bulk stage update, bulk tag, bulk assign, bulk reject.
 */
export async function bulkCandidateAction(req: Request, res: Response): Promise<void> {
  try {
    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();
    if (!currentWorkspaceId) {
      res.status(400).json({ success: false, message: 'Workspace context is required' });
      return;
    }

    const parsed = bulkActionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid bulk action payload',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { applicationIds, action, payload } = parsed.data;

    const validIds = applicationIds
      .filter((id) => mongoose.Types.ObjectId.isValid(id))
      .map((id) => new mongoose.Types.ObjectId(id));

    const applications = await Application.find({
      _id: { $in: validIds },
      workspaceId: new mongoose.Types.ObjectId(currentWorkspaceId),
    });

    let updatedCount = 0;
    const actorId = req.user?.userId ? new mongoose.Types.ObjectId(req.user.userId) : undefined;
    const actorName = req.user?.doc?.name || req.user?.email || 'Recruiter';

    for (const app of applications) {
      if (action === 'stage' && payload.stage) {
        const oldStage = app.status;
        app.status = payload.stage;
        app.statusTimeline.push({
          stage: payload.stage,
          timestamp: new Date(),
          note: payload.note || 'Bulk stage update',
        });
        app.activityTimeline.push({
          action: 'stage_change',
          performedBy: actorId,
          performerName: actorName,
          timestamp: new Date(),
          details: `Stage updated in bulk from ${oldStage} to ${payload.stage}`,
          metadata: { fromStage: oldStage, toStage: payload.stage },
        });
        await app.save();
        updatedCount++;
      } else if (action === 'reject') {
        const oldStage = app.status;
        app.status = 'rejected';
        app.statusTimeline.push({
          stage: 'rejected',
          timestamp: new Date(),
          note: payload.note || 'Bulk rejection',
        });
        app.activityTimeline.push({
          action: 'stage_change',
          performedBy: actorId,
          performerName: actorName,
          timestamp: new Date(),
          details: `Rejected in bulk action`,
          metadata: { fromStage: oldStage, toStage: 'rejected' },
        });
        await app.save();
        updatedCount++;
      } else if (action === 'tag' && payload.tags) {
        const mergedTags = Array.from(new Set([...(app.tags || []), ...payload.tags]));
        app.tags = mergedTags;
        app.activityTimeline.push({
          action: 'tag_added',
          performedBy: actorId,
          performerName: actorName,
          timestamp: new Date(),
          details: `Tags added in bulk: ${payload.tags.join(', ')}`,
          metadata: { tagsAdded: payload.tags },
        });
        await app.save();
        updatedCount++;
      } else if (action === 'assign') {
        if (payload.assignedTo) {
          app.assignedTo = new mongoose.Types.ObjectId(payload.assignedTo);
        } else {
          app.assignedTo = undefined;
        }
        app.activityTimeline.push({
          action: 'assigned',
          performedBy: actorId,
          performerName: actorName,
          timestamp: new Date(),
          details: `Assigned via bulk action`,
          metadata: { assignedTo: payload.assignedTo },
        });
        await app.save();
        updatedCount++;
      }
    }

    res.status(200).json({
      success: true,
      message: `Bulk ${action} action applied to ${updatedCount} candidate applications`,
      data: { updatedCount },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to process bulk candidate action',
      error: (error as Error).message,
    });
  }
}
