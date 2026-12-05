import express, { Express, Request, Response } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { globalLimiter } from './middleware/rateLimiter.js';
import { csrfProtection } from './middleware/csrf.js';
import { errorHandler } from './middleware/errorHandler.js';
import { sendError } from './utils/response.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { userRoutes } from './modules/users/user.routes.js';
import { socialRoutes } from './modules/social/social.routes.js';
import { eventRoutes } from './modules/events/event.routes.js';
import { announcementRoutes } from './modules/announcements/announcement.routes.js';
import { communityRoutes } from './modules/communities/community.routes.js';
import { notificationRoutes } from './modules/notifications/notification.routes.js';
import { contactRoutes } from './modules/contact/contact.routes.js';
import { adminRoutes } from './modules/admin/admin.routes.js';

export const createApp = (): Express => {
  const app = express();

  // Trust proxy for secure cookies behind reverse proxy (e.g. Render, Railway, Vercel)
  app.set('trust proxy', 1);

  // Security Headers
  const isProd = env.NODE_ENV === 'production';
  const wsOrigin = env.FRONTEND_URL.replace(/^http/, 'ws');

  app.use(
    helmet({
      frameguard: { action: 'deny' },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      hsts: isProd
        ? { maxAge: 31536000, includeSubDomains: true, preload: true }
        : false,
      contentSecurityPolicy: isProd
        ? {
            directives: {
              defaultSrc: ["'self'"],
              scriptSrc: ["'self'"],
              styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
              fontSrc: ["'self'", 'https://fonts.gstatic.com'],
              imgSrc: ["'self'", 'data:', 'https:'],
              connectSrc: ["'self'", env.FRONTEND_URL, wsOrigin],
              objectSrc: ["'none'"],
              frameAncestors: ["'none'"],
              baseUri: ["'self'"],
              formAction: ["'self'", 'https://accounts.google.com'],
            },
          }
        : false,
      crossOriginEmbedderPolicy: false,
    })
  );

  // Strict CORS: allow only FRONTEND_URL with credentials
  app.use(
    cors({
      origin: env.FRONTEND_URL,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    })
  );

  // Cookie Parser with Secret
  app.use(cookieParser(env.COOKIE_SECRET));

  // Body Parsing
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // Global Rate Limiter
  app.use(globalLimiter);

  // CSRF Protection on state-changing requests
  app.use(csrfProtection);

  // Health Check Endpoint
  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Base API routes (/api/v1)
  // Mount socialRoutes before userRoutes so /users/nearby matches before /users/:id
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1', socialRoutes);
  app.use('/api/v1/users', userRoutes);
  app.use('/api/v1/events', eventRoutes);
  app.use('/api/v1/announcements', announcementRoutes);
  app.use('/api/v1/communities', communityRoutes);
  app.use('/api/v1/notifications', notificationRoutes);
  app.use('/api/v1/contact', contactRoutes);
  app.use('/api/v1/admin', adminRoutes);

  // 404 Handler for unhandled routes
  app.use((_req: Request, res: Response) => {
    sendError(res, 'NOT_FOUND', 'The requested resource was not found', 404);
  });

  // Centralized Error Handling Middleware
  app.use(errorHandler);

  return app;
};
