import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import { verifyAccessToken } from '../utils/token.js';
import { Membership } from '../models/Membership.model.js';
import { Workspace } from '../models/Workspace.model.js';
import { env } from '../config/env.js';

export interface McpAuthRequest extends Request {
  mcpContext?: {
    workspaceId: string;
    userId?: string;
    workspaceName: string;
    role: string;
    clientType: string;
  };
}

/**
 * MCP Rate Limiter: Protects against runaway AI query loops
 */
export const mcpRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 60, // 60 tool calls per minute per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    jsonrpc: '2.0',
    error: {
      code: -32000,
      message: 'MCP Rate limit exceeded. Maximum 60 requests per minute.',
    },
  },
});

/**
 * Authenticates incoming MCP requests via:
 * 1. Bearer JWT Access Token (issued to recruiter/admin).
 * 2. Dedicated x-mcp-key or Authorization Bearer key if configured in environment.
 * Validates workspace membership and restricts to authorized roles.
 */
export async function authenticateMcp(
  req: McpAuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    const mcpApiKey = (req.headers['x-mcp-key'] as string) || (req.query.mcpKey as string);
    const requestedWorkspaceId = (req.headers['x-workspace-id'] as string) || (req.query.workspaceId as string);

    // 1. API Key Authentication (Machine-to-Machine / Claude Desktop / IDE)
    if (mcpApiKey && env.MCP_API_KEY && mcpApiKey === env.MCP_API_KEY) {
      if (!requestedWorkspaceId || !mongoose.Types.ObjectId.isValid(requestedWorkspaceId)) {
        res.status(400).json({
          jsonrpc: '2.0',
          error: {
            code: -32602,
            message: 'x-workspace-id header is required when using MCP API Key authentication.',
          },
        });
        return;
      }

      const workspace = await Workspace.findById(requestedWorkspaceId);
      if (!workspace) {
        res.status(404).json({
          jsonrpc: '2.0',
          error: {
            code: -32602,
            message: 'Target workspace not found.',
          },
        });
        return;
      }

      req.mcpContext = {
        workspaceId: workspace._id.toString(),
        workspaceName: workspace.name,
        role: 'admin',
        clientType: (req.headers['x-mcp-client'] as string) || 'external_ai_client',
      };

      next();
      return;
    }

    // 2. JWT Bearer Token Authentication (User sessions, Web UI, Recruiter copilot)
    let token: string | undefined;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (req.cookies && req.cookies.accessToken) {
      token = req.cookies.accessToken;
    }

    if (!token) {
      res.status(401).json({
        jsonrpc: '2.0',
        error: {
          code: -32001,
          message: 'Authentication required. Provide a valid Bearer token or x-mcp-key.',
        },
      });
      return;
    }

    const payload = verifyAccessToken(token);

    // Only recruiters or admins may query recruitment intelligence via MCP
    if (payload.role !== 'recruiter' && payload.role !== 'admin') {
      res.status(403).json({
        jsonrpc: '2.0',
        error: {
          code: -32003,
          message: 'Forbidden: MCP access is restricted to recruiters and hiring team administrators.',
        },
      });
      return;
    }

    const targetWsId = requestedWorkspaceId || payload.workspaceId;
    if (!targetWsId || !mongoose.Types.ObjectId.isValid(targetWsId)) {
      res.status(400).json({
        jsonrpc: '2.0',
        error: {
          code: -32602,
          message: 'Valid workspace context required via x-workspace-id header.',
        },
      });
      return;
    }

    // Check membership in the target workspace
    const membership = await Membership.findOne({
      workspaceId: new mongoose.Types.ObjectId(targetWsId),
      userId: new mongoose.Types.ObjectId(payload.userId),
      status: 'active',
    });

    if (!membership && payload.role !== 'admin') {
      res.status(403).json({
        jsonrpc: '2.0',
        error: {
          code: -32003,
          message: 'Access denied: You are not a member of the requested workspace.',
        },
      });
      return;
    }

    const workspace = await Workspace.findById(targetWsId);
    if (!workspace) {
      res.status(404).json({
        jsonrpc: '2.0',
        error: {
          code: -32602,
          message: 'Workspace not found.',
        },
      });
      return;
    }

    req.mcpContext = {
      workspaceId: workspace._id.toString(),
      userId: payload.userId,
      workspaceName: workspace.name,
      role: membership?.role || 'admin',
      clientType: (req.headers['x-mcp-client'] as string) || 'ai_client',
    };

    next();
  } catch (err) {
    res.status(401).json({
      jsonrpc: '2.0',
      error: {
        code: -32001,
        message: `Authentication failed: ${(err as Error).message}`,
      },
    });
  }
}
