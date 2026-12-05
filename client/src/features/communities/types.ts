import {
  CommunityBadgeVariant,
  CommunityDomain,
} from '../../constants/communities.js';

export interface CommunityMemberPreview {
  id: string;
  name: string;
  department: string;
  year: string;
  avatarUrl: string;
}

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

export interface CommunityDetail extends CommunityItem {
  members: CommunityMemberPreview[];
}

