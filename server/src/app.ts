import express, { Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import path from 'path';
import { env } from './config/env.js';
import { healthRouter } from './routes/health.routes.js';
import { authRouter } from './routes/auth.routes.js';
import { workspaceRouter } from './routes/workspace.routes.js';
import { jobRouter } from './routes/job.routes.js';
import { publicRouter } from './routes/public.routes.js';
import { applicationRouter } from './routes/application.routes.js';
import { candidateProfileRouter } from './routes/candidateProfile.routes.js';
import { resumeRouter } from './routes/resume.routes.js';
import { evaluationRouter } from './routes/evaluation.routes.js';
import { candidateRouter } from './routes/candidate.routes.js';
import { pipelineRouter } from './routes/pipeline.routes.js';
import { interviewRouter } from './routes/interview.routes.js';
import { notificationRouter } from './routes/notification.routes.js';
import { analyticsRouter } from './routes/analytics.routes.js';
import { assistantRouter } from './routes/aiAssistant.routes.js';
import { mcpRouter } from './routes/mcp.routes.js';
import { notFoundHandler, globalErrorHandler } from './middleware/errorHandler.js';

export function createApp(): Express {
  const app = express();

  // Trust Render / reverse-proxy headers for rate limiting and secure cookies
  if (env.NODE_ENV === 'production') {
    app.set('trust proxy', 1);
  }

  const normalizeOrigin = (url: string) => url.trim().replace(/\/+$/, '');

  // Compute allowed CORS origins dynamically
  const configuredOrigins = env.CORS_ORIGINS
    ? env.CORS_ORIGINS.split(',').map(normalizeOrigin).filter(Boolean)
    : [];

  const devOrigins =
    env.NODE_ENV !== 'production'
      ? ['http://localhost:5173', 'http://127.0.0.1:5173']
      : [];

  const allowedOrigins = Array.from(
    new Set([
      ...(env.CLIENT_URL ? [normalizeOrigin(env.CLIENT_URL)] : []),
      ...devOrigins,
      ...configuredOrigins,
    ])
  );

  // Security Middleware
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests with no origin (e.g. mobile apps, curl, or same-server requests)
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          // In production, reject unknown origin; in development, allow for local dev
          if (env.NODE_ENV === 'production') {
            callback(new Error(`CORS blocked for origin: ${origin}`));
          } else {
            callback(null, true);
          }
        }
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'x-workspace-id'],
    })
  );

  // Parsing Middleware
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  app.use(cookieParser(env.COOKIE_SECRET));

  // Serve static files for uploaded resumes
  const uploadDir = path.resolve(process.cwd(), 'uploads');
  app.use('/uploads', express.static(uploadDir));

  // Logging
  if (env.NODE_ENV !== 'test') {
    app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
  }

  // Root service status endpoint (useful for Render root URL checks)
  app.get('/', (_req, res) => {
    res.status(200).json({
      success: true,
      service: 'Hire Flow AI Backend',
      environment: env.NODE_ENV,
      health: '/api/health',
    });
  });

  // API Routes
  app.use('/api', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/workspaces', workspaceRouter);
  app.use('/api/jobs', jobRouter);
  app.use('/api/public', publicRouter);
  app.use('/api/applications', applicationRouter);
  app.use('/api/candidate', candidateProfileRouter);
  app.use('/api/resumes', resumeRouter);
  app.use('/api/evaluations', evaluationRouter);
  app.use('/api/candidates', candidateRouter);
  app.use('/api/pipeline', pipelineRouter);
  app.use('/api/interviews', interviewRouter);
  app.use('/api/notifications', notificationRouter);
  app.use('/api/analytics', analyticsRouter);
  app.use('/api/assistant', assistantRouter);
  app.use('/api/mcp', mcpRouter);

  // 404 & Global Error Handlers
  app.use(notFoundHandler);
  app.use(globalErrorHandler);

  return app;
}
