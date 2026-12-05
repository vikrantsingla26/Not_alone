import mongoose, { Schema, Document, Types } from 'mongoose';
import {
  COMMUNITY_DOMAINS,
  COMMUNITY_BADGE_VARIANTS,
  CommunityDomain,
  CommunityBadgeVariant,
} from '../../constants/communities.js';

export interface ICommunity {
  name: string;
  domain: CommunityDomain;
  badgeVariant: CommunityBadgeVariant;
  regularSpot: string;
  description: string;
  createdBy?: Types.ObjectId | null;
  members: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ICommunityDocument extends ICommunity, Document {}

const CommunitySchema = new Schema<ICommunityDocument>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
      unique: true,
    },
    domain: {
      type: String,
      enum: COMMUNITY_DOMAINS,
      required: true,
      index: true,
    },
    badgeVariant: {
      type: String,
      enum: COMMUNITY_BADGE_VARIANTS,
      default: 'forest',
    },
    regularSpot: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    members: {
      type: [{ type: Schema.Types.ObjectId, ref: 'User' }],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

export const Community = mongoose.model<ICommunityDocument>(
  'Community',
  CommunitySchema
);
