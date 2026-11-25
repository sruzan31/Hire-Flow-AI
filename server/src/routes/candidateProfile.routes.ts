import { Router } from 'express';
import {
  getCandidateProfile,
  updateCandidateProfile,
} from '../controllers/candidateProfile.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';

export const candidateProfileRouter = Router();

candidateProfileRouter.use(requireAuth);
candidateProfileRouter.use(requireRole(['applicant']));

candidateProfileRouter.get('/profile', getCandidateProfile);
candidateProfileRouter.patch('/profile', updateCandidateProfile);
