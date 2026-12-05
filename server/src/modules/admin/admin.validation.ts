import { z } from 'zod';
import { ZONES } from '../../constants/zones.js';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const userIdParamsSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid user ID'),
});

export const reportIdParamsSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid report ID'),
});

export const listAdminUsersQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  zone: z.enum(ZONES).optional().or(z.literal('')),
  status: z.enum(['active', 'suspended', 'deleted', 'all']).optional(),
  page: z.coerce.number().int().min(1).default(1),
});

export const suspendReasonSchema = z.object({
  reason: z.string().trim().min(3, 'Reason must be at least 3 characters').max(500),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(['student', 'ambassador']),
});

export const updateCommunityRoleSchema = z.object({
  canCreateCommunity: z.boolean(),
});

export const listAdminReportsQuerySchema = z.object({
  status: z.enum(['open', 'reviewing', 'resolved', 'dismissed', 'all']).optional(),
  page: z.coerce.number().int().min(1).default(1),
});

export const updateReportSchema = z.object({
  status: z.enum(['open', 'reviewing', 'resolved', 'dismissed']),
  resolutionNote: z.string().trim().max(1000).optional().default(''),
  action: z.enum(['suspend_reported_user']).optional(),
});

export const createAnnouncementSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(140),
  body: z.string().trim().min(5, 'Announcement body must be at least 5 characters').max(1000),
  target: z.enum(['all', ...ZONES]),
});

export const listAuditQuerySchema = z.object({
  actor: z.string().trim().max(100).optional(),
  action: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
});
