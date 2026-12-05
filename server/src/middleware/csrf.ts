import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/response.js';

export const csrfProtection = (req: Request, res: Response, next: NextFunction): void => {
  const method = req.method.toUpperCase();

  // Safe HTTP methods do not change state
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    return next();
  }

  // Strictly require our custom non-simple header on all state-changing requests
  const headerValue = req.headers['x-requested-with'];
  const normalized = typeof headerValue === 'string' ? headerValue.trim().toLowerCase() : '';

  if (normalized !== 'xmlhttprequest' && normalized !== 'notalone') {
    sendError(
      res,
      'CSRF_VALIDATION_FAILED',
      'Missing or invalid X-Requested-With header',
      403
    );
    return;
  }

  next();
};
