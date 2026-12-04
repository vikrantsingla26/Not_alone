import { z } from 'zod';
import { ZONES } from '../../constants/zones.js';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const updateLocationSchema = z.object({
  zone: z.enum(ZONES),
});

export const createConnectionSchema = z.object({
  to: z.string().regex(objectIdRegex, 'Invalid recipient user ID'),
});

export const connectionIdParamsSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid connection ID'),
});

export const updateConnectionSchema = z.object({
  action: z.enum(['accept', 'decline', 'block']),
});

export const messagesParamsSchema = z.object({
  userId: z.string().regex(objectIdRegex, 'Invalid user ID'),
});

export const messagesQuerySchema = z.object({
  before: z
    .string()
    .refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid before cursor timestamp')
    .optional(),
});

export const createReportSchema = z.object({
  reportedUserId: z.string().regex(objectIdRegex, 'Invalid reported user ID'),
  reason: z.string().trim().min(3, 'Reason must be at least 3 characters').max(500),
  messageId: z.string().regex(objectIdRegex, 'Invalid message ID').optional(),
});
