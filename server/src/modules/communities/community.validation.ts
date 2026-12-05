import { z } from 'zod';
import {
  COMMUNITY_DOMAINS,
  COMMUNITY_BADGE_VARIANTS,
} from '../../constants/communities.js';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const communityIdParamsSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid community ID'),
});

export const listCommunitiesQuerySchema = z.object({
  domain: z.enum(COMMUNITY_DOMAINS).optional().or(z.literal('')),
  search: z.string().trim().max(100).optional(),
});

export const createCommunitySchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'Community name must be at least 3 characters')
    .max(80, 'Community name cannot exceed 80 characters'),
  domain: z.enum(COMMUNITY_DOMAINS),
  badgeVariant: z.enum(COMMUNITY_BADGE_VARIANTS).optional(),
  regularSpot: z
    .string()
    .trim()
    .min(3, 'Regular campus spot must be at least 3 characters')
    .max(100, 'Regular campus spot cannot exceed 100 characters'),
  description: z
    .string()
    .trim()
    .min(10, 'Description must be at least 10 characters')
    .max(500, 'Description cannot exceed 500 characters'),
});
