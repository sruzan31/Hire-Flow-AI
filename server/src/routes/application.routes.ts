import { Router, Request, Response } from 'express';
import {
  submitApplication,
  getApplicantApplications,
  getApplicantApplicationById,
  withdrawApplication,
  getRecruiterApplications,
  getRecruiterApplicationById,
  updateApplicationStage,
  addInternalNote,
} from '../controllers/application.controller.js';
import {
  requireAuth,
  requireRole,
  requireWorkspace,
  requireWorkspaceRole,
} from '../middleware/auth.middleware.js';
import { resumeUpload } from '../utils/upload.js';
import { StorageService } from '../services/storage.service.js';

export const applicationRouter = Router();

// Resume File Upload Endpoint
applicationRouter.post(
  '/upload-resume',
  resumeUpload.single('resume'),
  async (req: Request, res: Response): Promise<void> => {
    if (!req.file) {
      res.status(400).json({ success: false, message: 'No resume document provided' });
      return;
    }

    const uploadResult = await StorageService.uploadFile(
      req.file.path,
      req.file.filename,
      'resumes'
    );

    res.status(200).json({
      success: true,
      message: 'Resume uploaded successfully',
      data: {
        fileUrl: uploadResult.url,
        filename: req.file.originalname,
        storedName: req.file.filename,
        size: req.file.size,
        provider: uploadResult.provider,
      },
    });
  }
);

// Application Submission
applicationRouter.post('/submit', submitApplication);

// Applicant Application History & Tracking
applicationRouter.get('/my', requireAuth, requireRole(['applicant']), getApplicantApplications);
applicationRouter.get('/my/:applicationId', requireAuth, requireRole(['applicant']), getApplicantApplicationById);
applicationRouter.post('/my/:applicationId/withdraw', requireAuth, requireRole(['applicant']), withdrawApplication);

// Recruiter Applications Review
applicationRouter.get(
  '/recruiter',
  requireAuth,
  requireRole(['recruiter', 'admin']),
  requireWorkspace,
  getRecruiterApplications
);
applicationRouter.get(
  '/recruiter/:applicationId',
  requireAuth,
  requireRole(['recruiter', 'admin']),
  requireWorkspace,
  getRecruiterApplicationById
);
applicationRouter.patch(
  '/recruiter/:applicationId/stage',
  requireAuth,
  requireRole(['recruiter', 'admin']),
  requireWorkspace,
  requireWorkspaceRole(['owner', 'admin', 'recruiter']),
  updateApplicationStage
);
applicationRouter.post(
  '/recruiter/:applicationId/notes',
  requireAuth,
  requireRole(['recruiter', 'admin']),
  requireWorkspace,
  requireWorkspaceRole(['owner', 'admin', 'recruiter']),
  addInternalNote
);
