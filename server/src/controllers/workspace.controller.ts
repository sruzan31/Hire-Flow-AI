import { Request, Response } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { Workspace } from '../models/Workspace.model.js';
import { Membership, WorkspaceRole } from '../models/Membership.model.js';
import { User } from '../models/User.model.js';
import { Job } from '../models/Job.model.js';
import { Application } from '../models/Application.model.js';
import { HIREFLOW_PLANS, getNormalizedPlan } from '../config/plans.config.js';

const createWorkspaceSchema = z.object({
  name: z.string().min(2, 'Workspace name must be at least 2 characters'),
  companyName: z.string().min(2, 'Company name is required'),
  website: z.string().optional(),
  industry: z.string().optional(),
  location: z.string().optional(),
});

const updateWorkspaceSchema = z.object({
  name: z.string().min(2).optional(),
  companyName: z.string().min(2).optional(),
  website: z.string().optional(),
  industry: z.string().optional(),
  location: z.string().optional(),
  logoUrl: z.string().optional(),
  defaultScreeningWeights: z
    .object({
      skills: z.number().min(0).max(100),
      experience: z.number().min(0).max(100),
      projects: z.number().min(0).max(100),
      education: z.number().min(0).max(100),
      preferredSkills: z.number().min(0).max(100),
    })
    .optional(),
  settings: z
    .object({
      allowMemberInvites: z.boolean().optional(),
      careerPageEnabled: z.boolean().optional(),
      emailNotificationOnApplication: z.boolean().optional(),
    })
    .optional(),
});

const inviteMemberSchema = z.object({
  email: z.string().email('Invalid email address'),
  role: z.enum(['admin', 'recruiter', 'viewer']),
});

const updateRoleSchema = z.object({
  role: z.enum(['admin', 'recruiter', 'viewer']),
});

async function generateUniqueSlug(baseName: string): Promise<string> {
  let slug = baseName
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (!slug) slug = 'workspace';

  let uniqueSlug = slug;
  let counter = 1;
  while (await Workspace.findOne({ slug: uniqueSlug })) {
    uniqueSlug = `${slug}-${counter}`;
    counter++;
  }
  return uniqueSlug;
}

export async function createWorkspace(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required' });
    return;
  }

  if (req.user.role === 'applicant') {
    res.status(403).json({
      success: false,
      message: 'Applicants cannot create company workspaces',
    });
    return;
  }

  const parsed = createWorkspaceSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const { name, companyName, website, industry, location } = parsed.data;
  const slug = await generateUniqueSlug(name);

  const workspace = await Workspace.create({
    name,
    companyName,
    slug,
    website,
    industry,
    location,
    ownerId: req.user.userId,
    plan: 'growth',
  });

  await Membership.create({
    workspaceId: workspace._id,
    userId: req.user.userId,
    role: 'owner',
    status: 'active',
  });

  // Update user active workspace
  await User.findByIdAndUpdate(req.user.userId, {
    activeWorkspaceId: workspace._id,
  });

  res.status(201).json({
    success: true,
    message: 'Workspace created successfully',
    data: { workspace },
  });
}

export async function getWorkspaces(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required' });
    return;
  }

  const memberships = await Membership.find({
    userId: req.user.userId,
    status: 'active',
  }).populate('workspaceId');

  const workspaces = memberships
    .filter((m) => m.workspaceId)
    .map((m) => ({
      workspace: m.workspaceId,
      role: m.role,
      joinedAt: m.joinedAt,
    }));

  res.status(200).json({
    success: true,
    data: { workspaces },
  });
}

export async function getWorkspaceById(req: Request, res: Response): Promise<void> {
  const { workspaceId } = req.params;

  const workspace = await Workspace.findById(workspaceId);
  if (!workspace) {
    res.status(404).json({ success: false, message: 'Workspace not found' });
    return;
  }

  const memberCount = await Membership.countDocuments({
    workspaceId: workspace._id,
    status: 'active',
  });

  res.status(200).json({
    success: true,
    data: {
      workspace,
      memberCount,
    },
  });
}

export async function updateWorkspace(req: Request, res: Response): Promise<void> {
  const { workspaceId } = req.params;

  const parsed = updateWorkspaceSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const workspace = await Workspace.findByIdAndUpdate(
    workspaceId,
    { $set: parsed.data },
    { new: true }
  );

  if (!workspace) {
    res.status(404).json({ success: false, message: 'Workspace not found' });
    return;
  }

  res.status(200).json({
    success: true,
    message: 'Workspace updated successfully',
    data: { workspace },
  });
}

export async function switchWorkspace(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required' });
    return;
  }

  const { workspaceId } = req.params;

  const membership = await Membership.findOne({
    workspaceId,
    userId: req.user.userId,
    status: 'active',
  });

  if (!membership && req.user.role !== 'admin') {
    res.status(403).json({
      success: false,
      message: 'You are not an active member of this workspace',
    });
    return;
  }

  await User.findByIdAndUpdate(req.user.userId, {
    activeWorkspaceId: workspaceId,
  });

  const workspace = await Workspace.findById(workspaceId);

  res.status(200).json({
    success: true,
    message: 'Switched active workspace successfully',
    data: { workspace },
  });
}

export async function getMembers(req: Request, res: Response): Promise<void> {
  const { workspaceId } = req.params;

  const memberships = await Membership.find({ workspaceId })
    .populate('userId', 'name email avatarUrl role')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    data: { members: memberships },
  });
}

export async function inviteMember(req: Request, res: Response): Promise<void> {
  if (!req.user || !req.membership) {
    res.status(401).json({ success: false, message: 'Authentication required' });
    return;
  }

  const { workspaceId } = req.params;

  const parsed = inviteMemberSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const { email, role } = parsed.data;

  // Prevent privilege escalation: only owners can invite admins
  if (role === 'admin' && req.membership.role !== 'owner' && req.user.role !== 'admin') {
    res.status(403).json({
      success: false,
      message: 'Only workspace owners can invite admin members',
    });
    return;
  }

  // Check if invited user already exists in platform
  let user = await User.findOne({ email });

  if (user) {
    const existingMembership = await Membership.findOne({
      workspaceId,
      userId: user._id,
    });

    if (existingMembership) {
      res.status(409).json({
        success: false,
        message: 'This user is already a member or has a pending invitation for this workspace',
      });
      return;
    }
  }

  // If user does not exist yet, create a placeholder user account
  if (!user) {
    const tempPasswordHash = await import('bcryptjs').then((b) =>
      b.default.hash(crypto.randomBytes(16).toString('hex'), 10)
    );
    user = await User.create({
      name: email.split('@')[0],
      email,
      passwordHash: tempPasswordHash,
      role: 'recruiter',
      isEmailVerified: false,
    });
  }

  const inviteToken = crypto.randomBytes(32).toString('hex');
  const inviteExpires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  const membership = await Membership.create({
    workspaceId,
    userId: user._id,
    role,
    status: 'invited',
    inviteToken,
    inviteExpires,
    invitedBy: req.user.userId,
  });

  console.log(`✉️ Invite generated for ${email} to workspace ${workspaceId}: token=${inviteToken}`);

  res.status(201).json({
    success: true,
    message: `Invitation sent to ${email}`,
    data: {
      membershipId: membership._id,
      inviteToken: process.env.NODE_ENV !== 'production' ? inviteToken : undefined,
    },
  });
}

export async function updateMemberRole(req: Request, res: Response): Promise<void> {
  const { workspaceId, memberId } = req.params;

  const parsed = updateRoleSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: 'Invalid role specified',
    });
    return;
  }

  const targetMembership = await Membership.findOne({
    _id: memberId,
    workspaceId,
  });

  if (!targetMembership) {
    res.status(404).json({ success: false, message: 'Membership not found' });
    return;
  }

  // Cannot modify owner role
  if (targetMembership.role === 'owner') {
    res.status(403).json({
      success: false,
      message: 'Workspace owner role cannot be modified',
    });
    return;
  }

  targetMembership.role = parsed.data.role;
  await targetMembership.save();

  res.status(200).json({
    success: true,
    message: 'Member role updated successfully',
    data: { membership: targetMembership },
  });
}

export async function removeMember(req: Request, res: Response): Promise<void> {
  const { workspaceId, memberId } = req.params;

  const targetMembership = await Membership.findOne({
    _id: memberId,
    workspaceId,
  });

  if (!targetMembership) {
    res.status(404).json({ success: false, message: 'Membership not found' });
    return;
  }

  // Owner cannot be removed
  if (targetMembership.role === 'owner') {
    res.status(403).json({
      success: false,
      message: 'The workspace owner cannot be removed',
    });
    return;
  }

  await targetMembership.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Member removed from workspace successfully',
  });
}

export async function acceptInvite(req: Request, res: Response): Promise<void> {
  const { token } = req.body;

  if (!token) {
    res.status(400).json({ success: false, message: 'Invite token is required' });
    return;
  }

  const membership = await Membership.findOne({
    inviteToken: token,
    inviteExpires: { $gt: new Date() },
    status: 'invited',
  });

  if (!membership) {
    res.status(400).json({
      success: false,
      message: 'Invalid or expired invitation token',
    });
    return;
  }

  membership.status = 'active';
  membership.inviteToken = undefined;
  membership.inviteExpires = undefined;
  membership.joinedAt = new Date();
  await membership.save();

  res.status(200).json({
    success: true,
    message: 'Invitation accepted! You now have access to the workspace.',
    data: { workspaceId: membership.workspaceId },
  });
}

// -------------------------------------------------------------
// SUBSCRIPTION & PLAN MANAGEMENT
// -------------------------------------------------------------

export async function getWorkspaceSubscription(req: Request, res: Response): Promise<void> {
  if (!req.workspace) {
    res.status(400).json({ success: false, message: 'Active workspace required' });
    return;
  }

  const workspace = await Workspace.findById(req.workspace._id);
  if (!workspace) {
    res.status(404).json({ success: false, message: 'Workspace not found' });
    return;
  }

  const plan = getNormalizedPlan(workspace.plan);

  // Compute live database usage
  const [activeJobsCount, candidatesCount] = await Promise.all([
    Job.countDocuments({ workspaceId: workspace._id, status: 'published' }),
    Application.countDocuments({ workspaceId: workspace._id }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      planId: plan.id,
      planName: plan.name,
      billingCycle: workspace.billingCycle || 'monthly',
      planDetails: plan,
      usage: {
        activeJobs: activeJobsCount,
        activeJobsLimit: plan.limits.activeJobs,
        candidateProfiles: candidatesCount,
        candidateProfilesLimit: plan.limits.candidateProfiles,
      },
      allPlans: Object.values(HIREFLOW_PLANS),
    },
  });
}

const changePlanSchema = z.object({
  plan: z.enum(['starter', 'growth', 'business', 'enterprise']),
  billingCycle: z.enum(['monthly', 'yearly']).default('monthly'),
});

export async function changeWorkspacePlan(req: Request, res: Response): Promise<void> {
  if (!req.workspace) {
    res.status(400).json({ success: false, message: 'Active workspace required' });
    return;
  }

  const parsed = changePlanSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: 'Invalid plan selection',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const { plan: targetPlanId, billingCycle } = parsed.data;
  const targetPlan = HIREFLOW_PLANS[targetPlanId];

  // If selecting Enterprise, direct to consultation
  if (targetPlanId === 'enterprise') {
    res.status(200).json({
      success: true,
      message: 'Enterprise consultation request initiated. A dedicated specialist will contact you.',
      requiresConsultation: true,
      data: {
        targetPlan,
      },
    });
    return;
  }

  // Downgrade check: verify current active jobs fit within target limits
  const activeJobsCount = await Job.countDocuments({
    workspaceId: req.workspace._id,
    status: 'published',
  });

  if (activeJobsCount > targetPlan.limits.activeJobs) {
    res.status(400).json({
      success: false,
      message: `Cannot change to ${targetPlan.name} plan: Workspace currently has ${activeJobsCount} published active jobs, but the ${targetPlan.name} limit is ${targetPlan.limits.activeJobs}. Please close or pause excess jobs first.`,
      code: 'EXCEEDS_TARGET_LIMIT',
      currentActiveJobs: activeJobsCount,
      targetLimit: targetPlan.limits.activeJobs,
    });
    return;
  }

  const updatedWorkspace = await Workspace.findByIdAndUpdate(
    req.workspace._id,
    {
      plan: targetPlanId,
      billingCycle,
    },
    { new: true }
  );

  res.status(200).json({
    success: true,
    message: `Workspace subscription updated to ${targetPlan.name} (${billingCycle} billing) successfully.`,
    data: {
      workspace: updatedWorkspace,
      plan: targetPlan,
      billingCycle,
    },
  });
}

const salesInquirySchema = z.object({
  name: z.string().min(2, 'Name is required'),
  email: z.string().email('Valid email is required'),
  company: z.string().min(1, 'Company is required'),
  teamSize: z.string().optional().default('50-200'),
  message: z.string().optional().default(''),
});

export async function submitSalesInquiry(req: Request, res: Response): Promise<void> {
  const parsed = salesInquirySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const lead = parsed.data;

  console.log('Enterprise Sales Inquiry received:', {
    ...lead,
    workspaceId: req.workspace?._id,
    userId: req.user?.userId,
    receivedAt: new Date().toISOString(),
  });

  res.status(200).json({
    success: true,
    message: `Thank you, ${lead.name}! Your Enterprise consultation request for ${lead.company} has been received. Our solutions team will contact you within 1 business day.`,
    data: { lead },
  });
}

export async function getPublicPlans(req: Request, res: Response): Promise<void> {
  res.status(200).json({
    success: true,
    data: {
      plans: Object.values(HIREFLOW_PLANS),
    },
  });
}
