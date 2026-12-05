import { Types } from 'mongoose';
import { Server as SocketIOServer } from 'socket.io';
import {
  Notification,
  INotificationDocument,
  NotificationType,
} from './notification.model.js';
import { User } from '../users/user.model.js';
import { AppError } from '../../middleware/errorHandler.js';
import { IUserNotificationPrefs } from '../../types/index.js';

export type NotificationPreferenceKey = keyof IUserNotificationPrefs;

export interface NotificationDTO {
  id: string;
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
  readAt: Date | null;
  createdAt: Date;
}

const sanitizeInternalLink = (link?: string): string => {
  if (!link || typeof link !== 'string') return '';
  const trimmed = link.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return '';
  }
  return trimmed.slice(0, 200);
};

const formatNotification = (
  n: INotificationDocument | (Record<string, any> & { _id: Types.ObjectId })
): NotificationDTO => ({
  id: n._id.toString(),
  type: n.type,
  title: n.title,
  body: n.body,
  link: n.link || '',
  meta: {
    ...(n.meta?.fromUserId ? { fromUserId: n.meta.fromUserId } : {}),
    ...(n.meta?.eventId ? { eventId: n.meta.eventId } : {}),
    ...(n.meta?.connectionId ? { connectionId: n.meta.connectionId } : {}),
    ...(n.meta?.announcementId ? { announcementId: n.meta.announcementId } : {}),
  },
  readAt: n.readAt ?? null,
  createdAt: n.createdAt,
});

export class NotificationService {
  public async notifyUser(params: {
    recipientId: string;
    type: NotificationType;
    title: string;
    body: string;
    link?: string;
    meta?: NotificationDTO['meta'];
    io?: SocketIOServer;
    preferenceKey?: NotificationPreferenceKey;
  }): Promise<NotificationDTO | null> {
    const recipient = await User.findById(params.recipientId)
      .select('_id deletedAt isSuspended notificationPrefs')
      .lean();

    if (!recipient || recipient.deletedAt || recipient.isSuspended) {
      return null;
    }

    if (
      params.preferenceKey &&
      recipient.notificationPrefs &&
      recipient.notificationPrefs[params.preferenceKey] === false
    ) {
      return null;
    }

    const doc = await Notification.create({
      recipient: recipient._id,
      type: params.type,
      title: params.title.trim().slice(0, 120),
      body: params.body.trim().slice(0, 300),
      link: sanitizeInternalLink(params.link),
      meta: params.meta || {},
    });

    const dto = formatNotification(doc);

    if (params.io) {
      params.io.to(`user:${params.recipientId}`).emit('notification:new', dto);
    }

    return dto;
  }

  public async notifyUsersBatch(params: {
    recipientIds: string[];
    type: NotificationType;
    title: string;
    body: string;
    link?: string;
    meta?: NotificationDTO['meta'];
    io?: SocketIOServer;
    preferenceKey?: NotificationPreferenceKey;
  }): Promise<void> {
    if (params.recipientIds.length === 0) return;

    const uniqueIds = Array.from(new Set(params.recipientIds));
    const filter: Record<string, unknown> = {
      _id: { $in: uniqueIds.map((id) => new Types.ObjectId(id)) },
      deletedAt: null,
      isSuspended: false,
    };

    if (params.preferenceKey) {
      filter[`notificationPrefs.${params.preferenceKey}`] = { $ne: false };
    }

    const users = await User.find(filter).select('_id').lean();
    if (users.length === 0) return;

    const safeTitle = params.title.trim().slice(0, 120);
    const safeBody = params.body.trim().slice(0, 300);
    const safeLink = sanitizeInternalLink(params.link);

    const docs = await Notification.insertMany(
      users.map((u) => ({
        recipient: u._id,
        type: params.type,
        title: safeTitle,
        body: safeBody,
        link: safeLink,
        meta: params.meta || {},
      }))
    );

    if (params.io) {
      for (const doc of docs) {
        const dto = formatNotification(doc);
        params.io
          .to(`user:${doc.recipient.toString()}`)
          .emit('notification:new', dto);
      }
    }
  }

  public async listMyNotifications(userId: string, page = 1, limit = 25) {
    const recipientId = new Types.ObjectId(userId);
    const skip = (page - 1) * limit;

    const [items, total, unreadCount] = await Promise.all([
      Notification.find({ recipient: recipientId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Notification.countDocuments({ recipient: recipientId }),
      Notification.countDocuments({ recipient: recipientId, readAt: null }),
    ]);

    return {
      items: items.map((n) => formatNotification(n)),
      unreadCount,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  public async markRead(notificationId: string, userId: string) {
    const updated = await Notification.findOneAndUpdate(
      {
        _id: new Types.ObjectId(notificationId),
        recipient: new Types.ObjectId(userId),
      },
      { $set: { readAt: new Date() } },
      { new: true }
    ).lean();

    if (!updated) {
      throw new AppError('Notification not found', 404, 'NOTIFICATION_NOT_FOUND');
    }

    return formatNotification(updated);
  }

  public async markAllRead(userId: string) {
    const res = await Notification.updateMany(
      { recipient: new Types.ObjectId(userId), readAt: null },
      { $set: { readAt: new Date() } }
    );
    return { markedCount: res.modifiedCount };
  }

  public async markMessageNotificationsRead(userId: string, fromUserId: string) {
    await Notification.updateMany(
      {
        recipient: new Types.ObjectId(userId),
        type: 'new_message',
        'meta.fromUserId': fromUserId,
        readAt: null,
      },
      { $set: { readAt: new Date() } }
    );
  }
}

export const notificationService = new NotificationService();
