import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const notificationIdParamsSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid notification ID'),
});

export const listNotificationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(25),
});
