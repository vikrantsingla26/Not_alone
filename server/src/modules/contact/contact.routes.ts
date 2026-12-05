import { Router } from 'express';
import { contactController } from './contact.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { contactLimiter } from '../../middleware/rateLimiter.js';
import { validateBody } from '../../middleware/validate.js';
import { createContactSchema } from './contact.validation.js';

const router = Router();

// Every visitor or student can submit bugs, feedback, or questions to the admin
router.post(
  '/',
  contactLimiter,
  validateBody(createContactSchema),
  (req, res, next) => contactController.submit(req, res, next)
);

// Signed-in users can view their own submitted tickets and admin replies
router.get('/mine', authenticate, (req, res, next) =>
  contactController.listMine(req, res, next)
);

export const contactRoutes = router;
