import { Router } from 'express';
import { socialController } from './social.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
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

// All social routes require authentication
router.use(authenticate);

// Zone location & nearby discovery
router.patch(
  '/users/me/location',
  validateBody(updateLocationSchema),
  (req, res, next) => socialController.updateMyLocation(req, res, next)
);

router.get('/users/nearby', (req, res, next) =>
  socialController.getNearby(req, res, next)
);

// Connections
router.post(
  '/connections',
  validateBody(createConnectionSchema),
  (req, res, next) => socialController.createConnection(req, res, next)
);

router.patch(
  '/connections/:id',
  validateParams(connectionIdParamsSchema),
  validateBody(updateConnectionSchema),
  (req, res, next) => socialController.respondToConnection(req, res, next)
);

router.get('/connections', (req, res, next) =>
  socialController.listConnections(req, res, next)
);

// Message history
router.get(
  '/messages/:userId',
  validateParams(messagesParamsSchema),
  validateQuery(messagesQuerySchema),
  (req, res, next) => socialController.getMessages(req, res, next)
);

// Safety reporting
router.post(
  '/reports',
  validateBody(createReportSchema),
  (req, res, next) => socialController.createReport(req, res, next)
);

export const socialRoutes = router;
