import { z } from 'zod';

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  department: z.string().trim().max(80).optional(),
  year: z.string().trim().max(30).optional(),
  bio: z.string().trim().max(280).optional(),
  interests: z.array(z.string().trim().min(1).max(50)).max(20).optional(),
  preferredActivities: z.array(z.string().trim().min(1).max(50)).max(20).optional(),
});

export const onboardingSchema = z.object({
  name: z.string().trim().min(2).max(100),
  department: z.string().trim().max(80).optional(),
  year: z.string().trim().max(30).optional(),
  bio: z.string().trim().max(280).optional(),
  interests: z.array(z.string().trim().min(1).max(50)).min(1, 'Please select at least one interest').max(20),
  preferredActivities: z.array(z.string().trim().min(1).max(50)).min(1, 'Please select at least one preferred activity').max(20),
  acceptGuidelines: z.boolean().refine((val) => val === true, {
    message: 'You must accept the community guidelines to continue',
  }),
});

export const updatePrivacySchema = z.object({
  showInParticipantLists: z.boolean().optional(),
  allowConnectionRequests: z.enum(['everyone', 'people_from_my_events']).optional(),
  showInterests: z.boolean().optional(),
  showLocation: z.boolean().optional(),
});

export const updateNotificationPrefsSchema = z.object({
  eventReminders: z.boolean().optional(),
  eventUpdates: z.boolean().optional(),
  connectionRequests: z.boolean().optional(),
  chatMessages: z.boolean().optional(),
});

export const getUserParamsSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid user ID format'),
});
