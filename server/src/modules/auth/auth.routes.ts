import { Router } from 'express';
import { authController } from './auth.controller.js';
import { authLimiter } from '../../middleware/rateLimiter.js';
import { authenticate } from '../../middleware/authenticate.js';

const router = Router();

// Apply auth rate limiter (10 req/min/IP)
router.use(authLimiter);

router.get('/google', (req, res) => authController.initiateGoogleAuth(req, res));
router.get('/google/callback', (req, res, next) => authController.handleGoogleCallback(req, res, next));
router.post('/refresh', (req, res, next) => authController.refresh(req, res, next));
router.post('/logout', (req, res, next) => authController.logout(req, res, next));
router.post('/logout-all', authenticate, (req, res, next) => authController.logoutAll(req, res, next));

export const authRoutes = router;
