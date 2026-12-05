import { Router } from 'express';
import { eventController } from './event.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requireRole } from '../../middleware/authorize.js';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../../middleware/validate.js';
import {
  eventIdParamsSchema,
  listEventsQuerySchema,
  createEventSchema,
  updateEventSchema,
} from './event.validation.js';

const router = Router();

// Public event discovery
router.get('/', validateQuery(listEventsQuerySchema), (req, res, next) =>
  eventController.listEvents(req, res, next)
);

router.get('/:id', validateParams(eventIdParamsSchema), (req, res, next) =>
  eventController.getEvent(req, res, next)
);

// Event creation & management (ambassador or admin)
router.post(
  '/',
  authenticate,
  requireRole('admin', 'ambassador'),
  validateBody(createEventSchema),
  (req, res, next) => eventController.createEvent(req, res, next)
);

router.patch(
  '/:id',
  authenticate,
  requireRole('admin', 'ambassador'),
  validateParams(eventIdParamsSchema),
  validateBody(updateEventSchema),
  (req, res, next) => eventController.updateEvent(req, res, next)
);

router.delete(
  '/:id',
  authenticate,
  requireRole('admin', 'ambassador'),
  validateParams(eventIdParamsSchema),
  (req, res, next) => eventController.deleteEvent(req, res, next)
);

// Student RSVP endpoints
router.post(
  '/:id/rsvp',
  authenticate,
  validateParams(eventIdParamsSchema),
  (req, res, next) => eventController.joinEvent(req, res, next)
);

router.delete(
  '/:id/rsvp',
  authenticate,
  validateParams(eventIdParamsSchema),
  (req, res, next) => eventController.leaveEvent(req, res, next)
);

// Attendee list (admin or organizer only)
router.get(
  '/:id/attendees',
  authenticate,
  validateParams(eventIdParamsSchema),
  (req, res, next) => eventController.getAttendees(req, res, next)
);

export const eventRoutes = router;
