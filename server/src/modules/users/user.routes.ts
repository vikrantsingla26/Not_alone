import path from 'path';
import { Router } from 'express';
import multer from 'multer';
import { userController } from './user.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { AppError } from '../../middleware/errorHandler.js';
import { uploadLimiter } from '../../middleware/rateLimiter.js';
import { validateBody, validateParams } from '../../middleware/validate.js';
import {
  updateProfileSchema,
  onboardingSchema,
  updatePrivacySchema,
  updateNotificationPrefsSchema,
  getUserParamsSchema,
} from './user.validation.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 2 * 1024 * 1024, // 2 MB limit
  },
  fileFilter: (_req, file, cb) => {
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
    const allowedExts = ['.jpg', '.jpeg', '.png', '.webp'];
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (allowedMimes.includes(file.mimetype) && allowedExts.includes(ext)) {
      cb(null, true);
    } else {
      cb(new AppError('Only JPEG, PNG, and WebP images are allowed', 400, 'INVALID_IMAGE_FORMAT'));
    }
  },
});

const router = Router();

// Current user endpoints (require authentication)
router.get('/me', authenticate, (req, res, next) => userController.getMe(req, res, next));
router.patch('/me', authenticate, validateBody(updateProfileSchema), (req, res, next) =>
  userController.updateMe(req, res, next)
);
router.post('/me/onboarding', authenticate, validateBody(onboardingSchema), (req, res, next) =>
  userController.completeOnboarding(req, res, next)
);
router.post('/me/avatar', authenticate, uploadLimiter, upload.single('avatar'), (req, res, next) =>
  userController.uploadAvatar(req, res, next)
);
router.patch('/privacy', authenticate, validateBody(updatePrivacySchema), (req, res, next) =>
  userController.updatePrivacy(req, res, next)
);
router.patch(
  '/me/notifications',
  authenticate,
  validateBody(updateNotificationPrefsSchema),
  (req, res, next) => userController.updateNotificationPrefs(req, res, next)
);
router.delete('/me', authenticate, (req, res, next) => userController.deleteMe(req, res, next));

// Authenticated student profile lookup (prevents unauthenticated scraping & enforces blocks)
router.get('/:id', authenticate, validateParams(getUserParamsSchema), (req, res, next) =>
  userController.getUserById(req, res, next)
);

export const userRoutes = router;
