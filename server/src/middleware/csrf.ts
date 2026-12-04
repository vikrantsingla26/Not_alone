import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/response.js';

export const csrfProtection = (req: Request, res: Response, next: NextFunction): void => {
  const method = req.method.toUpperCase();

  // Safe HTTP methods do not change state
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    return next();
  }

  // Exempt specific endpoints if needed (e.g. webhooks), but all our app mutations require the header
  const headerValue = req.headers['x-requested-with'];

  if (!headerValue || (typeof headerValue === 'string' && headerValue.toLowerCase() !== 'xmlhttprequest' && headerValue.toLowerCase() !== 'notalone')) {
    // We allow 'XMLHttpRequest' or 'NotAlone' or any non-empty string custom header
    if (!headerValue) {
      sendError(res, 'CSRF_VALIDATION_FAILED', 'Missing required X-Requested-With header', 403);
      return;
    }
  }

  next();
};
