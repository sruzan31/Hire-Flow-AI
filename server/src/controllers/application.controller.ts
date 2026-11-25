import { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { z } from 'zod';
import mongoose from 'mongoose';
import { Application, IApplication, ApplicationStage } from '../models/Application.model.js';
import { Job } from '../models/Job.model.js';
import { CandidateProfile } from '../models/CandidateProfile.model.js';
import { User } from '../models/User.model.js';
import { ResumeParserService } from '../services/resumeParser.service.js';

const customAnswerSchema = z.object({
  questionId: z.string(),
  question: z.string(),
  answer: z.union([z.string(), z.number(), z.boolean()]),
});

const submitApplicationSchema = z.object({
  jobId: z.string(),
  candidateName: z.string().min(2, 'Full name is required'),
  candidateEmail: z.string().email('Valid email is required'),
  candidatePhone: z.string().optional().default(''),
  resumeUrl: z.string().min(1, 'Resume document is required'),
  resumeFilename: z.string().min(1, 'Resume filename is required'),
  skills: z.array(z.string()).default([]),
  experienceYears: z.number().min(0).default(0),
  portfolioUrl: z.string().optional().default(''),
  linkedInUrl: z.string().optional().default(''),
  gitHubUrl: z.string().optional().default(''),
  education: z
    .object({
      degree: z.string().optional(),
      institution: z.string().optional(),
      fieldOfStudy: z.string().optional(),
      graduationYear: z.number().optional(),
    })
    .optional(),
  customAnswers: z.array(customAnswerSchema).default([]),
});

const addNoteSchema = z.object({
  note: z.string().min(1, 'Note content cannot be empty'),
});

const updateStageSchema = z.object({
  stage: z.enum([
    'applied',
    'screening',
    'shortlisted',
    'interview',
    'selected',
    'rejected',
  ]),
  note: z.string().optional(),
});

// -------------------------------------------------------------
// APPLICANT ENDPOINTS
// -------------------------------------------------------------

export async function submitApplication(req: Request, res: Response): Promise<void> {
  const parsed = submitApplicationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const data = parsed.data;

  // 1. Verify Job exists and is published
  const job = await Job.findById(data.jobId);
  if (!job) {
    res.status(404).json({ success: false, message: 'Job opening not found' });
    return;
  }

  if (job.status !== 'published') {
    res.status(400).json({
      success: false,
      message: 'This job opening is no longer accepting applications.',
    });
    return;
  }

  // 2. Resolve Candidate User ID
  let candidateUserId: mongoose.Types.ObjectId;
  if (req.user) {
    candidateUserId = new mongoose.Types.ObjectId(req.user.userId);
  } else {
    // If not logged in, lookup by email or create candidate account
    let candidateUser = await User.findOne({ email: data.candidateEmail.toLowerCase() });
    if (!candidateUser) {
      const tempHash = await import('bcryptjs').then((b) =>
        b.default.hash(`TempPass!${Date.now()}`, 10)
      );
      candidateUser = await User.create({
        name: data.candidateName,
        email: data.candidateEmail.toLowerCase(),
        passwordHash: tempHash,
        role: 'applicant',
        isEmailVerified: false,
      });
    }
    candidateUserId = candidateUser._id;
  }

  // 3. Prevent duplicate applications
  const existingApp = await Application.findOne({
    jobId: job._id,
    $or: [{ candidateId: candidateUserId }, { candidateEmail: data.candidateEmail.toLowerCase() }],
  });

  if (existingApp) {
    res.status(409).json({
      success: false,
      message: 'You have already submitted an application for this position.',
      data: { applicationId: existingApp._id, status: existingApp.status },
    });
    return;
  }

  // 4. Validate Required Custom Questions
  if (job.applicationQuestions && job.applicationQuestions.length > 0) {
    for (const q of job.applicationQuestions) {
      if (q.required) {
        const provided = data.customAnswers.find((a) => a.questionId === q.id);
        if (!provided || provided.answer === '' || provided.answer === undefined) {
          res.status(400).json({
            success: false,
            message: `Required question unanswered: "${q.question}"`,
          });
          return;
        }
      }
    }
  }

  // 5. Create Application Record
  const application = await Application.create({
    jobId: job._id,
    workspaceId: job.workspaceId,
    candidateId: candidateUserId,
    candidateName: data.candidateName,
    candidateEmail: data.candidateEmail.toLowerCase(),
    candidatePhone: data.candidatePhone,
    resumeUrl: data.resumeUrl,
    resumeFilename: data.resumeFilename,
    skills: data.skills,
    experienceYears: data.experienceYears,
    portfolioUrl: data.portfolioUrl,
    linkedInUrl: data.linkedInUrl,
    gitHubUrl: data.gitHubUrl,
    education: data.education,
    customAnswers: data.customAnswers,
    status: 'applied',
    statusTimeline: [
      {
        stage: 'applied',
        timestamp: new Date(),
        note: 'Application submitted successfully',
      },
    ],
    internalNotes: [],
    submittedAt: new Date(),
  });

  // 6. Increment job application counter
  await Job.findByIdAndUpdate(job._id, { $inc: { applicationsCount: 1 } });

  // 7. Update Candidate Profile in background
  await CandidateProfile.findOneAndUpdate(
    { userId: candidateUserId },
    {
      $set: {
        phone: data.candidatePhone,
        portfolioUrl: data.portfolioUrl,
        linkedInUrl: data.linkedInUrl,
        gitHubUrl: data.gitHubUrl,
        resumeUrl: data.resumeUrl,
        resumeFilename: data.resumeFilename,
      },
      $addToSet: { skills: { $each: data.skills } },
    },
    { upsert: true }
  );

  // 8. Trigger Resume Processing Pipeline if local file exists
  const localRelative = data.resumeUrl.replace(/^\/uploads\//, 'uploads/');
  const fullLocalPath = path.resolve(process.cwd(), localRelative);
  if (fs.existsSync(fullLocalPath)) {
    ResumeParserService.parseResume({
      filePath: fullLocalPath,
      originalFilename: data.resumeFilename,
      storedFilename: path.basename(fullLocalPath),
      fileUrl: data.resumeUrl,
      candidateId: candidateUserId,
      workspaceId: job.workspaceId,
      applicationId: application._id,
    })
      .then((parsed) => {
        application.parsedResumeId = parsed._id as any;
        if (parsed.rawText) {
          application.resumeParsedText = parsed.rawText;
        }
        return application.save();
      })
      .catch((err) => {
        console.error('Background resume parsing error:', err);
      });
  }

  res.status(201).json({
    success: true,
    message: 'Application submitted successfully!',
    data: {
      applicationId: application._id,
      status: application.status,
      submittedAt: application.submittedAt,
    },
  });
}

export async function getApplicantApplications(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required' });
    return;
  }

  const applications = await Application.find({ candidateId: req.user.userId })
    .select('-internalNotes -resumeParsedText') // Strict privacy: never expose internal recruiter notes
    .populate({
      path: 'jobId',
      select: 'title slug department location employmentType experienceLevel status',
    })
    .populate({
      path: 'workspaceId',
      select: 'companyName name logoUrl website location',
    })
    .sort({ submittedAt: -1 });

  res.status(200).json({
    success: true,
    data: { applications },
  });
}

export async function getApplicantApplicationById(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required' });
    return;
  }

  const { applicationId } = req.params;

  const application = await Application.findOne({
    _id: applicationId,
    candidateId: req.user.userId,
  })
    .select('-internalNotes -resumeParsedText')
    .populate('jobId')
    .populate('workspaceId', 'companyName name logoUrl website location');

  if (!application) {
    res.status(404).json({ success: false, message: 'Application not found' });
    return;
  }

  res.status(200).json({
    success: true,
    data: { application },
  });
}

export async function withdrawApplication(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required' });
    return;
  }

  const { applicationId } = req.params;

  const application = await Application.findOne({
    _id: applicationId,
    candidateId: req.user.userId,
  });

  if (!application) {
    res.status(404).json({ success: false, message: 'Application not found' });
    return;
  }

  if (application.status === 'withdrawn') {
    res.status(400).json({ success: false, message: 'Application is already withdrawn' });
    return;
  }

  application.status = 'withdrawn';
  application.statusTimeline.push({
    stage: 'withdrawn',
    timestamp: new Date(),
    note: 'Withdrawn by candidate',
  });
  await application.save();

  // Decrement job applications counter
  await Job.findByIdAndUpdate(application.jobId, { $inc: { applicationsCount: -1 } });

  res.status(200).json({
    success: true,
    message: 'Application withdrawn successfully',
    data: { application },
  });
}

// -------------------------------------------------------------
// RECRUITER WORKSPACE ENDPOINTS
// -------------------------------------------------------------

export async function getRecruiterApplications(req: Request, res: Response): Promise<void> {
  if (!req.workspace) {
    res.status(400).json({ success: false, message: 'Active workspace required' });
    return;
  }

  const {
    jobId,
    status,
    search,
    sortBy = 'submittedAt',
    sortOrder = 'desc',
    page = '1',
    limit = '20',
  } = req.query;

  const query: any = { workspaceId: req.workspace._id };

  if (jobId && jobId !== 'all') {
    query.jobId = jobId;
  }
  if (status && status !== 'all') {
    query.status = status;
  }
  if (search) {
    query.$or = [
      { candidateName: { $regex: String(search), $options: 'i' } },
      { candidateEmail: { $regex: String(search), $options: 'i' } },
      { skills: { $in: [new RegExp(String(search), 'i')] } },
    ];
  }

  const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
  const limitNum = Math.max(1, Math.min(100, parseInt(String(limit), 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const sortOptions: any = {};
  sortOptions[String(sortBy)] = sortOrder === 'asc' ? 1 : -1;

  const [applications, total, countsAgg] = await Promise.all([
    Application.find(query)
      .populate('jobId', 'title department status')
      .sort(sortOptions)
      .skip(skip)
      .limit(limitNum),
    Application.countDocuments(query),
    Application.aggregate([
      { $match: { workspaceId: req.workspace._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  const counts: Record<string, number> = {
    all: total,
    applied: 0,
    screening: 0,
    shortlisted: 0,
    interview: 0,
    selected: 0,
    rejected: 0,
    withdrawn: 0,
  };

  countsAgg.forEach((c) => {
    if (counts[c._id] !== undefined) {
      counts[c._id] = c.count;
    }
  });

  res.status(200).json({
    success: true,
    data: {
      applications,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
      counts,
    },
  });
}

export async function getRecruiterApplicationById(req: Request, res: Response): Promise<void> {
  const { applicationId } = req.params;
  const workspaceId = req.workspace?._id;

  const application = await Application.findOne({
    _id: applicationId,
    workspaceId,
  })
    .populate('jobId')
    .populate('candidateId', 'name email avatarUrl phone');

  if (!application) {
    res.status(404).json({ success: false, message: 'Application not found' });
    return;
  }

  res.status(200).json({
    success: true,
    data: { application },
  });
}

export async function updateApplicationStage(req: Request, res: Response): Promise<void> {
  const { applicationId } = req.params;
  const workspaceId = req.workspace?._id;

  const parsed = updateStageSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: 'Invalid stage specified',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const { stage, note } = parsed.data;

  const application = await Application.findOne({
    _id: applicationId,
    workspaceId,
  });

  if (!application) {
    res.status(404).json({ success: false, message: 'Application not found' });
    return;
  }

  application.status = stage;
  application.statusTimeline.push({
    stage,
    timestamp: new Date(),
    note: note || `Stage updated to ${stage}`,
  });
  await application.save();

  res.status(200).json({
    success: true,
    message: `Candidate moved to ${stage}`,
    data: { application },
  });
}

export async function addInternalNote(req: Request, res: Response): Promise<void> {
  if (!req.user || !req.workspace) {
    res.status(401).json({ success: false, message: 'Authentication required' });
    return;
  }

  const { applicationId } = req.params;
  const parsed = addNoteSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: 'Note content cannot be empty',
    });
    return;
  }

  const application = await Application.findOne({
    _id: applicationId,
    workspaceId: req.workspace._id,
  });

  if (!application) {
    res.status(404).json({ success: false, message: 'Application not found' });
    return;
  }

  const newNote = {
    authorId: new mongoose.Types.ObjectId(req.user.userId),
    authorName: req.user.email.split('@')[0],
    note: parsed.data.note,
    createdAt: new Date(),
  };

  application.internalNotes.push(newNote);
  await application.save();

  res.status(201).json({
    success: true,
    message: 'Internal note recorded',
    data: { note: newNote },
  });
}
