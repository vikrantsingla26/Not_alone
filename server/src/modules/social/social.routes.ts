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
  validateBody(createConnectionSchema),
  (req, res, next) => socialController.createConnection(req, res, next)
);

router.patch(
  '/connections/:id',
  authenticate,
  validateParams(connectionIdParamsSchema),
  validateBody(updateConnectionSchema),
  (req, res, next) => socialController.respondToConnection(req, res, next)
);

router.get('/connections', authenticate, (req, res, next) =>
  socialController.listConnections(req, res, next)
);

// Message history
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
  validateBody(createReportSchema),
  (req, res, next) => socialController.createReport(req, res, next)
);

export const socialRoutes = router;
