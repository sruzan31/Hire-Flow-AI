import { Router } from 'express';
import {
  getCandidates,
  getCandidateProfile,
  updateCandidateTags,
  assignRecruiter,
  bulkCandidateAction,
} from '../controllers/candidate.controller.js';
import {
  requireAuth,
  requireRole,
  requireWorkspace,
  requireWorkspaceRole,
} from '../middleware/auth.middleware.js';

export const candidateRouter = Router();

// Recruiter Candidates endpoints require authentication, recruiter account & workspace membership
candidateRouter.use(requireAuth);
candidateRouter.use(requireRole(['recruiter', 'admin']));
candidateRouter.use(requireWorkspace);

candidateRouter.get('/', requireWorkspaceRole(['owner', 'admin', 'recruiter', 'viewer']), getCandidates);
candidateRouter.get('/:applicationId/profile', requireWorkspaceRole(['owner', 'admin', 'recruiter', 'viewer']), getCandidateProfile);

candidateRouter.patch('/:applicationId/tags', requireWorkspaceRole(['owner', 'admin', 'recruiter']), updateCandidateTags);
candidateRouter.patch('/:applicationId/assign', requireWorkspaceRole(['owner', 'admin', 'recruiter']), assignRecruiter);
candidateRouter.post('/bulk-action', requireWorkspaceRole(['owner', 'admin', 'recruiter']), bulkCandidateAction);
