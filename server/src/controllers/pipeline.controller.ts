import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Application } from '../models/Application.model.js';
import { Job, DEFAULT_PIPELINE_STAGES, IPipelineStage } from '../models/Job.model.js';

const moveStageSchema = z.object({
  applicationId: z.string().min(1, 'Application ID is required'),
  toStage: z.string().min(1, 'Target stage is required'),
  note: z.string().optional(),
});

const bulkMoveSchema = z.object({
  applicationIds: z.array(z.string()).min(1, 'At least one candidate must be specified'),
  toStage: z.string().min(1, 'Target stage is required'),
  note: z.string().optional(),
});

const customStagesSchema = z.object({
  stages: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1),
        color: z.string().optional(),
        isDefault: z.boolean().optional(),
        order: z.number(),
      })
    )
    .min(2, 'Pipeline must have at least 2 stages'),
});

/**
 * Get Kanban hiring pipeline board state for a specific job opening.
 */
export async function getPipelineBoard(req: Request, res: Response): Promise<void> {
  try {
    const jobId = req.params.jobId as string;
    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();

    if (!mongoose.Types.ObjectId.isValid(jobId)) {
      res.status(400).json({ success: false, message: 'Invalid job ID' });
      return;
    }

    const job = await Job.findById(jobId).lean();
    if (!job) {
      res.status(404).json({ success: false, message: 'Job not found' });
      return;
    }

    if (currentWorkspaceId && job.workspaceId.toString() !== currentWorkspaceId) {
      res.status(403).json({ success: false, message: 'Forbidden: Job does not belong to active workspace' });
      return;
    }

    const { search, assignedTo, minScore } = req.query;

    const query: any = {
      jobId: job._id,
      workspaceId: job.workspaceId,
    };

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

    const applications = await Application.find(query)
      .populate('assignedTo', 'name email avatarUrl')
      .populate('candidateId', 'name email avatarUrl')
      .sort({ updatedAt: -1 })
      .lean();

    // Use job-specific pipeline stages if defined, otherwise fallback to defaults
    const stages: IPipelineStage[] =
      job.pipelineStages && job.pipelineStages.length > 0
        ? job.pipelineStages.sort((a, b) => a.order - b.order)
        : DEFAULT_PIPELINE_STAGES;

    // Group candidates by stage
    const columns: Record<string, any[]> = {};
    const stageCounts: Record<string, number> = {};

    for (const stage of stages) {
      columns[stage.id] = [];
      stageCounts[stage.id] = 0;
    }

    for (const app of applications) {
      const stageKey = app.status;
      if (!columns[stageKey]) {
        columns[stageKey] = [];
        stageCounts[stageKey] = 0;
      }
      columns[stageKey].push(app);
      stageCounts[stageKey]++;
    }

    res.status(200).json({
      success: true,
      data: {
        job: {
          id: job._id,
          title: job.title,
          department: job.department,
          status: job.status,
        },
        stages,
        columns,
        stats: {
          totalCandidates: applications.length,
          stageCounts,
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch pipeline board',
      error: (error as Error).message,
    });
  }
}

/**
 * Move candidate between pipeline stages (Drag & Drop or select updater).
 */
export async function moveCandidateStage(req: Request, res: Response): Promise<void> {
  try {
    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();
    const parsed = moveStageSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { applicationId, toStage, note } = parsed.data;

    if (!mongoose.Types.ObjectId.isValid(applicationId)) {
      res.status(400).json({ success: false, message: 'Invalid application ID' });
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

    const fromStage = application.status;
    application.status = toStage;

    // Update status timeline
    application.statusTimeline.push({
      stage: toStage,
      timestamp: new Date(),
      note: note || '',
    });

    // Record in activity timeline
    const actorId = req.user?.userId ? new mongoose.Types.ObjectId(req.user.userId) : undefined;
    const actorName = req.user?.doc?.name || req.user?.email || 'Recruiter';

    application.activityTimeline.push({
      action: 'stage_change',
      performedBy: actorId,
      performerName: actorName,
      timestamp: new Date(),
      details: `Moved candidate from ${fromStage} to ${toStage}`,
      metadata: { fromStage, toStage, note },
    });

    await application.save();

    res.status(200).json({
      success: true,
      message: `Candidate moved to ${toStage}`,
      data: {
        applicationId: application._id,
        fromStage,
        toStage,
        status: application.status,
        statusTimeline: application.statusTimeline,
        activityTimeline: application.activityTimeline,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to move candidate stage',
      error: (error as Error).message,
    });
  }
}

/**
 * Bulk move candidates to a target stage.
 */
export async function bulkMovePipelineStage(req: Request, res: Response): Promise<void> {
  try {
    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();
    const parsed = bulkMoveSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { applicationIds, toStage, note } = parsed.data;

    const validIds = applicationIds
      .filter((id) => mongoose.Types.ObjectId.isValid(id))
      .map((id) => new mongoose.Types.ObjectId(id));

    const applications = await Application.find({
      _id: { $in: validIds },
      ...(currentWorkspaceId ? { workspaceId: new mongoose.Types.ObjectId(currentWorkspaceId) } : {}),
    });

    const actorId = req.user?.userId ? new mongoose.Types.ObjectId(req.user.userId) : undefined;
    const actorName = req.user?.doc?.name || req.user?.email || 'Recruiter';
    let movedCount = 0;

    for (const app of applications) {
      const fromStage = app.status;
      app.status = toStage;

      app.statusTimeline.push({
        stage: toStage,
        timestamp: new Date(),
        note: note || 'Bulk stage transition',
      });

      app.activityTimeline.push({
        action: 'stage_change',
        performedBy: actorId,
        performerName: actorName,
        timestamp: new Date(),
        details: `Moved candidate in bulk from ${fromStage} to ${toStage}`,
        metadata: { fromStage, toStage, note },
      });

      await app.save();
      movedCount++;
    }

    res.status(200).json({
      success: true,
      message: `Successfully moved ${movedCount} candidates to stage: ${toStage}`,
      data: { movedCount, toStage },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to bulk move candidates',
      error: (error as Error).message,
    });
  }
}

/**
 * Update / customize pipeline stages for a job opening.
 */
export async function updateJobCustomStages(req: Request, res: Response): Promise<void> {
  try {
    const jobId = req.params.jobId as string;
    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();

    if (!mongoose.Types.ObjectId.isValid(jobId)) {
      res.status(400).json({ success: false, message: 'Invalid job ID' });
      return;
    }

    const parsed = customStagesSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: 'Invalid stages configuration',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const job = await Job.findById(jobId);
    if (!job) {
      res.status(404).json({ success: false, message: 'Job not found' });
      return;
    }

    if (currentWorkspaceId && job.workspaceId.toString() !== currentWorkspaceId) {
      res.status(403).json({ success: false, message: 'Forbidden' });
      return;
    }

    job.pipelineStages = parsed.data.stages as any;
    await job.save();

    res.status(200).json({
      success: true,
      message: 'Pipeline stages updated successfully',
      data: { stages: job.pipelineStages },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update pipeline stages',
      error: (error as Error).message,
    });
  }
}
