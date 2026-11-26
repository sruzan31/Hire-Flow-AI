import { Request, Response } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { Job, IJob, JobStatus } from '../models/Job.model.js';
import { Workspace } from '../models/Workspace.model.js';
import { Application } from '../models/Application.model.js';
import { getNormalizedPlan } from '../config/plans.config.js';

// Screening Weights Schema with total = 100 validation
const screeningWeightsSchema = z
  .object({
    skills: z.number().min(0).max(100),
    experience: z.number().min(0).max(100),
    projects: z.number().min(0).max(100),
    education: z.number().min(0).max(100),
    preferredSkills: z.number().min(0).max(100),
  })
  .refine(
    (weights) => {
      const sum =
        weights.skills +
        weights.experience +
        weights.projects +
        weights.education +
        weights.preferredSkills;
      return sum === 100;
    },
    (weights) => {
      const sum =
        weights.skills +
        weights.experience +
        weights.projects +
        weights.education +
        weights.preferredSkills;
      return {
        message: `Screening weights must total exactly 100% (currently ${sum}%)`,
      };
    }
  );

const applicationQuestionSchema = z.object({
  id: z.string(),
  question: z.string().min(1, 'Question text cannot be empty'),
  type: z.enum(['text', 'boolean', 'select', 'number']).default('text'),
  required: z.boolean().default(false),
  options: z.array(z.string()).optional(),
});

export const createJobSchema = z.object({
  title: z.string().min(3, 'Job title must be at least 3 characters'),
  department: z.string().min(2, 'Department is required'),
  description: z.string().min(10, 'Job description must be at least 10 characters'),
  responsibilities: z.array(z.string()).default([]),
  requiredSkills: z.array(z.string()).min(1, 'At least one required skill is needed'),
  preferredSkills: z.array(z.string()).default([]),
  location: z.string().min(2, 'Location is required'),
  isRemote: z.boolean().default(false),
  workplaceType: z.enum(['remote', 'hybrid', 'on-site']).default('remote'),
  vacancies: z.number().min(1).default(1),
  deadline: z.string().optional().nullable(),
  employmentType: z
    .enum(['full-time', 'part-time', 'contract', 'internship', 'temporary'])
    .default('full-time'),
  experienceLevel: z
    .enum(['entry', 'mid', 'senior', 'lead', 'executive'])
    .default('mid'),
  yearsExperience: z
    .object({
      min: z.number().min(0).default(0),
      max: z.number().min(0).optional(),
    })
    .default({ min: 0 }),
  educationLevel: z
    .enum(['none', 'high_school', 'bachelor', 'master', 'doctorate'])
    .default('bachelor'),
  salary: z
    .object({
      min: z.number().min(0).default(0),
      max: z.number().min(0).default(0),
      currency: z.string().default('USD'),
      period: z.enum(['yearly', 'monthly', 'hourly']).default('yearly'),
      isNegotiable: z.boolean().default(true),
    })
    .optional(),
  screeningWeights: screeningWeightsSchema.default({
    skills: 35,
    experience: 25,
    projects: 20,
    education: 10,
    preferredSkills: 10,
  }),
  applicationQuestions: z.array(applicationQuestionSchema).default([]),
  status: z.enum(['draft', 'published', 'paused', 'closed']).default('draft'),
});

export const updateJobSchema = createJobSchema.partial();

async function generateJobSlug(title: string, workspaceSlug: string): Promise<string> {
  const base = `${title}-${workspaceSlug}`
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  let uniqueSlug = base;
  let counter = 1;
  while (await Job.findOne({ slug: uniqueSlug })) {
    uniqueSlug = `${base}-${counter}`;
    counter++;
  }
  return uniqueSlug;
}

// -------------------------------------------------------------
// RECRUITER WORKSPACE ENDPOINTS
// -------------------------------------------------------------

export async function createJob(req: Request, res: Response): Promise<void> {
  if (!req.user || !req.workspace) {
    res.status(401).json({ success: false, message: 'Authentication & workspace required' });
    return;
  }

  const parsed = createJobSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const data = parsed.data;

  // Plan Limit Check for Published Jobs
  if (data.status === 'published') {
    const plan = getNormalizedPlan(req.workspace.plan);
    const activeJobsCount = await Job.countDocuments({
      workspaceId: req.workspace._id,
      status: 'published',
    });
    if (activeJobsCount >= plan.limits.activeJobs) {
      res.status(403).json({
        success: false,
        message: `Active job posting limit reached (${plan.limits.activeJobs} max on ${plan.name} plan). Please upgrade your subscription to publish more roles.`,
        code: 'PLAN_LIMIT_REACHED',
        limit: plan.limits.activeJobs,
        current: activeJobsCount,
      });
      return;
    }
  }

  const slug = await generateJobSlug(data.title, req.workspace.slug);

  const job = await Job.create({
    ...data,
    slug,
    workspaceId: req.workspace._id,
    createdBy: req.user.userId,
    publishedAt: data.status === 'published' ? new Date() : undefined,
  });

  res.status(201).json({
    success: true,
    message: `Job ${data.status === 'published' ? 'published' : 'created as draft'} successfully`,
    data: { job },
  });
}

export async function getWorkspaceJobs(req: Request, res: Response): Promise<void> {
  if (!req.workspace) {
    res.status(400).json({ success: false, message: 'Active workspace required' });
    return;
  }

  const {
    status,
    department,
    employmentType,
    experienceLevel,
    isRemote,
    search,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    page = '1',
    limit = '10',
  } = req.query;

  const query: any = { workspaceId: req.workspace._id };

  if (status && status !== 'all') {
    query.status = status;
  }
  if (department && department !== 'all') {
    query.department = department;
  }
  if (employmentType && employmentType !== 'all') {
    query.employmentType = employmentType;
  }
  if (experienceLevel && experienceLevel !== 'all') {
    query.experienceLevel = experienceLevel;
  }
  if (isRemote !== undefined) {
    query.isRemote = isRemote === 'true';
  }
  if (search) {
    query.$or = [
      { title: { $regex: String(search), $options: 'i' } },
      { department: { $regex: String(search), $options: 'i' } },
      { requiredSkills: { $in: [new RegExp(String(search), 'i')] } },
    ];
  }

  const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
  const limitNum = Math.max(1, Math.min(50, parseInt(String(limit), 10) || 10));
  const skip = (pageNum - 1) * limitNum;

  const sortOptions: any = {};
  sortOptions[String(sortBy)] = sortOrder === 'asc' ? 1 : -1;

  const [jobs, total, countsAgg] = await Promise.all([
    Job.find(query).sort(sortOptions).skip(skip).limit(limitNum),
    Job.countDocuments(query),
    Job.aggregate([
      { $match: { workspaceId: req.workspace._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  const counts: Record<string, number> = {
    all: 0,
    draft: 0,
    published: 0,
    paused: 0,
    closed: 0,
  };

  countsAgg.forEach((item) => {
    if (counts[item._id] !== undefined) {
      counts[item._id] = item.count;
      counts.all += item.count;
    }
  });

  res.status(200).json({
    success: true,
    data: {
      jobs,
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

export async function getJobById(req: Request, res: Response): Promise<void> {
  const { jobId } = req.params;
  const workspaceId = req.workspace?._id;

  const query: any = { _id: jobId };
  if (workspaceId) {
    query.workspaceId = workspaceId;
  }

  const job = await Job.findOne(query);
  if (!job) {
    res.status(404).json({ success: false, message: 'Job opening not found' });
    return;
  }

  // Aggregate database-backed recruitment metrics for this specific job
  const [stageCounts, totalApps] = await Promise.all([
    Application.aggregate([
      { $match: { jobId: job._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Application.countDocuments({ jobId: job._id }),
  ]);

  const pipelineSummary: Record<string, number> = {
    applied: 0,
    screening: 0,
    shortlisted: 0,
    interview: 0,
    selected: 0,
    rejected: 0,
  };

  stageCounts.forEach((s) => {
    if (pipelineSummary[s._id] !== undefined) {
      pipelineSummary[s._id] = s.count;
    }
  });

  const shortlistedCount =
    (pipelineSummary.shortlisted || 0) +
    (pipelineSummary.interview || 0) +
    (pipelineSummary.selected || 0);
  const interviewCount = (pipelineSummary.interview || 0) + (pipelineSummary.selected || 0);
  const selectedCount = pipelineSummary.selected || 0;

  const interviewConversion = totalApps > 0 ? Math.round((interviewCount / totalApps) * 100) : 0;
  const offerConversion = totalApps > 0 ? Math.round((selectedCount / totalApps) * 100) : 0;

  // 14-day application trends for this job
  const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
  const rawTrends = await Application.aggregate([
    {
      $match: {
        jobId: job._id,
        submittedAt: { $gte: fourteenDaysAgo },
      },
    },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$submittedAt' } },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const applicationTrends = rawTrends.map((t) => ({
    date: t._id,
    count: t.count,
  }));

  res.status(200).json({
    success: true,
    data: {
      job,
      metrics: {
        totalApplications: totalApps,
        shortlistedCount,
        interviewCount,
        selectedCount,
        interviewConversion,
        offerConversion,
        pipelineSummary,
        applicationTrends,
      },
    },
  });
}

export async function updateJob(req: Request, res: Response): Promise<void> {
  const { jobId } = req.params;
  const workspaceId = req.workspace?._id;

  const parsed = updateJobSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const existingJob = await Job.findOne({ _id: jobId, workspaceId });
  if (!existingJob) {
    res.status(404).json({ success: false, message: 'Job opening not found' });
    return;
  }

  const data = parsed.data;

  // Handle status transitions
  if (data.status === 'published' && existingJob.status !== 'published') {
    const plan = getNormalizedPlan(req.workspace?.plan);
    const activeJobsCount = await Job.countDocuments({
      workspaceId,
      status: 'published',
    });
    if (activeJobsCount >= plan.limits.activeJobs) {
      res.status(403).json({
        success: false,
        message: `Active job posting limit reached (${plan.limits.activeJobs} max on ${plan.name} plan). Please upgrade your subscription to publish more roles.`,
        code: 'PLAN_LIMIT_REACHED',
        limit: plan.limits.activeJobs,
        current: activeJobsCount,
      });
      return;
    }
    (data as any).publishedAt = new Date();
  } else if (data.status === 'closed' && existingJob.status !== 'closed') {
    (data as any).closedAt = new Date();
  }

  const updatedJob = await Job.findOneAndUpdate(
    { _id: jobId, workspaceId },
    { $set: data },
    { new: true, runValidators: true }
  );

  res.status(200).json({
    success: true,
    message: 'Job opening updated successfully',
    data: { job: updatedJob },
  });
}

export async function updateJobStatus(req: Request, res: Response): Promise<void> {
  const { jobId } = req.params;
  const { status } = req.body;
  const workspaceId = req.workspace?._id;

  if (!['draft', 'published', 'paused', 'closed'].includes(status)) {
    res.status(400).json({ success: false, message: 'Invalid status transition' });
    return;
  }

  if (status === 'published' && req.workspace) {
    const existing = await Job.findOne({ _id: jobId, workspaceId });
    if (existing && existing.status !== 'published') {
      const plan = getNormalizedPlan(req.workspace.plan);
      const activeJobsCount = await Job.countDocuments({
        workspaceId,
        status: 'published',
      });
      if (activeJobsCount >= plan.limits.activeJobs) {
        res.status(403).json({
          success: false,
          message: `Active job posting limit reached (${plan.limits.activeJobs} max on ${plan.name} plan). Please upgrade your subscription to publish more roles.`,
          code: 'PLAN_LIMIT_REACHED',
          limit: plan.limits.activeJobs,
          current: activeJobsCount,
        });
        return;
      }
    }
  }

  const updateFields: any = { status };
  if (status === 'published') updateFields.publishedAt = new Date();
  if (status === 'closed') updateFields.closedAt = new Date();

  const job = await Job.findOneAndUpdate(
    { _id: jobId, workspaceId },
    { $set: updateFields },
    { new: true }
  );

  if (!job) {
    res.status(404).json({ success: false, message: 'Job opening not found' });
    return;
  }

  res.status(200).json({
    success: true,
    message: `Job status updated to ${status}`,
    data: { job },
  });
}

export async function duplicateJob(req: Request, res: Response): Promise<void> {
  const { jobId } = req.params;
  const workspaceId = req.workspace?._id;

  const original = await Job.findOne({ _id: jobId, workspaceId });
  if (!original) {
    res.status(404).json({ success: false, message: 'Job opening not found' });
    return;
  }

  const newTitle = `${original.title} (Copy)`;
  const slug = await generateJobSlug(newTitle, req.workspace!.slug);

  const duplicated = await Job.create({
    workspaceId: original.workspaceId,
    title: newTitle,
    slug,
    department: original.department,
    description: original.description,
    responsibilities: original.responsibilities,
    requiredSkills: original.requiredSkills,
    preferredSkills: original.preferredSkills,
    location: original.location,
    isRemote: original.isRemote,
    employmentType: original.employmentType,
    experienceLevel: original.experienceLevel,
    yearsExperience: original.yearsExperience,
    educationLevel: original.educationLevel,
    salary: original.salary,
    screeningWeights: original.screeningWeights,
    applicationQuestions: original.applicationQuestions,
    status: 'draft',
    applicationsCount: 0,
    viewsCount: 0,
    createdBy: req.user!.userId,
  });

  res.status(201).json({
    success: true,
    message: 'Job opening duplicated as draft successfully',
    data: { job: duplicated },
  });
}

export async function deleteJob(req: Request, res: Response): Promise<void> {
  const { jobId } = req.params;
  const workspaceId = req.workspace?._id;

  const job = await Job.findOne({ _id: jobId, workspaceId });
  if (!job) {
    res.status(404).json({ success: false, message: 'Job opening not found' });
    return;
  }

  // Safety safeguard: if applications exist, prompt to close instead or verify confirmation flag
  const force = req.query.force === 'true';
  if (job.applicationsCount > 0 && !force) {
    res.status(400).json({
      success: false,
      message: `Cannot delete job with ${job.applicationsCount} existing application(s). Consider closing the position or append ?force=true to confirm permanent removal.`,
    });
    return;
  }

  await job.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Job opening deleted successfully',
  });
}

// -------------------------------------------------------------
// PUBLIC CANDIDATE JOB ENDPOINTS
// -------------------------------------------------------------

export async function getPublicJobs(req: Request, res: Response): Promise<void> {
  const {
    search,
    department,
    location,
    employmentType,
    experienceLevel,
    isRemote,
    page = '1',
    limit = '12',
  } = req.query;

  const query: any = { status: 'published' };

  if (department && department !== 'all') {
    query.department = department;
  }
  if (employmentType && employmentType !== 'all') {
    query.employmentType = employmentType;
  }
  if (experienceLevel && experienceLevel !== 'all') {
    query.experienceLevel = experienceLevel;
  }
  if (isRemote !== undefined) {
    query.isRemote = isRemote === 'true';
  }
  if (location && location !== 'all') {
    query.location = { $regex: String(location), $options: 'i' };
  }
  if (search) {
    query.$or = [
      { title: { $regex: String(search), $options: 'i' } },
      { department: { $regex: String(search), $options: 'i' } },
      { requiredSkills: { $in: [new RegExp(String(search), 'i')] } },
    ];
  }

  const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
  const limitNum = Math.max(1, Math.min(50, parseInt(String(limit), 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [jobs, total] = await Promise.all([
    Job.find(query)
      .populate('workspaceId', 'companyName name logoUrl website industry location')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    Job.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    data: {
      jobs,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    },
  });
}

export async function getPublicJobBySlugOrId(req: Request, res: Response): Promise<void> {
  const slugOrId = String(req.params.slugOrId);

  let query: any;
  if (mongoose.Types.ObjectId.isValid(slugOrId)) {
    query = {
      $or: [{ _id: slugOrId }, { slug: slugOrId }],
      status: 'published',
    };
  } else {
    query = { slug: slugOrId, status: 'published' };
  }

  // Atomically increment view count
  const job = await Job.findOneAndUpdate(
    query,
    { $inc: { viewsCount: 1 } },
    { new: true }
  ).populate('workspaceId', 'companyName name logoUrl website industry location');

  if (!job) {
    res.status(404).json({
      success: false,
      message: 'Job opening not found or is no longer published.',
    });
    return;
  }

  res.status(200).json({
    success: true,
    data: { job },
  });
}
