import { Request, Response } from 'express';
import { z } from 'zod';
import { AiAssistantService } from '../services/aiAssistant.service.js';

const querySchema = z.object({
  query: z.string().min(1, 'Query cannot be empty').max(500, 'Query too long'),
});

/**
 * Handle natural language query for the recruitment assistant.
 */
export async function askAssistant(req: Request, res: Response): Promise<void> {
  try {
    const currentWorkspaceId = req.workspace?._id?.toString() || req.user?.workspaceId?.toString();
    if (!currentWorkspaceId) {
      res.status(400).json({ success: false, message: 'Workspace context required' });
      return;
    }

    const parsed = querySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: parsed.error.format(),
      });
      return;
    }

    const userName = req.user?.doc?.name || req.user?.email || 'Recruiter';
    const response = await AiAssistantService.processQuery(
      currentWorkspaceId,
      parsed.data.query,
      userName
    );

    res.status(200).json({
      success: true,
      data: response,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to process assistant query',
      error: (error as Error).message,
    });
  }
}

/**
 * Get recommended quick prompts for the assistant UI.
 */
export async function getQuickPrompts(_req: Request, res: Response): Promise<void> {
  const prompts = [
    {
      label: 'Application Volume',
      query: 'How many applications did we receive this month?',
      icon: 'Calendar',
    },
    {
      label: 'Top Matches',
      query: 'Which candidates have the highest skill match?',
      icon: 'Sparkles',
    },
    {
      label: 'Role Candidates',
      query: 'Show candidates for the React developer position',
      icon: 'Users',
    },
    {
      label: 'Interview Pipeline',
      query: 'How many candidates are awaiting interviews?',
      icon: 'Clock',
    },
    {
      label: 'Hiring Funnel',
      query: 'Summarize the hiring funnel',
      icon: 'TrendingUp',
    },
    {
      label: 'Manual Review',
      query: 'Show applications requiring manual review',
      icon: 'AlertTriangle',
    },
  ];

  res.status(200).json({
    success: true,
    data: prompts,
  });
}
