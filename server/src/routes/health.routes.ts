import { Router, Request, Response } from 'express';
import { isDbConnected } from '../config/db.js';

export const healthRouter = Router();

healthRouter.get('/health', (_req: Request, res: Response) => {
  const dbStatus = isDbConnected() ? 'connected' : 'disconnected';
  const uptime = process.uptime();

  res.status(200).json({
    success: true,
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(uptime),
    database: dbStatus,
    version: '1.0.0',
    service: 'Hire Flow AI Backend',
  });
});

healthRouter.get('/ping', (_req: Request, res: Response) => {
  res.status(200).send('pong');
});
