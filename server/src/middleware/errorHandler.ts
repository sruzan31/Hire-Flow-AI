import { Request, Response, NextFunction } from 'express';

export interface AppError extends Error {
  statusCode?: number;
  errors?: unknown;
}

export function notFoundHandler(req: Request, res: Response, _next: NextFunction): void {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function globalErrorHandler(
  err: AppError,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  // If error is from Multer fileFilter or file size limit, return 400 Bad Request
  let statusCode = err.statusCode || 500;
  if (
    err.name === 'MulterError' ||
    err.message?.includes('Only PDF and DOCX files are permitted') ||
    err.message?.includes('Invalid document type')
  ) {
    statusCode = 400;
  }

  const message = err.message || 'Internal Server Error';

  if (statusCode === 500) {
    console.error(`[Error ${statusCode}]`, err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(err.errors ? { errors: err.errors } : {}),
    ...(process.env.NODE_ENV === 'development' ? { stack: err.stack } : {}),
  });
}
