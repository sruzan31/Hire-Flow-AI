import { Router } from 'express';
import {
  getPublicJobs,
  getPublicJobBySlugOrId,
} from '../controllers/job.controller.js';

export const publicRouter = Router();

publicRouter.get('/jobs', getPublicJobs);
publicRouter.get('/jobs/:slugOrId', getPublicJobBySlugOrId);
