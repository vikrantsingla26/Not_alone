import { Router } from 'express';
import multer from 'multer';
import { userController } from './user.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { validateBody, validateParams } from '../../middleware/validate.js';
import {
  updateProfileSchema,
  onboardingSchema,
  updatePrivacySchema,
  getUserParamsSchema,
} from './user.validation.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 2 * 1024 * 1024, // 2 MB limit
  },
  fileFilter: (_req, file, cb) => {
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG, PNG, and WebP images are allowed'));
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
router.post('/me/avatar', authenticate, upload.single('avatar'), (req, res, next) =>
  userController.uploadAvatar(req, res, next)
);
router.patch('/privacy', authenticate, validateBody(updatePrivacySchema), (req, res, next) =>
  userController.updatePrivacy(req, res, next)
);
router.delete('/me', authenticate, (req, res, next) => userController.deleteMe(req, res, next));

// Public user profile endpoint
router.get('/:id', validateParams(getUserParamsSchema), (req, res, next) =>
  userController.getUserById(req, res, next)
);

export const userRoutes = router;
