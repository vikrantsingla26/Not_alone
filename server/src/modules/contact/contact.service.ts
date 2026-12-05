import { Types } from 'mongoose';
import { Server as SocketIOServer } from 'socket.io';
import {
  ContactMessage,
  ContactCategory,
  ContactStatus,
  IContactMessageDocument,
} from './contactMessage.model.js';
import { User } from '../users/user.model.js';
import { createAuditLog } from '../audit/audit.model.js';
import { notificationService } from '../notifications/notification.service.js';
import { AppError } from '../../middleware/errorHandler.js';
import { SUPPORT_EMAIL } from '../../constants/support.js';

const formatContactMessage = (
  m: IContactMessageDocument | (Record<string, any> & { _id: Types.ObjectId })
) => ({
  id: m._id.toString(),
  submittedBy: m.submittedBy ? m.submittedBy.toString() : null,
  senderName: m.senderName,
  senderEmail: m.senderEmail,
  category: m.category as ContactCategory,
  subject: m.subject,
  message: m.message,
  pageUrl: m.pageUrl || '',
  status: m.status as ContactStatus,
  adminReply: m.adminReply || '',
  repliedBy: m.repliedBy ? m.repliedBy.toString() : null,
  repliedAt: m.repliedAt ?? null,
  createdAt: m.createdAt,
  updatedAt: m.updatedAt,
});

export class ContactService {
  public async submitMessage(params: {
    submittedById?: string;
    senderName: string;
    senderEmail: string;
    category: ContactCategory;
    subject: string;
    message: string;
    pageUrl?: string;
    ip?: string;
    io?: SocketIOServer;
  }) {
    let resolvedName = params.senderName;
    let resolvedEmail = params.senderEmail.trim().toLowerCase();
    let submittedByObjId: Types.ObjectId | null = null;

    if (params.submittedById) {
      const user = await User.findById(params.submittedById)
        .select('_id name email deletedAt isSuspended')
        .lean();
      if (user && !user.deletedAt && !user.isSuspended) {
        submittedByObjId = user._id;
        resolvedName = user.name || resolvedName;
        resolvedEmail = user.email.toLowerCase();
      }
    }

    const doc = await ContactMessage.create({
      submittedBy: submittedByObjId,
      senderName: resolvedName,
      senderEmail: resolvedEmail,
      category: params.category,
      subject: params.subject,
      message: params.message,
      pageUrl: params.pageUrl || '',
      status: 'open',
    });

    await createAuditLog({
      action: 'CONTACT_MESSAGE_SUBMITTED',
      actor: submittedByObjId,
      targetType: 'ContactMessage',
      targetId: doc._id.toString(),
      ip: params.ip,
      metadata: {
        category: doc.category,
        supportEmail: SUPPORT_EMAIL,
      },
    });

    // Notify all active admins immediately via live socket + persistent bell
    const admins = await User.find({
      role: 'admin',
      deletedAt: null,
      isSuspended: false,
    })
      .select('_id')
      .lean();

    if (admins.length > 0) {
      await notificationService.notifyUsersBatch({
        recipientIds: admins.map((a) => a._id.toString()),
        type: 'support_message',
        title: `New ${doc.category} message from ${doc.senderName}`,
        body: doc.subject,
        link: '/admin?tab=support',
        io: params.io,
      });
    }

    return formatContactMessage(doc);
  }

  public async listMyMessages(userId: string) {
    const docs = await ContactMessage.find({
      submittedBy: new Types.ObjectId(userId),
    })
      .sort({ createdAt: -1 })
      .limit(25)
      .lean();

    return docs.map((d) => formatContactMessage(d));
  }

  public async listAdminMessages(query: {
    status?: 'open' | 'reviewing' | 'resolved' | 'all';
    category?: ContactCategory | 'all';
    page: number;
  }) {
    const limit = 20;
    const skip = (query.page - 1) * limit;
    const filter: Record<string, unknown> = {};

    if (query.status && query.status !== 'all') {
      filter.status = query.status;
    }
    if (query.category && query.category !== 'all') {
      filter.category = query.category;
    }

    const [docs, total, openCount] = await Promise.all([
      ContactMessage.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ContactMessage.countDocuments(filter),
      ContactMessage.countDocuments({ status: { $in: ['open', 'reviewing'] } }),
    ]);

    return {
      items: docs.map((d) => formatContactMessage(d)),
      openCount,
      meta: {
        page: query.page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  public async updateAdminMessage(
    messageId: string,
    actorId: string,
    data: { status: ContactStatus; adminReply: string },
    io?: SocketIOServer,
    ip?: string
  ) {
    const doc = await ContactMessage.findById(messageId);
    if (!doc) {
      throw new AppError('Support message not found', 404, 'CONTACT_NOT_FOUND');
    }

    doc.status = data.status;
    if (data.adminReply !== undefined) {
      doc.adminReply = data.adminReply.trim();
      doc.repliedBy = new Types.ObjectId(actorId);
      doc.repliedAt = new Date();
    }
    await doc.save();

    await createAuditLog({
      action: 'ADMIN_CONTACT_UPDATED',
      actor: new Types.ObjectId(actorId),
      targetType: 'ContactMessage',
      targetId: doc._id.toString(),
      ip,
      metadata: { status: doc.status, hasReply: Boolean(doc.adminReply) },
    });

    if (doc.submittedBy) {
      await notificationService.notifyUser({
        recipientId: doc.submittedBy.toString(),
        type: 'support_reply',
        title: `Admin update: ${doc.subject}`,
        body:
          doc.adminReply ||
          `Your ${doc.category} message status is now ${doc.status}.`,
        link: '/contact',
        io,
      });
    }

    return formatContactMessage(doc);
  }
}

export const contactService = new ContactService();
