import { Router } from 'express';
import {
  createJob,
  getWorkspaceJobs,
  getJobById,
  updateJob,
  updateJobStatus,
  duplicateJob,
  deleteJob,
} from '../controllers/job.controller.js';
import {
  requireAuth,
  requireRole,
  requireWorkspace,
  requireWorkspaceRole,
} from '../middleware/auth.middleware.js';

export const jobRouter = Router();

// Recruiter workspace routes
jobRouter.use(requireAuth);
jobRouter.use(requireRole(['recruiter', 'admin']));
jobRouter.use(requireWorkspace);

jobRouter.post('/', requireWorkspaceRole(['owner', 'admin', 'recruiter']), createJob);
jobRouter.get('/', getWorkspaceJobs);
jobRouter.get('/:jobId', getJobById);
jobRouter.patch('/:jobId', requireWorkspaceRole(['owner', 'admin', 'recruiter']), updateJob);
jobRouter.patch('/:jobId/status', requireWorkspaceRole(['owner', 'admin', 'recruiter']), updateJobStatus);
jobRouter.post('/:jobId/duplicate', requireWorkspaceRole(['owner', 'admin', 'recruiter']), duplicateJob);
jobRouter.delete('/:jobId', requireWorkspaceRole(['owner', 'admin', 'recruiter']), deleteJob);
