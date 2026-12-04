import { z } from 'zod';

export const googleCallbackQuerySchema = z.object({
  code: z.string().optional(),
  state: z.string().optional(),
  error: z.string().optional(),
});

export const refreshSessionBodySchema = z.object({}).optional();
