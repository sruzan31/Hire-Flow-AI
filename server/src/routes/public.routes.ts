import { Router } from 'express';
import {
  getPublicJobs,
  getPublicJobBySlugOrId,
} from '../controllers/job.controller.js';
import {
  getPublicPlans,
  submitSalesInquiry,
} from '../controllers/workspace.controller.js';

export const publicRouter = Router();

publicRouter.get('/jobs', getPublicJobs);
publicRouter.get('/jobs/:slugOrId', getPublicJobBySlugOrId);
publicRouter.get('/plans', getPublicPlans);
publicRouter.post('/sales-inquiry', submitSalesInquiry);
