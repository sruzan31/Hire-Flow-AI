import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { z } from 'zod';
import { User, IUser, UserRole } from '../models/User.model.js';
import { Workspace } from '../models/Workspace.model.js';
import { Membership } from '../models/Membership.model.js';
import { env } from '../config/env.js';
import { ensureDemoWorkspaceSeeded } from '../services/demoSeed.service.js';
import {
  generateAccessToken,
  createRefreshToken,
  rotateRefreshToken,
  revokeRefreshToken,
  revokeAllUserTokens,
  setAuthCookies,
  clearAuthCookies,
} from '../utils/token.js';

// Validation Schemas
const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['recruiter', 'applicant']).default('applicant'),
  companyName: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

const updateProfileSchema = z.object({
  name: z.string().min(2).optional(),
  phone: z.string().optional(),
  bio: z.string().optional(),
  avatarUrl: z.string().optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters'),
});

const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
});

const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters'),
});

// Helper to generate a clean, unique workspace slug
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

export async function register(req: Request, res: Response): Promise<void> {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const { name, email, password, role, companyName } = parsed.data;

  // 1. Check existing user
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    res.status(409).json({
      success: false,
      message: 'An account with this email already exists.',
    });
    return;
  }

  // 2. Hash password with bcrypt
  const salt = await bcrypt.genSalt(12);
  const passwordHash = await bcrypt.hash(password, salt);

  // 3. Create user
  const user = new User({
    name,
    email,
    passwordHash,
    role,
    isEmailVerified: false,
  });

  let workspace = null;

  // 4. If recruiter, automatically create company workspace & owner membership
  if (role === 'recruiter') {
    const finalCompanyName = companyName?.trim() || `${name}'s Company`;
    const slug = await generateUniqueSlug(finalCompanyName);

    workspace = await Workspace.create({
      name: finalCompanyName,
      companyName: finalCompanyName,
      slug,
      ownerId: user._id,
      plan: 'growth',
    });

    await Membership.create({
      workspaceId: workspace._id,
      userId: user._id,
      role: 'owner',
      status: 'active',
      joinedAt: new Date(),
    });

    user.activeWorkspaceId = workspace._id;
  }

  await user.save();

  // 5. Generate tokens and issue cookies
  const accessToken = generateAccessToken({
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
    workspaceId: workspace?._id.toString(),
  });

  const ipAddress = req.ip || req.socket.remoteAddress || '';
  const userAgent = req.headers['user-agent'] || '';
  const refreshToken = await createRefreshToken(user._id, workspace?._id, ipAddress, userAgent);

  setAuthCookies(res, accessToken, refreshToken);

  res.status(201).json({
    success: true,
    message: 'Registration successful',
    data: {
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl,
        activeWorkspaceId: user.activeWorkspaceId,
      },
      workspace: workspace
        ? {
            id: workspace._id.toString(),
            name: workspace.name,
            slug: workspace.slug,
            companyName: workspace.companyName,
          }
        : null,
      accessToken,
    },
  });
}

export async function login(req: Request, res: Response): Promise<void> {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const { email, password } = parsed.data;

  // Explicitly select passwordHash
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    res.status(401).json({
      success: false,
      message: 'Invalid email or password.',
    });
    return;
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    res.status(401).json({
      success: false,
      message: 'Invalid email or password.',
    });
    return;
  }

  // Update last login timestamp
  user.lastLoginAt = new Date();
  await user.save();

  // If recruiter, find their active workspace
  let workspace = null;
  if (user.role === 'recruiter') {
    if (user.activeWorkspaceId) {
      workspace = await Workspace.findById(user.activeWorkspaceId);
    }
    if (!workspace) {
      // Find first membership
      const membership = await Membership.findOne({
        userId: user._id,
        status: 'active',
      }).populate('workspaceId');

      if (membership && membership.workspaceId) {
        workspace = membership.workspaceId as any;
        user.activeWorkspaceId = workspace._id;
        await user.save();
      }
    }
  }

  const accessToken = generateAccessToken({
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
    workspaceId: workspace?._id?.toString(),
  });

  const ipAddress = req.ip || req.socket.remoteAddress || '';
  const userAgent = req.headers['user-agent'] || '';
  const refreshToken = await createRefreshToken(user._id, workspace?._id, ipAddress, userAgent);

  setAuthCookies(res, accessToken, refreshToken);

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: {
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl,
        activeWorkspaceId: user.activeWorkspaceId,
      },
      workspace: workspace
        ? {
            id: workspace._id.toString(),
            name: workspace.name,
            slug: workspace.slug,
            companyName: workspace.companyName,
          }
        : null,
      accessToken,
    },
  });
}

/**
 * Returns whether Demo Mode is enabled and the demo recruiter email (never exposes password).
 */
export async function getDemoStatus(_req: Request, res: Response): Promise<void> {
  res.status(200).json({
    success: true,
    data: {
      enabled: env.DEMO_MODE_ENABLED,
      email: env.DEMO_MODE_ENABLED ? env.DEMO_RECRUITER_EMAIL : null,
    },
  });
}

/**
 * Authenticates the configured Demo Recruiter account through the standard bcrypt + JWT + cookie flow.
 */
export async function demoLogin(req: Request, res: Response): Promise<void> {
  if (!env.DEMO_MODE_ENABLED) {
    res.status(403).json({
      success: false,
      message: 'Demo access is disabled in this environment.',
    });
    return;
  }

  await ensureDemoWorkspaceSeeded();

  const demoEmail = env.DEMO_RECRUITER_EMAIL.toLowerCase().trim();
  const user = await User.findOne({ email: demoEmail }).select('+passwordHash');
  if (!user) {
    res.status(500).json({
      success: false,
      message: 'Demo recruiter account is unavailable.',
    });
    return;
  }

  const isPasswordValid = await user.comparePassword(env.DEMO_RECRUITER_PASSWORD);
  if (!isPasswordValid) {
    res.status(401).json({
      success: false,
      message: 'Demo account credentials verification failed.',
    });
    return;
  }

  user.lastLoginAt = new Date();
  await user.save();

  let workspace = null;
  if (user.activeWorkspaceId) {
    workspace = await Workspace.findById(user.activeWorkspaceId);
  }
  if (!workspace) {
    const membership = await Membership.findOne({
      userId: user._id,
      status: 'active',
    }).populate('workspaceId');

    if (membership && membership.workspaceId) {
      workspace = membership.workspaceId as any;
      user.activeWorkspaceId = workspace._id;
      await user.save();
    }
  }

  const accessToken = generateAccessToken({
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
    workspaceId: workspace?._id?.toString(),
  });

  const ipAddress = req.ip || req.socket.remoteAddress || '';
  const userAgent = req.headers['user-agent'] || '';
  const refreshToken = await createRefreshToken(user._id, workspace?._id, ipAddress, userAgent);

  setAuthCookies(res, accessToken, refreshToken);

  res.status(200).json({
    success: true,
    message: 'Demo login successful',
    data: {
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl,
        activeWorkspaceId: user.activeWorkspaceId,
      },
      workspace: workspace
        ? {
            id: workspace._id.toString(),
            name: workspace.name,
            slug: workspace.slug,
            companyName: workspace.companyName,
          }
        : null,
      accessToken,
    },
  });
}

export async function logout(req: Request, res: Response): Promise<void> {
  const refreshToken = req.cookies?.refreshToken || req.body?.refreshToken;

  if (refreshToken) {
    await revokeRefreshToken(refreshToken);
  }

  clearAuthCookies(res);

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const tokenString = req.cookies?.refreshToken || req.body?.refreshToken;

  if (!tokenString) {
    res.status(401).json({
      success: false,
      message: 'Refresh token not found',
    });
    return;
  }

  try {
    const ipAddress = req.ip || req.socket.remoteAddress || '';
    const userAgent = req.headers['user-agent'] || '';

    const { accessToken, newRefreshToken } = await rotateRefreshToken(
      tokenString,
      ipAddress,
      userAgent
    );

    setAuthCookies(res, accessToken, newRefreshToken);

    res.status(200).json({
      success: true,
      message: 'Token refreshed successfully',
      data: { accessToken },
    });
  } catch (error) {
    clearAuthCookies(res);
    res.status(401).json({
      success: false,
      message: (error as Error).message || 'Invalid refresh token',
    });
  }
}

export async function getMe(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required' });
    return;
  }

  const user = await User.findById(req.user.userId);
  if (!user) {
    res.status(404).json({ success: false, message: 'User not found' });
    return;
  }

  let workspace = null;
  let memberships: any[] = [];

  if (user.role === 'recruiter') {
    if (user.activeWorkspaceId) {
      workspace = await Workspace.findById(user.activeWorkspaceId);
    }

    const memberDocs = await Membership.find({
      userId: user._id,
      status: 'active',
    }).populate('workspaceId', 'name slug companyName logoUrl plan');

    memberships = memberDocs.map((m) => ({
      membershipId: m._id,
      role: m.role,
      workspace: m.workspaceId,
    }));
  }

  res.status(200).json({
    success: true,
    data: {
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl,
        phone: user.phone,
        bio: user.bio,
        isEmailVerified: user.isEmailVerified,
        activeWorkspaceId: user.activeWorkspaceId,
      },
      workspace,
      memberships,
    },
  });
}

export async function updateProfile(req: Request, res: Response): Promise<void> {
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

  const user = await User.findByIdAndUpdate(
    req.user.userId,
    { $set: parsed.data },
    { new: true }
  );

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: { user },
  });
}

export async function changePassword(req: Request, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Authentication required' });
    return;
  }

  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const { currentPassword, newPassword } = parsed.data;

  const user = await User.findById(req.user.userId).select('+passwordHash');
  if (!user) {
    res.status(404).json({ success: false, message: 'User not found' });
    return;
  }

  const isValid = await user.comparePassword(currentPassword);
  if (!isValid) {
    res.status(400).json({
      success: false,
      message: 'Current password does not match',
    });
    return;
  }

  const salt = await bcrypt.genSalt(12);
  user.passwordHash = await bcrypt.hash(newPassword, salt);
  await user.save();

  // Security: Revoke all existing sessions/refresh tokens
  await revokeAllUserTokens(user._id);
  clearAuthCookies(res);

  res.status(200).json({
    success: true,
    message: 'Password changed successfully. Please log in again.',
  });
}

export async function forgotPassword(req: Request, res: Response): Promise<void> {
  const parsed = forgotPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: 'Invalid email address',
    });
    return;
  }

  const user = await User.findOne({ email: parsed.data.email });
  if (!user) {
    // For security: return 200 without exposing whether the email exists
    res.status(200).json({
      success: true,
      message: 'If that email address is registered, a password reset link has been dispatched.',
    });
    return;
  }

  const rawResetToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawResetToken).digest('hex');

  user.passwordResetToken = hashedToken;
  user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
  await user.save();

  // In development, log the reset URL for convenience
  console.log(`🔑 Password Reset Token for ${user.email}: ${rawResetToken}`);

  res.status(200).json({
    success: true,
    message: 'If that email address is registered, a password reset link has been dispatched.',
    ...(process.env.NODE_ENV !== 'production' ? { devResetToken: rawResetToken } : {}),
  });
}

export async function resetPassword(req: Request, res: Response): Promise<void> {
  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const { token, newPassword } = parsed.data;
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: new Date() },
  });

  if (!user) {
    res.status(400).json({
      success: false,
      message: 'Invalid or expired password reset token.',
    });
    return;
  }

  const salt = await bcrypt.genSalt(12);
  user.passwordHash = await bcrypt.hash(newPassword, salt);
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  // Revoke all existing sessions
  await revokeAllUserTokens(user._id);
  clearAuthCookies(res);

  res.status(200).json({
    success: true,
    message: 'Password reset successful. You can now log in with your new password.',
  });
}
