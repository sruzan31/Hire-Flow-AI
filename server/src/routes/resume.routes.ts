import { Router } from 'express';
import {
  uploadAndParseResume,
  getParsedResumeById,
  manualCorrection,
  syncProfile,
} from '../controllers/resume.controller.js';
import { requireAuth, optionalAuth } from '../middleware/auth.middleware.js';
import { resumeUpload } from '../utils/upload.js';

export const resumeRouter = Router();

// Upload & Parse PDF or DOCX
resumeRouter.post(
  '/upload-and-parse',
  optionalAuth,
  resumeUpload.single('resume'),
  uploadAndParseResume
);

// Get parsed resume details
resumeRouter.get('/:resumeId', requireAuth, getParsedResumeById);

// Manual correction of extracted fields
resumeRouter.patch('/:resumeId/manual-edit', requireAuth, manualCorrection);

// Sync parsed resume fields into CandidateProfile
resumeRouter.post('/:resumeId/sync-profile', requireAuth, syncProfile);
