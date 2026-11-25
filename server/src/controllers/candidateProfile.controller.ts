import { Request, Response } from 'express';
import { z } from 'zod';
import { CandidateProfile } from '../models/CandidateProfile.model.js';
import { User } from '../models/User.model.js';

const updateProfileSchema = z.object({
  headline: z.string().optional(),
  summary: z.string().optional(),
  phone: z.string().optional(),
  location: z.string().optional(),
  portfolioUrl: z.string().optional(),
  linkedInUrl: z.string().optional(),
  gitHubUrl: z.string().optional(),
  skills: z.array(z.string()).optional(),
  experience: z
    .array(
      z.object({
        title: z.string(),
        company: z.string(),
        location: z.string().optional(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
        current: z.boolean().default(false),
        description: z.string().optional(),
      })
    )
    .optional(),
  education: z
    .array(
      z.object({
        institution: z.string(),
        degree: z.string(),
        fieldOfStudy: z.string().optional(),
        graduationYear: z.number().optional(),
      })
    )
    .optional(),
});

export async function getCandidateProfile(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required' });
    return;
  }

  const [profile, user] = await Promise.all([
    CandidateProfile.findOne({ userId: req.user.userId }),
    User.findById(req.user.userId),
  ]);

  res.status(200).json({
    success: true,
    data: {
      profile: profile || {
        userId: req.user.userId,
        skills: [],
        experience: [],
        education: [],
      },
      user: {
        name: user?.name,
        email: user?.email,
        avatarUrl: user?.avatarUrl,
      },
    },
  });
}

export async function updateCandidateProfile(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required' });
    return;
  }

  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const profile = await CandidateProfile.findOneAndUpdate(
    { userId: req.user.userId },
    { $set: parsed.data },
    { new: true, upsert: true }
  );

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: { profile },
  });
}
