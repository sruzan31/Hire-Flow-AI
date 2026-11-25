import { Router } from 'express';
import {
  scheduleInterview,
  getWorkspaceInterviews,
  getInterviewById,
  rescheduleInterview,
  cancelInterview,
  submitInterviewFeedback,
  recordFinalOutcome,
  candidateRespond,
  getCandidateMyInterviews,
  checkAvailability,
} from '../controllers/interview.controller.js';
import {
  requireAuth,
  requireRole,
  requireWorkspace,
  requireWorkspaceRole,
} from '../middleware/auth.middleware.js';

export const interviewRouter = Router();

// Candidate endpoints (Applicant access allowed)
interviewRouter.get('/candidate/my', requireAuth, getCandidateMyInterviews);
interviewRouter.patch('/:interviewId/respond', requireAuth, candidateRespond);

// Recruiter Interview management endpoints
interviewRouter.post(
  '/check-availability',
  requireAuth,
  requireRole(['recruiter', 'admin']),
  checkAvailability
);

interviewRouter.post(
  '/schedule',
  requireAuth,
  requireRole(['recruiter', 'admin']),
  requireWorkspace,
  requireWorkspaceRole(['owner', 'admin', 'recruiter']),
  scheduleInterview
);

interviewRouter.get(
  '/',
  requireAuth,
  requireRole(['recruiter', 'admin']),
  requireWorkspace,
  requireWorkspaceRole(['owner', 'admin', 'recruiter', 'viewer']),
  getWorkspaceInterviews
);

interviewRouter.get(
  '/:interviewId',
  requireAuth,
  requireRole(['recruiter', 'admin']),
  requireWorkspace,
  requireWorkspaceRole(['owner', 'admin', 'recruiter', 'viewer']),
  getInterviewById
);

interviewRouter.patch(
  '/:interviewId/reschedule',
  requireAuth,
  requireRole(['recruiter', 'admin']),
  requireWorkspace,
  requireWorkspaceRole(['owner', 'admin', 'recruiter']),
  rescheduleInterview
);

interviewRouter.patch(
  '/:interviewId/cancel',
  requireAuth,
  requireRole(['recruiter', 'admin']),
  requireWorkspace,
  requireWorkspaceRole(['owner', 'admin', 'recruiter']),
  cancelInterview
);

interviewRouter.post(
  '/:interviewId/feedback',
  requireAuth,
  requireRole(['recruiter', 'admin']),
  requireWorkspace,
  requireWorkspaceRole(['owner', 'admin', 'recruiter']),
  submitInterviewFeedback
);

interviewRouter.patch(
  '/:interviewId/final-outcome',
  requireAuth,
  requireRole(['recruiter', 'admin']),
  requireWorkspace,
  requireWorkspaceRole(['owner', 'admin', 'recruiter']),
  recordFinalOutcome
);

interviewRouter.patch(
  '/:interviewId/outcome',
  requireAuth,
  requireRole(['recruiter', 'admin']),
  requireWorkspace,
  requireWorkspaceRole(['owner', 'admin', 'recruiter']),
  recordFinalOutcome
);
