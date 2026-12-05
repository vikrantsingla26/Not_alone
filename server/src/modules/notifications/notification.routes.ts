import { Router } from 'express';
import { notificationController } from './notification.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { validateParams, validateQuery } from '../../middleware/validate.js';
import {
  notificationIdParamsSchema,
  listNotificationsQuerySchema,
} from './notification.validation.js';

const router = Router();

router.use(authenticate);

router.get(
  '/',
  validateQuery(listNotificationsQuerySchema),
  (req, res, next) => notificationController.list(req, res, next)
);

router.post('/read-all', (req, res, next) =>
  notificationController.markAllRead(req, res, next)
);

router.patch(
  '/:id/read',
  validateParams(notificationIdParamsSchema),
  (req, res, next) => notificationController.markRead(req, res, next)
);

export const notificationRoutes = router;
