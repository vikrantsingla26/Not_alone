export const COMMUNITY_DOMAINS = [
  'Tech & Code',
  'Music & Arts',
  'Sports',
  'Wellness',
  'Academic Circles',
  'Life & Food',
] as const;

export type CommunityDomain = (typeof COMMUNITY_DOMAINS)[number];

export const COMMUNITY_BADGE_VARIANTS = [
  'forest',
  'sage',
  'terracotta',
  'neutral',
] as const;

export type CommunityBadgeVariant = (typeof COMMUNITY_BADGE_VARIANTS)[number];
