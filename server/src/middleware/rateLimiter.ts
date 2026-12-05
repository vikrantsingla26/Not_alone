import rateLimit from 'express-rate-limit';
import { Request, Response } from 'express';
import { sendError } from '../utils/response.js';
import { env } from '../config/env.js';

const standardLimiterHandler = (_req: Request, res: Response) => {
  return sendError(
    res,
    'RATE_LIMIT_EXCEEDED',
    'Too many requests. Please slow down and try again later.',
    429
  );
};

// Global rate limiter: 300 requests per 15 mins per IP
export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === 'test' ? 10000 : 300,
  standardHeaders: true,
  legacyHeaders: false,
  handler: standardLimiterHandler,
});

// Auth endpoints rate limiter: 10 requests per minute per IP
export const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: env.NODE_ENV === 'test' ? 1000 : 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: standardLimiterHandler,
});

// File upload limiter: 15 uploads per 15 mins per IP
export const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === 'test' ? 1000 : 15,
  standardHeaders: true,
  legacyHeaders: false,
  handler: standardLimiterHandler,
});

// Safety report submission limiter: 10 reports per 15 mins per IP
export const reportLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === 'test' ? 1000 : 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: standardLimiterHandler,
});

// Social connection mutation limiter: 60 actions per 5 mins per IP
export const socialWriteLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: env.NODE_ENV === 'test' ? 1000 : 60,
  standardHeaders: true,
  legacyHeaders: false,
  handler: standardLimiterHandler,
});

// Public contact / bug report limiter: 5 submissions per 15 mins per IP
export const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.NODE_ENV === 'test' ? 1000 : 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: standardLimiterHandler,
});
