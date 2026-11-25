import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { AiEvaluationService } from '../services/aiEvaluation.service.js';
import { CandidateEvaluation } from '../models/CandidateEvaluation.model.js';
import { Application } from '../models/Application.model.js';
import { Job } from '../models/Job.model.js';

const batchEvaluationSchema = z.object({
  jobId: z.string().min(1, 'Job ID is required'),
  applicationIds: z.array(z.string()).optional(),
});

const overrideSchema = z.object({
  score: z.number().min(0).max(100).optional(),
  recommendation: z.enum(['strong_match', 'potential_match', 'manual_review_required']).optional(),
  reason: z.string().min(2, 'A descriptive override rationale is required'),
});

/**
 * Trigger AI evaluation for a single candidate application.
 */
export async function evaluateSingle(req: Request, res: Response): Promise<void> {
  try {
    const applicationId = req.params.applicationId as string;
    const forceReevaluate = req.body?.forceReevaluate === true;

    if (!mongoose.Types.ObjectId.isValid(applicationId)) {
      res.status(400).json({ success: false, message: 'Invalid application ID format' });
      return;
    }

    const application = await Application.findById(applicationId);
    if (!application) {
      res.status(404).json({ success: false, message: 'Application not found' });
      return;
    }

    // Verify workspace isolation
    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();
    if (currentWorkspaceId && application.workspaceId.toString() !== currentWorkspaceId) {
      res.status(403).json({ success: false, message: 'Forbidden: Application does not belong to active workspace' });
      return;
    }

    const evaluation = await AiEvaluationService.evaluateApplication(
      application._id,
      req.user?.userId,
      forceReevaluate
    );

    res.status(200).json({
      success: true,
      message: 'Candidate evaluation completed successfully',
      data: evaluation,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to evaluate candidate',
      error: (error as Error).message,
    });
  }
}

/**
 * Trigger batch AI evaluation for candidates of a job.
 */
export async function evaluateBatch(req: Request, res: Response): Promise<void> {
  try {
    const parsed = batchEvaluationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { jobId, applicationIds } = parsed.data;

    if (!mongoose.Types.ObjectId.isValid(jobId)) {
      res.status(400).json({ success: false, message: 'Invalid job ID format' });
      return;
    }

    const job = await Job.findById(jobId);
    if (!job) {
      res.status(404).json({ success: false, message: 'Job not found' });
      return;
    }

    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();
    if (currentWorkspaceId && job.workspaceId.toString() !== currentWorkspaceId) {
      res.status(403).json({ success: false, message: 'Forbidden: Job does not belong to active workspace' });
      return;
    }

    const result = await AiEvaluationService.evaluateBatch(
      jobId,
      applicationIds,
      req.user?.userId
    );

    res.status(200).json({
      success: true,
      message: `Batch screening processed: ${result.evaluated} evaluated, ${result.failed} failed`,
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to process batch candidate screening',
      error: (error as Error).message,
    });
  }
}

/**
 * Get all evaluations for a job with candidate ranking, metrics, and filtering.
 */
export async function getJobEvaluations(req: Request, res: Response): Promise<void> {
  try {
    const jobId = req.params.jobId as string;

    if (!mongoose.Types.ObjectId.isValid(jobId)) {
      res.status(400).json({ success: false, message: 'Invalid job ID format' });
      return;
    }

    const job = await Job.findById(jobId);
    if (!job) {
      res.status(404).json({ success: false, message: 'Job not found' });
      return;
    }

    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();
    if (currentWorkspaceId && job.workspaceId.toString() !== currentWorkspaceId) {
      res.status(403).json({ success: false, message: 'Forbidden: Job does not belong to active workspace' });
      return;
    }

    const {
      recommendation,
      minScore,
      search,
      page = '1',
      limit = '25',
      sortBy = 'overallScore',
      sortOrder = 'desc',
    } = req.query;

    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.max(1, Math.min(100, parseInt(limit as string, 10) || 25));
    const skip = (pageNum - 1) * limitNum;

    // Base query for evaluations
    const query: any = { jobId: job._id };

    if (recommendation && typeof recommendation === 'string') {
      query.recommendation = recommendation;
    }

    if (minScore) {
      const min = parseInt(minScore as string, 10);
      if (!isNaN(min)) {
        query.overallScore = { $gte: min };
      }
    }

    // Sort order
    const sort: any = {};
    const sortField = typeof sortBy === 'string' ? sortBy : 'overallScore';
    sort[sortField] = sortOrder === 'asc' ? 1 : -1;

    // Fetch evaluations populated with candidate application
    const [evaluations, totalMatching, allJobEvaluations, totalApplicationsCount] = await Promise.all([
      CandidateEvaluation.find(query)
        .populate({
          path: 'applicationId',
          select: 'candidateName candidateEmail candidatePhone status resumeUrl skills experienceYears submittedAt',
        })
        .sort(sort)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      CandidateEvaluation.countDocuments(query),
      CandidateEvaluation.find({ jobId: job._id }).select('overallScore recommendation status').lean(),
      Application.countDocuments({ jobId: job._id }),
    ]);

    // Compute job screening statistics
    const completedEvals = allJobEvaluations.filter((e) => e.status === 'completed' || e.status === 'overridden');
    const totalScreened = completedEvals.length;
    const avgScore =
      totalScreened > 0
        ? Math.round(completedEvals.reduce((acc, curr) => acc + (curr.overallScore || 0), 0) / totalScreened)
        : 0;

    const strongMatchesCount = completedEvals.filter((e) => e.recommendation === 'strong_match').length;
    const potentialMatchesCount = completedEvals.filter((e) => e.recommendation === 'potential_match').length;
    const manualReviewCount = completedEvals.filter((e) => e.recommendation === 'manual_review_required').length;

    // Client-side text filter if search parameter given
    let filteredEvaluations = evaluations;
    if (search && typeof search === 'string' && search.trim()) {
      const term = search.trim().toLowerCase();
      filteredEvaluations = evaluations.filter((e: any) => {
        const candidateName = e.applicationId?.candidateName?.toLowerCase() || '';
        const candidateEmail = e.applicationId?.candidateEmail?.toLowerCase() || '';
        return candidateName.includes(term) || candidateEmail.includes(term);
      });
    }

    res.status(200).json({
      success: true,
      data: {
        job: {
          id: job._id,
          title: job.title,
          department: job.department,
          screeningWeights: job.screeningWeights,
        },
        stats: {
          totalApplications: totalApplicationsCount,
          totalScreened,
          pendingScreening: Math.max(0, totalApplicationsCount - totalScreened),
          averageScore: avgScore,
          strongMatchesCount,
          potentialMatchesCount,
          manualReviewCount,
        },
        pagination: {
          total: totalMatching,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(totalMatching / limitNum) || 1,
        },
        evaluations: filteredEvaluations,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve job evaluations',
      error: (error as Error).message,
    });
  }
}

/**
 * Get detailed scorecard for a specific evaluation.
 */
export async function getEvaluationById(req: Request, res: Response): Promise<void> {
  try {
    const evaluationId = req.params.evaluationId as string;

    if (!mongoose.Types.ObjectId.isValid(evaluationId)) {
      res.status(400).json({ success: false, message: 'Invalid evaluation ID format' });
      return;
    }

    const evaluation = await CandidateEvaluation.findById(evaluationId)
      .populate('applicationId')
      .populate('jobId', 'title department screeningWeights requiredSkills preferredSkills');

    if (!evaluation) {
      res.status(404).json({ success: false, message: 'Evaluation record not found' });
      return;
    }

    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();
    if (currentWorkspaceId && evaluation.workspaceId.toString() !== currentWorkspaceId) {
      res.status(403).json({ success: false, message: 'Forbidden: Evaluation does not belong to active workspace' });
      return;
    }

    res.status(200).json({
      success: true,
      data: evaluation,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve candidate evaluation',
      error: (error as Error).message,
    });
  }
}

/**
 * Compare 2 to 5 candidate evaluations side-by-side.
 */
export async function compareEvaluations(req: Request, res: Response): Promise<void> {
  try {
    const { ids } = req.query;

    if (!ids || typeof ids !== 'string') {
      res.status(400).json({
        success: false,
        message: 'Must provide comma-separated evaluation IDs parameter "ids"',
      });
      return;
    }

    const idList = ids.split(',').map((id) => id.trim()).filter(Boolean);

    if (idList.length < 2 || idList.length > 5) {
      res.status(400).json({
        success: false,
        message: 'Candidate comparison requires between 2 and 5 evaluation IDs',
      });
      return;
    }

    for (const id of idList) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({ success: false, message: `Invalid evaluation ID: ${id}` });
        return;
      }
    }

    const evaluations = await CandidateEvaluation.find({
      _id: { $in: idList.map((id) => new mongoose.Types.ObjectId(id)) },
    })
      .populate('applicationId', 'candidateName candidateEmail resumeUrl skills experienceYears education')
      .populate('jobId', 'title department');

    if (evaluations.length !== idList.length) {
      res.status(404).json({
        success: false,
        message: 'One or more evaluation records could not be found',
      });
      return;
    }

    // Verify workspace security
    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();
    if (currentWorkspaceId) {
      const unauthorized = evaluations.some(
        (e) => e.workspaceId.toString() !== currentWorkspaceId
      );
      if (unauthorized) {
        res.status(403).json({
          success: false,
          message: 'Forbidden: One or more evaluations belong to a different workspace',
        });
        return;
      }
    }

    res.status(200).json({
      success: true,
      data: evaluations,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to compare candidate evaluations',
      error: (error as Error).message,
    });
  }
}

/**
 * Recruiter override of score or recommendation.
 */
export async function overrideEvaluation(req: Request, res: Response): Promise<void> {
  try {
    const evaluationId = req.params.evaluationId as string;

    if (!mongoose.Types.ObjectId.isValid(evaluationId)) {
      res.status(400).json({ success: false, message: 'Invalid evaluation ID format' });
      return;
    }

    const parsed = overrideSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const evaluation = await CandidateEvaluation.findById(evaluationId);
    if (!evaluation) {
      res.status(404).json({ success: false, message: 'Evaluation record not found' });
      return;
    }

    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();
    if (currentWorkspaceId && evaluation.workspaceId.toString() !== currentWorkspaceId) {
      res.status(403).json({ success: false, message: 'Forbidden: Evaluation does not belong to active workspace' });
      return;
    }

    const updated = await AiEvaluationService.overrideEvaluation(
      evaluationId,
      parsed.data,
      req.user?.userId || ''
    );

    res.status(200).json({
      success: true,
      message: 'Recruiter evaluation override applied successfully',
      data: updated,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to override evaluation',
      error: (error as Error).message,
    });
  }
}

/**
 * Force re-evaluation of a candidate application.
 */
export async function reevaluateCandidate(req: Request, res: Response): Promise<void> {
  try {
    const evaluationId = req.params.evaluationId as string;

    if (!mongoose.Types.ObjectId.isValid(evaluationId)) {
      res.status(400).json({ success: false, message: 'Invalid evaluation ID format' });
      return;
    }

    const evaluation = await CandidateEvaluation.findById(evaluationId);
    if (!evaluation) {
      res.status(404).json({ success: false, message: 'Evaluation record not found' });
      return;
    }

    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();
    if (currentWorkspaceId && evaluation.workspaceId.toString() !== currentWorkspaceId) {
      res.status(403).json({ success: false, message: 'Forbidden: Evaluation does not belong to active workspace' });
      return;
    }

    const updated = await AiEvaluationService.evaluateApplication(
      evaluation.applicationId,
      req.user?.userId,
      true
    );

    res.status(200).json({
      success: true,
      message: 'Candidate re-evaluated successfully',
      data: updated,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to re-evaluate candidate',
      error: (error as Error).message,
    });
  }
}
