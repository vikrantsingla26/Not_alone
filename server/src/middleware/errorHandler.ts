import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { MulterError } from 'multer';
import { sendError } from '../utils/response.js';
import { env } from '../config/env.js';

export class AppError extends Error {
  public statusCode: number;
  public code: string;
  public details?: unknown;

  constructor(message: string, statusCode = 400, code = 'BAD_REQUEST', details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): Response => {
  // Zod Validation Error
  if (err instanceof ZodError) {
    const details = err.issues.map((e) => ({
      field: e.path.join('.'),
      message: e.message,
    }));
    return sendError(res, 'VALIDATION_ERROR', 'Input validation failed', 400, details);
  }

  // Custom App Error
  if (err instanceof AppError) {
    return sendError(res, err.code, err.message, err.statusCode, err.details);
  }

  // Multer File Upload Errors
  if (err instanceof MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return sendError(res, 'FILE_TOO_LARGE', 'Uploaded file exceeds the 2 MB limit', 413);
    }
    return sendError(res, 'INVALID_UPLOAD', err.message, 400);
  }

  // Mongoose duplicate key error (code 11000)
  if (err && typeof err === 'object' && 'code' in err && (err as { code: number }).code === 11000) {
    return sendError(res, 'DUPLICATE_ENTRY', 'A record with that key already exists', 409);
  }

  // JWT Errors
  if (err && typeof err === 'object' && 'name' in err) {
    const errorName = (err as { name: string }).name;
    if (errorName === 'JsonWebTokenError') {
      return sendError(res, 'UNAUTHORIZED', 'Invalid authentication token', 401);
    }
    if (errorName === 'TokenExpiredError') {
      return sendError(res, 'TOKEN_EXPIRED', 'Authentication token has expired', 401);
    }
  }

  // Unexpected/Internal Server Error
  const errorMessage = err instanceof Error ? err.message : 'Internal server error';
  const stack = err instanceof Error ? err.stack : undefined;

  if (env.NODE_ENV !== 'test') {
    console.error('Unhandled server error:', err);
  }

  return sendError(
    res,
    'INTERNAL_SERVER_ERROR',
    'An unexpected error occurred',
    500,
    env.NODE_ENV === 'development' ? { message: errorMessage, stack } : undefined
  );
};
