import { Router } from 'express';
import {
  getAnalyticsOverview,
  getHiringFunnel,
  getJobWiseMetrics,
  getTimeToHireMetrics,
  exportAnalyticsReport,
} from '../controllers/analytics.controller.js';
import {
  requireAuth,
  requireRole,
  requireWorkspace,
  requireWorkspaceRole,
} from '../middleware/auth.middleware.js';

export const analyticsRouter = Router();

// All analytics routes require recruiter authentication and workspace membership
analyticsRouter.use(
  requireAuth,
  requireRole(['recruiter', 'admin']),
  requireWorkspace,
  requireWorkspaceRole(['owner', 'admin', 'recruiter', 'viewer'])
);

analyticsRouter.get('/overview', getAnalyticsOverview);
analyticsRouter.get('/funnel', getHiringFunnel);
analyticsRouter.get('/job-metrics', getJobWiseMetrics);
analyticsRouter.get('/time-to-hire', getTimeToHireMetrics);
analyticsRouter.get('/export', exportAnalyticsReport);
