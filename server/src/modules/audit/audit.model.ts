import mongoose, { Schema, Document, Types } from 'mongoose';

export interface IAuditLog {
  actor?: Types.ObjectId | null;
  action: string;
  targetType?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
  ip?: string;
  createdAt: Date;
}

export interface IAuditLogDocument extends IAuditLog, Document {}

const AuditLogSchema = new Schema<IAuditLogDocument>(
  {
    actor: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    action: {
      type: String,
      required: true,
      index: true,
    },
    targetType: {
      type: String,
      default: '',
    },
    targetId: {
      type: String,
      default: '',
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
    ip: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export const AuditLog = mongoose.model<IAuditLogDocument>('AuditLog', AuditLogSchema);

export const createAuditLog = async (data: {
  actor?: Types.ObjectId | null;
  action: string;
  targetType?: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
  ip?: string;
}): Promise<void> => {
  try {
    // Sanitize metadata to never persist sensitive tokens or secrets
    const sanitizedMeta = { ...data.metadata };
    delete sanitizedMeta.token;
    delete sanitizedMeta.refreshToken;
    delete sanitizedMeta.accessToken;
    delete sanitizedMeta.secret;

    await AuditLog.create({
      ...data,
      metadata: sanitizedMeta,
    });
  } catch (err) {
    console.error('Failed to create audit log entry:', err);
  }
};
