import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IRefreshTokenSession {
  user: Types.ObjectId;
  familyId: string;
  hashedToken: string;
  userAgent?: string;
  expiresAt: Date;
  revokedAt?: Date | null;
  replacedBy?: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface IRefreshTokenSessionDocument extends IRefreshTokenSession, Document {}

const RefreshTokenSessionSchema = new Schema<IRefreshTokenSessionDocument>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    familyId: {
      type: String,
      required: true,
      index: true,
    },
    hashedToken: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    userAgent: {
      type: String,
      default: '',
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
    replacedBy: {
      type: Schema.Types.ObjectId,
      ref: 'RefreshTokenSession',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// TTL index to automatically purge expired sessions
RefreshTokenSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RefreshTokenSession = mongoose.model<IRefreshTokenSessionDocument>(
  'RefreshTokenSession',
  RefreshTokenSessionSchema
);
