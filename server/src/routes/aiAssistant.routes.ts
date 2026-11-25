import { Router } from 'express';
import { askAssistant, getQuickPrompts } from '../controllers/aiAssistant.controller.js';
import {
  requireAuth,
  requireRole,
  requireWorkspace,
  requireWorkspaceRole,
} from '../middleware/auth.middleware.js';

export const assistantRouter = Router();

// Assistant routes require recruiter authentication and workspace membership
assistantRouter.use(
  requireAuth,
  requireRole(['recruiter', 'admin']),
  requireWorkspace,
  requireWorkspaceRole(['owner', 'admin', 'recruiter', 'viewer'])
);

assistantRouter.post('/query', askAssistant);
assistantRouter.get('/quick-prompts', getQuickPrompts);
