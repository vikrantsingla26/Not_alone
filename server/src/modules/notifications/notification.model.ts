import mongoose, { Schema, Document, Types } from 'mongoose';

export type NotificationType =
  | 'connection_request'
  | 'connection_accepted'
  | 'new_message'
  | 'announcement'
  | 'event_update'
  | 'support_message'
  | 'support_reply';

export interface INotification {
  recipient: Types.ObjectId;
  type: NotificationType;
  title: string;
  body: string;
  link: string;
  meta: {
    fromUserId?: string;
    eventId?: string;
    connectionId?: string;
    announcementId?: string;
  };
  readAt?: Date | null;
  createdAt: Date;
}

export interface INotificationDocument extends INotification, Document {}

const NotificationSchema = new Schema<INotificationDocument>(
  {
    recipient: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        'connection_request',
        'connection_accepted',
        'new_message',
        'announcement',
        'event_update',
        'support_message',
        'support_reply',
      ],
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    body: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },
    link: {
      type: String,
      default: '',
      trim: true,
      maxlength: 200,
    },
    meta: {
      fromUserId: { type: String },
      eventId: { type: String },
      connectionId: { type: String },
      announcementId: { type: String },
    },
    readAt: {
      type: Date,
      default: null,
      index: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

NotificationSchema.index({ recipient: 1, readAt: 1, createdAt: -1 });
NotificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

export const Notification = mongoose.model<INotificationDocument>(
  'Notification',
  NotificationSchema
);
