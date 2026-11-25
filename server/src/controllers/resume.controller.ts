import { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { z } from 'zod';
import { ResumeParserService } from '../services/resumeParser.service.js';
import { ParsedResume } from '../models/ParsedResume.model.js';

const manualCorrectionSchema = z.object({
  name: z.object({ value: z.string(), confidence: z.number().optional() }).optional(),
  email: z.object({ value: z.string().email(), confidence: z.number().optional() }).optional(),
  phone: z.object({ value: z.string(), confidence: z.number().optional() }).optional(),
  location: z.object({ value: z.string(), confidence: z.number().optional() }).optional(),
  skills: z.array(z.string()).optional(),
  experience: z
    .array(
      z.object({
        title: z.string(),
        company: z.string(),
        location: z.string().optional(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
        isCurrent: z.boolean().optional(),
        bullets: z.array(z.string()).optional(),
      })
    )
    .optional(),
  education: z
    .array(
      z.object({
        institution: z.string(),
        degree: z.string().optional(),
        fieldOfStudy: z.string().optional(),
        graduationYear: z.number().optional(),
        gpa: z.string().optional(),
      })
    )
    .optional(),
  projects: z
    .array(
      z.object({
        name: z.string(),
        description: z.string(),
        technologies: z.array(z.string()).optional(),
        url: z.string().optional(),
      })
    )
    .optional(),
  certifications: z
    .array(
      z.object({
        name: z.string(),
        issuer: z.string().optional(),
        year: z.number().optional(),
      })
    )
    .optional(),
  links: z
    .object({
      linkedIn: z.string().optional(),
      gitHub: z.string().optional(),
      portfolio: z.string().optional(),
    })
    .optional(),
});

/**
 * Handles multipart file upload and runs parsing pipeline.
 */
export async function uploadAndParseResume(req: Request, res: Response): Promise<void> {
  if (!req.file) {
    res.status(400).json({ success: false, message: 'No resume document provided in request' });
    return;
  }

  const fileUrl = `/uploads/resumes/${req.file.filename}`;
  const filePath = req.file.path;
  const candidateId = req.user?.userId || (req.body.candidateId as string | undefined);
  const workspaceId = (req.headers['x-workspace-id'] as string | undefined) || (req.body.workspaceId as string | undefined);
  const applicationId = req.body.applicationId as string | undefined;

  try {
    const parsedResume = await ResumeParserService.parseResume({
      filePath,
      originalFilename: req.file.originalname,
      storedFilename: req.file.filename,
      fileUrl,
      candidateId,
      workspaceId,
      applicationId,
    });

    if (parsedResume.status === 'failed') {
      res.status(400).json({
        success: false,
        message: parsedResume.statusMessage || 'Resume verification or parsing failed',
        data: { resume: parsedResume },
      });
      return;
    }

    res.status(200).json({
      success: true,
      message:
        parsedResume.status === 'completed'
          ? 'Resume parsed and structured successfully'
          : 'Resume parsed with uncertainty; manual review recommended',
      data: {
        resume: parsedResume,
      },
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Unexpected error during resume processing',
      error: (err as Error).message,
    });
  }
}

/**
 * Fetches structured parsed resume document by ID.
 */
export async function getParsedResumeById(req: Request, res: Response): Promise<void> {
  const resumeId = String(req.params.resumeId);

  const resume = await ParsedResume.findById(resumeId);
  if (!resume) {
    res.status(404).json({ success: false, message: 'Parsed resume record not found' });
    return;
  }

  // Security check: Candidate can only view their own resume
  if (req.user?.role === 'applicant' && resume.candidateId) {
    if (resume.candidateId.toString() !== req.user.userId) {
      res.status(403).json({ success: false, message: 'Access denied to this resume record' });
      return;
    }
  }

  res.status(200).json({
    success: true,
    data: {
      resume,
    },
  });
}

/**
 * Supports manual correction of parsed fields.
 */
export async function manualCorrection(req: Request, res: Response): Promise<void> {
  const resumeId = String(req.params.resumeId);

  const parsed = manualCorrectionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: 'Validation failed for manual correction payload',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const updated = await ResumeParserService.applyManualCorrection(
      resumeId,
      parsed.data as any,
      req.user?.userId
    );

    if (!updated) {
      res.status(404).json({ success: false, message: 'Resume record not found' });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Resume record corrected successfully',
      data: {
        resume: updated,
      },
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: 'Failed to apply manual corrections',
      error: (err as Error).message,
    });
  }
}

/**
 * Manually syncs parsed data into CandidateProfile.
 */
export async function syncProfile(req: Request, res: Response): Promise<void> {
  const resumeId = String(req.params.resumeId);

  const resume = await ParsedResume.findById(resumeId);
  if (!resume) {
    res.status(404).json({ success: false, message: 'Parsed resume not found' });
    return;
  }

  const candidateId = resume.candidateId || req.user?.userId;
  if (!candidateId) {
    res.status(400).json({ success: false, message: 'No candidate associated with this resume' });
    return;
  }

  await ResumeParserService.syncCandidateProfile(candidateId, resume);

  res.status(200).json({
    success: true,
    message: 'Candidate profile synchronized successfully with parsed resume',
  });
}
