import { Types } from 'mongoose';
import { Community, ICommunityDocument } from './community.model.js';
import { Connection } from '../social/connection.model.js';
import {
  CommunityBadgeVariant,
  CommunityDomain,
} from '../../constants/communities.js';
import { AppError } from '../../middleware/errorHandler.js';
import { createAuditLog } from '../audit/audit.model.js';
import { env } from '../../config/env.js';

const DOMAIN_DEFAULT_BADGE: Record<CommunityDomain, CommunityBadgeVariant> = {
  'Tech & Code': 'forest',
  'Music & Arts': 'terracotta',
  Sports: 'sage',
  Wellness: 'sage',
  'Academic Circles': 'forest',
  'Life & Food': 'terracotta',
};

const INITIAL_COMMUNITIES: Array<{
  name: string;
  domain: CommunityDomain;
  badgeVariant: CommunityBadgeVariant;
  regularSpot: string;
  description: string;
}> = [
  {
    name: 'CCS / Thapar Tech Guild',
    domain: 'Tech & Code',
    badgeVariant: 'forest',
    regularSpot: 'TAN Lab / CSED Block',
    description:
      'Builders, open-source devs, hackathon crews, and weekend LeetCode sprints across CS & ECE.',
  },
  {
    name: 'Acoustic & Indie Jams',
    domain: 'Music & Arts',
    badgeVariant: 'terracotta',
    regularSpot: 'OAT / Amphitheatre',
    description:
      'Evening guitar circles, vocals, poetry sessions, and unplugged performances at OAT steps.',
  },
  {
    name: 'Morning Run & Badminton Club',
    domain: 'Sports',
    badgeVariant: 'sage',
    regularSpot: 'Sports Complex Courts',
    description:
      '5K campus loop runners at 6 AM and casual doubles badminton matches near the indoor complex.',
  },
  {
    name: 'Mindful Campus Circle',
    domain: 'Wellness',
    badgeVariant: 'sage',
    regularSpot: 'G Block Lawn',
    description:
      'Low-pressure check-ins, evening walks, journaling circles, and exam stress decompression.',
  },
  {
    name: 'GATE & Research Cohort',
    domain: 'Academic Circles',
    badgeVariant: 'forest',
    regularSpot: 'Nava Nalanda Library (Floor 2)',
    description:
      'Focused quiet study partners, paper reading sessions, and GATE / GRE accountability groups.',
  },
  {
    name: 'Cos Chai & Food Explorers',
    domain: 'Life & Food',
    badgeVariant: 'terracotta',
    regularSpot: 'COS Complex & Stalls',
    description:
      'Post-lecture chai runs, Patiala food trails, and weekend midnight hostel maggi meetups.',
  },
];

let hasSeedAttempted = false;

const escapeRegex = (val: string): string =>
  val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const formatCommunity = (
  c: ICommunityDocument | (Record<string, any> & { _id: Types.ObjectId }),
  viewerId?: string
) => {
  const memberIds: string[] = Array.isArray(c.members)
    ? c.members.map((m: Types.ObjectId | string) => m.toString())
    : [];

  return {
    id: c._id.toString(),
    name: c.name,
    domain: c.domain as CommunityDomain,
    badgeVariant: (c.badgeVariant || 'forest') as CommunityBadgeVariant,
    regularSpot: c.regularSpot,
    description: c.description,
    membersCount: memberIds.length,
    isMember: viewerId ? memberIds.includes(viewerId) : false,
    createdBy: c.createdBy ? c.createdBy.toString() : null,
    createdAt: c.createdAt,
  };
};

export class CommunityService {
  private async ensureSeeded(): Promise<void> {
    if (hasSeedAttempted || env.NODE_ENV === 'test') {
      return;
    }
    hasSeedAttempted = true;
    const count = await Community.estimatedDocumentCount();
    if (count === 0) {
      await Community.insertMany(
        INITIAL_COMMUNITIES.map((item) => ({ ...item, members: [] }))
      ).catch(() => {
        // Ignore duplicate key errors in case of concurrent startup requests
      });
    }
  }

  public async listCommunities(
    query: { domain?: string; search?: string },
    viewerId?: string
  ) {
    await this.ensureSeeded();

    const filter: Record<string, unknown> = {};
    if (query.domain) {
      filter.domain = query.domain;
    }
    if (query.search) {
      const safe = new RegExp(escapeRegex(query.search), 'i');
      filter.$or = [
        { name: safe },
        { description: safe },
        { regularSpot: safe },
      ];
    }

    const communities = await Community.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    return communities.map((c) => formatCommunity(c, viewerId));
  }

  public async createCommunity(
    actorId: string,
    data: {
      name: string;
      domain: CommunityDomain;
      badgeVariant?: CommunityBadgeVariant;
      regularSpot: string;
      description: string;
    },
    ip?: string
  ) {
    const existing = await Community.findOne({
      name: new RegExp(`^${escapeRegex(data.name.trim())}$`, 'i'),
    }).lean();

    if (existing) {
      throw new AppError(
        'A community with this name already exists',
        409,
        'COMMUNITY_ALREADY_EXISTS'
      );
    }

    const community = await Community.create({
      name: data.name.trim(),
      domain: data.domain,
      badgeVariant: data.badgeVariant || DOMAIN_DEFAULT_BADGE[data.domain],
      regularSpot: data.regularSpot.trim(),
      description: data.description.trim(),
      createdBy: new Types.ObjectId(actorId),
      members: [new Types.ObjectId(actorId)],
    });

    await createAuditLog({
      action: 'COMMUNITY_CREATED',
      actor: new Types.ObjectId(actorId),
      targetType: 'Community',
      targetId: community._id.toString(),
      ip,
      metadata: {
        name: community.name,
        domain: community.domain,
      },
    });

    return formatCommunity(community, actorId);
  }

  public async deleteCommunity(
    communityId: string,
    actorId: string,
    ip?: string
  ) {
    const community = await Community.findByIdAndDelete(communityId);
    if (!community) {
      throw new AppError('Community not found', 404, 'COMMUNITY_NOT_FOUND');
    }

    await createAuditLog({
      action: 'ADMIN_COMMUNITY_REMOVED',
      actor: new Types.ObjectId(actorId),
      targetType: 'Community',
      targetId: communityId,
      ip,
      metadata: {
        name: community.name,
        domain: community.domain,
        membersCount: community.members.length,
      },
    });

    return { id: communityId };
  }

  public async joinCommunity(communityId: string, userId: string) {
    const community = await Community.findByIdAndUpdate(
      communityId,
      { $addToSet: { members: new Types.ObjectId(userId) } },
      { new: true }
    ).lean();

    if (!community) {
      throw new AppError('Community not found', 404, 'COMMUNITY_NOT_FOUND');
    }

    return formatCommunity(community, userId);
  }

  public async leaveCommunity(communityId: string, userId: string) {
    const community = await Community.findByIdAndUpdate(
      communityId,
      { $pull: { members: new Types.ObjectId(userId) } },
      { new: true }
    ).lean();

    if (!community) {
      throw new AppError('Community not found', 404, 'COMMUNITY_NOT_FOUND');
    }

    return formatCommunity(community, userId);
  }

  public async getCommunityById(communityId: string, viewerId?: string) {
    const community = await Community.findById(communityId)
      .populate(
        'members',
        'name department year profileImage deletedAt isSuspended'
      )
      .lean();

    if (!community) {
      throw new AppError('Community not found', 404, 'COMMUNITY_NOT_FOUND');
    }

    const base = formatCommunity(community, viewerId);

    // Protect member identities from unauthenticated scraping & respect blocks
    if (!viewerId) {
      return {
        ...base,
        members: [],
      };
    }

    const blockedConns = await Connection.find({
      status: 'blocked',
      $or: [{ requester: viewerId }, { recipient: viewerId }],
    })
      .select('requester recipient')
      .lean();

    const blockedSet = new Set<string>();
    for (const c of blockedConns) {
      blockedSet.add(
        c.requester.toString() === viewerId
          ? c.recipient.toString()
          : c.requester.toString()
      );
    }

    const rawMembers = (community.members as unknown as Array<any>) || [];
    const members = rawMembers
      .filter(
        (m) =>
          m?._id &&
          !m.deletedAt &&
          !m.isSuspended &&
          !blockedSet.has(m._id.toString())
      )
      .slice(0, 50)
      .map((m) => ({
        id: m._id.toString(),
        name: m.name,
        department: m.department || '',
        year: m.year || '',
        avatarUrl: m.profileImage?.url || '',
      }));

    return {
      ...base,
      members,
    };
  }
}

export const communityService = new CommunityService();
