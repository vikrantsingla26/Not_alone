import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const contactIdParamsSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid message ID'),
});

export const createContactSchema = z.object({
  senderName: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name cannot exceed 100 characters'),
  senderEmail: z
    .string()
    .trim()
    .email('Please provide a valid email address')
    .max(160),
  category: z
    .enum(['bug', 'feature', 'safety', 'account', 'other'])
    .default('bug'),
  subject: z
    .string()
    .trim()
    .min(3, 'Subject must be at least 3 characters')
    .max(140, 'Subject cannot exceed 140 characters'),
  message: z
    .string()
    .trim()
    .min(10, 'Message must be at least 10 characters')
    .max(2000, 'Message cannot exceed 2000 characters'),
  pageUrl: z
    .string()
    .trim()
    .max(200)
    .optional()
    .default('')
    .transform((val) => {
      if (!val) return '';
      if (val.startsWith('/') && !val.startsWith('//')) return val;
      return '';
    }),
});

export const listContactQuerySchema = z.object({
  status: z.enum(['open', 'reviewing', 'resolved', 'all']).optional(),
  category: z
    .enum(['bug', 'feature', 'safety', 'account', 'other', 'all'])
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
});

export const updateContactSchema = z.object({
  status: z.enum(['open', 'reviewing', 'resolved']),
  adminReply: z.string().trim().max(1500).optional().default(''),
});
