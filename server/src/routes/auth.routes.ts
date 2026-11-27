import { Router } from 'express';
import {
  register,
  login,
  demoLogin,
  getDemoStatus,
  logout,
  refresh,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
} from '../controllers/auth.controller.js';
import {
  requireAuth,
  authRateLimiter,
  passwordResetRateLimiter,
} from '../middleware/auth.middleware.js';

export const authRouter = Router();

// Public auth endpoints
authRouter.post('/register', authRateLimiter, register);
authRouter.post('/login', authRateLimiter, login);
authRouter.get('/demo-status', getDemoStatus);
authRouter.post('/demo-login', authRateLimiter, demoLogin);
authRouter.post('/logout', logout);
authRouter.post('/refresh', refresh);
authRouter.post('/forgot-password', passwordResetRateLimiter, forgotPassword);
authRouter.post('/reset-password', passwordResetRateLimiter, resetPassword);

// Authenticated user profile endpoints
authRouter.get('/me', requireAuth, getMe);
authRouter.patch('/profile', requireAuth, updateProfile);
authRouter.post('/change-password', requireAuth, changePassword);
