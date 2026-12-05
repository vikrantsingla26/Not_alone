import { z } from 'zod';
import { VERIFIED_TIET_VENUES, EVENT_CATEGORIES } from '../../constants/venues.js';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const eventIdParamsSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid event ID'),
});

export const listEventsQuerySchema = z.object({
  category: z.string().trim().optional(),
  search: z.string().trim().max(100).optional(),
  status: z.enum(['upcoming', 'cancelled', 'completed', 'all']).optional(),
  mine: z.enum(['true', 'false']).optional(),
});

export const createEventSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120),
  description: z
    .string()
    .trim()
    .min(10, 'Description must be at least 10 characters')
    .max(1000),
  category: z.enum(EVENT_CATEGORIES),
  venue: z.enum(VERIFIED_TIET_VENUES),
  startsAt: z
    .string()
    .refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid start date/time'),
  capacity: z.coerce.number().int().min(6, 'Minimum capacity is 6').max(10, 'Maximum capacity is 10'),
  image: z.string().url().optional().or(z.literal('')),
});

export const updateEventSchema = z.object({
  title: z.string().trim().min(3).max(120).optional(),
  description: z.string().trim().min(10).max(1000).optional(),
  category: z.enum(EVENT_CATEGORIES).optional(),
  venue: z.enum(VERIFIED_TIET_VENUES).optional(),
  startsAt: z
    .string()
    .refine((val) => !Number.isNaN(Date.parse(val)), 'Invalid start date/time')
    .optional(),
  capacity: z.coerce.number().int().min(6).max(10).optional(),
  status: z.enum(['upcoming', 'cancelled', 'completed']).optional(),
  image: z.string().url().optional().or(z.literal('')),
});
