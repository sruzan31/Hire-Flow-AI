import { Router } from 'express';
import {
  getPipelineBoard,
  moveCandidateStage,
  bulkMovePipelineStage,
  updateJobCustomStages,
} from '../controllers/pipeline.controller.js';
import {
  requireAuth,
  requireRole,
  requireWorkspace,
  requireWorkspaceRole,
} from '../middleware/auth.middleware.js';

export const pipelineRouter = Router();

// Recruiter Hiring Pipeline endpoints require authentication, recruiter account & workspace membership
pipelineRouter.use(requireAuth);
pipelineRouter.use(requireRole(['recruiter', 'admin']));
pipelineRouter.use(requireWorkspace);

pipelineRouter.get('/:jobId', requireWorkspaceRole(['owner', 'admin', 'recruiter', 'viewer']), getPipelineBoard);
pipelineRouter.patch('/move-stage', requireWorkspaceRole(['owner', 'admin', 'recruiter']), moveCandidateStage);
pipelineRouter.post('/bulk-move', requireWorkspaceRole(['owner', 'admin', 'recruiter']), bulkMovePipelineStage);
pipelineRouter.patch('/:jobId/stages', requireWorkspaceRole(['owner', 'admin', 'recruiter']), updateJobCustomStages);
