import { Router } from 'express';
import { adminController } from './admin.controller.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requireAdmin } from '../../middleware/authorize.js';
import {
  validateBody,
  validateParams,
  validateQuery,
} from '../../middleware/validate.js';
import {
  userIdParamsSchema,
  reportIdParamsSchema,
  listAdminUsersQuerySchema,
  suspendReasonSchema,
  updateUserRoleSchema,
  updateCommunityRoleSchema,
  listAdminReportsQuerySchema,
  updateReportSchema,
  createAnnouncementSchema,
  listAuditQuerySchema,
} from './admin.validation.js';
import {
  contactIdParamsSchema,
  listContactQuerySchema,
  updateContactSchema,
} from '../contact/contact.validation.js';

const router = Router();

// Every admin route requires DB-verified admin authentication
router.use(authenticate, requireAdmin);

router.get('/stats', (req, res, next) =>
  adminController.getStats(req, res, next)
);

router.get(
  '/users',
  validateQuery(listAdminUsersQuerySchema),
  (req, res, next) => adminController.listUsers(req, res, next)
);

router.patch(
  '/users/:id/suspend',
  validateParams(userIdParamsSchema),
  validateBody(suspendReasonSchema),
  (req, res, next) => adminController.suspendUser(req, res, next)
);

router.patch(
  '/users/:id/unsuspend',
  validateParams(userIdParamsSchema),
  validateBody(suspendReasonSchema),
  (req, res, next) => adminController.unsuspendUser(req, res, next)
);

router.patch(
  '/users/:id/role',
  validateParams(userIdParamsSchema),
  validateBody(updateUserRoleSchema),
  (req, res, next) => adminController.updateUserRole(req, res, next)
);

router.patch(
  '/users/:id/community-role',
  validateParams(userIdParamsSchema),
  validateBody(updateCommunityRoleSchema),
  (req, res, next) => adminController.updateCommunityRole(req, res, next)
);

router.get(
  '/reports',
  validateQuery(listAdminReportsQuerySchema),
  (req, res, next) => adminController.listReports(req, res, next)
);

router.patch(
  '/reports/:id',
  validateParams(reportIdParamsSchema),
  validateBody(updateReportSchema),
  (req, res, next) => adminController.updateReport(req, res, next)
);

router.post(
  '/announcements',
  validateBody(createAnnouncementSchema),
  (req, res, next) => adminController.createAnnouncement(req, res, next)
);

router.get('/announcements', (req, res, next) =>
  adminController.listAnnouncements(req, res, next)
);

router.get(
  '/audit',
  validateQuery(listAuditQuerySchema),
  (req, res, next) => adminController.listAuditLogs(req, res, next)
);

router.get(
  '/contact',
  validateQuery(listContactQuerySchema),
  (req, res, next) => adminController.listContactMessages(req, res, next)
);

router.patch(
  '/contact/:id',
  validateParams(contactIdParamsSchema),
  validateBody(updateContactSchema),
  (req, res, next) => adminController.updateContactMessage(req, res, next)
);

export const adminRoutes = router;
