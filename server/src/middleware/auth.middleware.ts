import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, TokenPayload } from '../utils/token.js';
import { User, IUser, UserRole } from '../models/User.model.js';
import { Membership, IMembership, WorkspaceRole } from '../models/Membership.model.js';
import { Workspace, IWorkspace } from '../models/Workspace.model.js';
import rateLimit from 'express-rate-limit';

// Augment Express Request interface
declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload & { doc?: IUser };
      workspace?: IWorkspace;
      membership?: IMembership;
    }
  }
}

/**
 * Validates JWT access token from Authorization header (Bearer) or HTTP-only cookie
 */
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    let token: string | undefined;

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (req.cookies && req.cookies.accessToken) {
      token = req.cookies.accessToken;
    }

    if (!token) {
      res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.',
      });
      return;
    }

    const payload = verifyAccessToken(token);
    req.user = payload;
    next();
  } catch (error) {
    res.status(401).json({
      success: false,
      message: 'Invalid or expired session. Please refresh your token or log in.',
    });
  }
}

/**
 * Populates req.user if an auth token is provided, but allows unauthenticated requests
 */
export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    let token: string | undefined;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    } else if (req.cookies && req.cookies.accessToken) {
      token = req.cookies.accessToken;
    }
    if (token) {
      const payload = verifyAccessToken(token);
      req.user = payload;
    }
  } catch {
    // Continue unauthenticated
  }
  next();
}

/**
 * Restricts access to specific user roles (e.g. recruiter, applicant, admin)
 */
export function requireRole(allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: `Forbidden: Access restricted to ${allowedRoles.join(' or ')} accounts.`,
      });
      return;
    }

    next();
  };
}

/**
 * Ensures request has an active workspace context and validates workspace membership
 */
export async function requireWorkspace(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required.' });
    return;
  }

  // Only recruiters and admins participate in workspaces
  if (req.user.role === 'applicant') {
    res.status(403).json({
      success: false,
      message: 'Applicants cannot access workspace resources.',
    });
    return;
  }

  const workspaceId =
    (req.params.workspaceId as string) ||
    (req.headers['x-workspace-id'] as string) ||
    req.user.workspaceId;

  if (!workspaceId) {
    res.status(400).json({
      success: false,
      message: 'No active workspace selected. Please specify or select a workspace.',
    });
    return;
  }

  try {
    const workspace = await Workspace.findById(workspaceId);
    if (!workspace) {
      res.status(404).json({
        success: false,
        message: 'Workspace not found.',
      });
      return;
    }

    const membership = await Membership.findOne({
      workspaceId: workspace._id,
      userId: req.user.userId,
      status: 'active',
    });

    if (!membership && req.user.role !== 'admin') {
      res.status(403).json({
        success: false,
        message: 'You are not a member of this workspace.',
      });
      return;
    }

    req.workspace = workspace;
    if (membership) {
      req.membership = membership;
    }
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Enforces role-based permissions inside a workspace (owner, admin, recruiter, viewer)
 */
export function requireWorkspaceRole(allowedRoles: WorkspaceRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.membership && req.user?.role !== 'admin') {
      res.status(403).json({
        success: false,
        message: 'Workspace membership required.',
      });
      return;
    }

    if (req.user?.role === 'admin') {
      next();
      return;
    }

    if (req.membership && !allowedRoles.includes(req.membership.role)) {
      res.status(403).json({
        success: false,
        message: `Forbidden: Requires workspace role of ${allowedRoles.join(' or ')}. Your role is ${req.membership.role}.`,
      });
      return;
    }

    next();
  };
}

/**
 * Rate limiters for security protection
 */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // 30 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again after 15 minutes.',
  },
});

export const passwordResetRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5, // 5 attempts per hour
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many password reset requests. Please try again later.',
  },
});
