import {
  CommunityBadgeVariant,
  CommunityDomain,
} from '../../constants/communities.js';

export interface CommunityItem {
  id: string;
  name: string;
  domain: CommunityDomain;
  badgeVariant: CommunityBadgeVariant;
  regularSpot: string;
  description: string;
  membersCount: number;
  isMember: boolean;
  createdBy: string | null;
  createdAt: string;
}
