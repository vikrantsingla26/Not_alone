import { Router } from 'express';
import { communityController } from './community.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import {
  requireAdmin,
  requireCommunityCreator,
} from '../../middleware/authorize.js';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../../middleware/validate.js';
import {
  communityIdParamsSchema,
  listCommunitiesQuerySchema,
  createCommunitySchema,
} from './community.validation.js';

const router = Router();

router.get(
  '/',
  validateQuery(listCommunitiesQuerySchema),
  (req, res, next) => communityController.listCommunities(req, res, next)
);

router.get(
  '/:id',
  validateParams(communityIdParamsSchema),
  (req, res, next) => communityController.getCommunity(req, res, next)
);

router.post(
  '/',
  authenticate,
  requireCommunityCreator,
  validateBody(createCommunitySchema),
  (req, res, next) => communityController.createCommunity(req, res, next)
);

router.delete(
  '/:id',
  authenticate,
  requireAdmin,
  validateParams(communityIdParamsSchema),
  (req, res, next) => communityController.deleteCommunity(req, res, next)
);

router.post(
  '/:id/join',
  authenticate,
  validateParams(communityIdParamsSchema),
  (req, res, next) => communityController.joinCommunity(req, res, next)
);

router.delete(
  '/:id/join',
  authenticate,
  validateParams(communityIdParamsSchema),
  (req, res, next) => communityController.leaveCommunity(req, res, next)
);

export const communityRoutes = router;
