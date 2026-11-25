import { Router } from 'express';
import {
  evaluateSingle,
  evaluateBatch,
  getJobEvaluations,
  getEvaluationById,
  compareEvaluations,
  overrideEvaluation,
  reevaluateCandidate,
} from '../controllers/evaluation.controller.js';
import {
  requireAuth,
  requireRole,
  requireWorkspace,
  requireWorkspaceRole,
} from '../middleware/auth.middleware.js';

export const evaluationRouter = Router();

// Recruiter AI Evaluation routes require authentication, recruiter/admin account, and workspace context
evaluationRouter.use(requireAuth);
evaluationRouter.use(requireRole(['recruiter', 'admin']));
evaluationRouter.use(requireWorkspace);

// Evaluation retrieval & comparisons
evaluationRouter.get('/compare', requireWorkspaceRole(['owner', 'admin', 'recruiter', 'viewer']), compareEvaluations);
evaluationRouter.get('/job/:jobId', requireWorkspaceRole(['owner', 'admin', 'recruiter', 'viewer']), getJobEvaluations);
evaluationRouter.get('/:evaluationId', requireWorkspaceRole(['owner', 'admin', 'recruiter', 'viewer']), getEvaluationById);

// Triggering evaluations
evaluationRouter.post('/evaluate-single/:applicationId', requireWorkspaceRole(['owner', 'admin', 'recruiter']), evaluateSingle);
evaluationRouter.post('/evaluate-batch', requireWorkspaceRole(['owner', 'admin', 'recruiter']), evaluateBatch);
evaluationRouter.post('/:evaluationId/re-evaluate', requireWorkspaceRole(['owner', 'admin', 'recruiter']), reevaluateCandidate);

// Overrides
evaluationRouter.patch('/:evaluationId/override', requireWorkspaceRole(['owner', 'admin', 'recruiter']), overrideEvaluation);
