import { Request, Response, NextFunction } from 'express';
import { MulterError } from 'multer';
import { DomainError } from '../domain/tripStateMachine.js';

export const errorHandler = (err: any, _req: Request, res: Response, _next: NextFunction): void => {
  if (err instanceof MulterError) {
    const statusCode = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    res.status(statusCode).json({
      success: false,
      statusCode,
      error: 'Upload Error',
      message: err.code === 'LIMIT_FILE_SIZE' ? 'Uploaded file exceeds maximum 5MB size limit.' : err.message,
    });
    return;
  }

  if (err instanceof DomainError) {
    res.status(err.statusCode).json({
      success: false,
      statusCode: err.statusCode,
      error: err.code,
      message: err.message,
    });
    return;
  }

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  if (statusCode >= 500) {
    console.error('[SafeTrip Error Handler]:', err);
  }

  res.status(statusCode).json({
    success: false,
    statusCode,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};
