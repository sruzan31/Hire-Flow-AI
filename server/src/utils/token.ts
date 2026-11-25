import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { Response } from 'express';
import { env } from '../config/env.js';
import { IUser, UserRole } from '../models/User.model.js';
import { RefreshToken, IRefreshToken } from '../models/RefreshToken.model.js';
import mongoose from 'mongoose';

export interface TokenPayload {
  userId: string;
  email: string;
  role: UserRole;
  workspaceId?: string;
}

const ACCESS_TOKEN_SECRET = env.JWT_SECRET;
const ACCESS_TOKEN_EXPIRY = '15m'; // Short-lived for security
const REFRESH_TOKEN_DAYS = 7;

export function generateAccessToken(payload: TokenPayload): string {
  return jwt.sign(payload, ACCESS_TOKEN_SECRET, {
    expiresIn: ACCESS_TOKEN_EXPIRY,
  });
}

export function verifyAccessToken(token: string): TokenPayload {
  return jwt.verify(token, ACCESS_TOKEN_SECRET) as TokenPayload;
}

export async function createRefreshToken(
  userId: string | mongoose.Types.ObjectId,
  workspaceId?: string | mongoose.Types.ObjectId,
  ipAddress = '',
  userAgent = ''
): Promise<string> {
  const tokenString = crypto.randomBytes(40).toString('hex');
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_DAYS);

  await RefreshToken.create({
    token: tokenString,
    userId,
    workspaceId: workspaceId || undefined,
    expiresAt,
    isRevoked: false,
    ipAddress,
    userAgent,
  });

  return tokenString;
}

export async function rotateRefreshToken(
  tokenString: string,
  ipAddress = '',
  userAgent = ''
): Promise<{ accessToken: string; newRefreshToken: string; payload: TokenPayload }> {
  const existingToken = await RefreshToken.findOne({ token: tokenString });

  if (!existingToken) {
    throw new Error('Invalid refresh token');
  }

  // Token Reuse Detection: If an already-revoked token is used, assume malicious activity
  if (existingToken.isRevoked) {
    console.warn(`🚨 Security Alert: Revoked refresh token reuse detected for user ${existingToken.userId}`);
    // Revoke all tokens for this user
    await RefreshToken.updateMany(
      { userId: existingToken.userId },
      { $set: { isRevoked: true } }
    );
    throw new Error('Refresh token revoked: potential reuse compromise detected');
  }

  // Check expiry
  if (new Date() > existingToken.expiresAt) {
    existingToken.isRevoked = true;
    await existingToken.save();
    throw new Error('Refresh token expired');
  }

  // Generate new rotated token
  const newRefreshTokenString = crypto.randomBytes(40).toString('hex');
  const newExpiresAt = new Date();
  newExpiresAt.setDate(newExpiresAt.getDate() + REFRESH_TOKEN_DAYS);

  // Revoke old token and link to replacement
  existingToken.isRevoked = true;
  existingToken.replacedByToken = newRefreshTokenString;
  await existingToken.save();

  // Create new active token
  await RefreshToken.create({
    token: newRefreshTokenString,
    userId: existingToken.userId,
    workspaceId: existingToken.workspaceId,
    expiresAt: newExpiresAt,
    isRevoked: false,
    ipAddress,
    userAgent,
  });

  // Fetch user for fresh role payload
  const { User } = await import('../models/User.model.js');
  const user = await User.findById(existingToken.userId);
  if (!user) {
    throw new Error('User no longer exists');
  }

  const payload: TokenPayload = {
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
    workspaceId: existingToken.workspaceId?.toString() || user.activeWorkspaceId?.toString(),
  };

  const accessToken = generateAccessToken(payload);

  return {
    accessToken,
    newRefreshToken: newRefreshTokenString,
    payload,
  };
}

export async function revokeRefreshToken(tokenString: string): Promise<void> {
  await RefreshToken.updateOne(
    { token: tokenString },
    { $set: { isRevoked: true } }
  );
}

export async function revokeAllUserTokens(
  userId: string | mongoose.Types.ObjectId
): Promise<void> {
  await RefreshToken.updateMany(
    { userId },
    { $set: { isRevoked: true } }
  );
}

export function setAuthCookies(
  res: Response,
  accessToken: string,
  refreshToken: string
): void {
  const isProduction = env.NODE_ENV === 'production';
  const cookieDomain = env.COOKIE_DOMAIN || undefined;

  // Access token cookie (15 minutes)
  res.cookie('accessToken', accessToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax', // 'none' required for cross-domain SPA (Vercel <-> Render)
    domain: cookieDomain,
    maxAge: 15 * 60 * 1000,
  });

  // Refresh token cookie (7 days)
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    domain: cookieDomain,
    path: '/api/auth', // Scoped path for refresh tokens
    maxAge: REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookies(res: Response): void {
  const isProduction = env.NODE_ENV === 'production';
  const cookieDomain = env.COOKIE_DOMAIN || undefined;

  res.clearCookie('accessToken', {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    domain: cookieDomain,
  });

  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    domain: cookieDomain,
    path: '/api/auth',
  });
}
