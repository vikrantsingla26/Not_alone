import { Router } from 'express';
import { socialController } from './social.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import {
  socialWriteLimiter,
  reportLimiter,
} from '../../middleware/rateLimiter.js';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../../middleware/validate.js';
import {
  updateLocationSchema,
  createConnectionSchema,
  connectionIdParamsSchema,
  updateConnectionSchema,
  messagesParamsSchema,
  messagesQuerySchema,
  createReportSchema,
} from './social.validation.js';

const router = Router();

// Zone location & nearby discovery
router.patch(
  '/users/me/location',
  authenticate,
  validateBody(updateLocationSchema),
  (req, res, next) => socialController.updateMyLocation(req, res, next)
);

router.get('/users/nearby', authenticate, (req, res, next) =>
  socialController.getNearby(req, res, next)
);

// Connections
router.post(
  '/connections',
  authenticate,
  socialWriteLimiter,
  validateBody(createConnectionSchema),
  (req, res, next) => socialController.createConnection(req, res, next)
);

router.patch(
  '/connections/:id',
  authenticate,
  socialWriteLimiter,
  validateParams(connectionIdParamsSchema),
  validateBody(updateConnectionSchema),
  (req, res, next) => socialController.respondToConnection(req, res, next)
);

router.get('/connections', authenticate, (req, res, next) =>
  socialController.listConnections(req, res, next)
);

// Message unread counts & history (keep unread-count before :userId)
router.get('/messages/unread-count', authenticate, (req, res, next) =>
  socialController.getUnreadCounts(req, res, next)
);

router.patch(
  '/messages/:userId/read',
  authenticate,
  validateParams(messagesParamsSchema),
  (req, res, next) => socialController.markConversationRead(req, res, next)
);

router.get(
  '/messages/:userId',
  authenticate,
  validateParams(messagesParamsSchema),
  validateQuery(messagesQuerySchema),
  (req, res, next) => socialController.getMessages(req, res, next)
);

// Safety reporting
router.post(
  '/reports',
  authenticate,
  reportLimiter,
  validateBody(createReportSchema),
  (req, res, next) => socialController.createReport(req, res, next)
);

export const socialRoutes = router;
