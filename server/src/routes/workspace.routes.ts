import { Router } from 'express';
import {
  createWorkspace,
  getWorkspaces,
  getWorkspaceById,
  updateWorkspace,
  switchWorkspace,
  getMembers,
  inviteMember,
  updateMemberRole,
  removeMember,
  acceptInvite,
  getWorkspaceSubscription,
  changeWorkspacePlan,
  submitSalesInquiry,
} from '../controllers/workspace.controller.js';
import {
  requireAuth,
  requireRole,
  requireWorkspace,
  requireWorkspaceRole,
} from '../middleware/auth.middleware.js';

export const workspaceRouter = Router();

// Public / Token-based
workspaceRouter.post('/invites/accept', acceptInvite);

// Recruiter / Admin Workspace Management
workspaceRouter.use(requireAuth);
workspaceRouter.use(requireRole(['recruiter', 'admin']));

workspaceRouter.post('/', createWorkspace);
workspaceRouter.get('/', getWorkspaces);
workspaceRouter.post('/switch/:workspaceId', switchWorkspace);

// Specific Workspace Scope (requires active membership)
workspaceRouter.get('/:workspaceId', requireWorkspace, getWorkspaceById);
workspaceRouter.patch(
  '/:workspaceId',
  requireWorkspace,
  requireWorkspaceRole(['owner', 'admin']),
  updateWorkspace
);

// Team Members
workspaceRouter.get('/:workspaceId/members', requireWorkspace, getMembers);
workspaceRouter.post(
  '/:workspaceId/invites',
  requireWorkspace,
  requireWorkspaceRole(['owner', 'admin']),
  inviteMember
);
workspaceRouter.patch(
  '/:workspaceId/members/:memberId',
  requireWorkspace,
  requireWorkspaceRole(['owner', 'admin']),
  updateMemberRole
);
workspaceRouter.delete(
  '/:workspaceId/members/:memberId',
  requireWorkspace,
  requireWorkspaceRole(['owner', 'admin']),
  removeMember
);

// Subscription & Plan Limits
workspaceRouter.get(
  '/:workspaceId/subscription',
  requireWorkspace,
  getWorkspaceSubscription
);
workspaceRouter.post(
  '/:workspaceId/subscription/change-plan',
  requireWorkspace,
  requireWorkspaceRole(['owner', 'admin']),
  changeWorkspacePlan
);
workspaceRouter.post(
  '/:workspaceId/subscription/sales-inquiry',
  requireWorkspace,
  submitSalesInquiry
);
