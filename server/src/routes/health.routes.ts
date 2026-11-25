import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { isDbConnected } from '../config/db.js';
import { env } from '../config/env.js';

export const healthRouter = Router();

healthRouter.get('/health', (_req: Request, res: Response) => {
  const dbConnected = isDbConnected();
  const dbReadyState = mongoose.connection.readyState;
  const uptime = process.uptime();
  const memoryUsage = process.memoryUsage();

  const isHealthy = dbConnected && dbReadyState === 1;

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    status: isHealthy ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(uptime),
    environment: env.NODE_ENV,
    storageProvider: env.STORAGE_PROVIDER,
    aiConfigured: Boolean(env.GEMINI_API_KEY),
    emailConfigured: Boolean(env.RESEND_API_KEY),
    database: {
      status: dbConnected ? 'connected' : 'disconnected',
      readyState: dbReadyState, // 1 = connected
      name: mongoose.connection.name || 'unknown',
    },
    system: {
      heapUsedMb: Math.round((memoryUsage.heapUsed / 1024 / 1024) * 100) / 100,
      rssMb: Math.round((memoryUsage.rss / 1024 / 1024) * 100) / 100,
    },
    version: '1.0.0',
    service: 'Hire Flow AI Backend',
  });
});

healthRouter.get('/ping', (_req: Request, res: Response) => {
  res.status(200).send('pong');
});
