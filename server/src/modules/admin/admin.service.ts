import { Server as SocketIOServer } from 'socket.io';
import { Types } from 'mongoose';
import { User } from '../users/user.model.js';
import { RefreshTokenSession } from '../auth/refreshToken.model.js';
import { Event } from '../events/event.model.js';
import { Report, ReportStatus } from '../social/report.model.js';
import { Message } from '../social/message.model.js';
import { Announcement, AnnouncementTarget } from '../announcements/announcement.model.js';
import { ContactMessage } from '../contact/contactMessage.model.js';
import { AuditLog, createAuditLog } from '../audit/audit.model.js';
import { notificationService } from '../notifications/notification.service.js';
import { AppError } from '../../middleware/errorHandler.js';
import { ZONES, Zone } from '../../constants/zones.js';

const escapeRegex = (str: string): string =>
  str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const sanitizeAuditMetadata = (
  metadata?: Record<string, unknown>
): Record<string, unknown> => {
  if (!metadata || typeof metadata !== 'object') return {};
  const clean: Record<string, unknown> = { ...metadata };
  delete clean.token;
  delete clean.refreshToken;
  delete clean.accessToken;
  delete clean.secret;
  delete clean.body;
  delete clean.messageBody;
  return clean;
};

export class AdminService {
  public async getStats() {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      newUsers7d,
      onboardedCount,
      zoneCountsRaw,
      activeEvents,
      pendingReports,
      messagesSent7d,
      openSupportMessages,
    ] = await Promise.all([
      User.countDocuments({ deletedAt: null }),
      User.countDocuments({ deletedAt: null, createdAt: { $gte: sevenDaysAgo } }),
      User.countDocuments({ deletedAt: null, onboardingCompleted: true }),
      User.aggregate<{ _id: string | null; count: number }>([
        { $match: { deletedAt: null } },
        { $group: { _id: '$location.zone', count: { $sum: 1 } } },
      ]),
      Event.countDocuments({ status: 'upcoming' }),
      Report.countDocuments({ status: { $in: ['open', 'reviewing'] } }),
      Message.countDocuments({ createdAt: { $gte: sevenDaysAgo } }),
      ContactMessage.countDocuments({ status: { $in: ['open', 'reviewing'] } }),
    ]);

    const zoneCountMap = new Map<string, number>();
    let unassignedCount = 0;
    for (const row of zoneCountsRaw) {
      if (row._id) {
        zoneCountMap.set(row._id, row.count);
      } else {
        unassignedCount += row.count;
      }
    }

    const usersPerZone = [
      ...ZONES.map((zone) => ({
        zone,
        count: zoneCountMap.get(zone) || 0,
      })),
      ...(unassignedCount > 0 ? [{ zone: 'Unassigned', count: unassignedCount }] : []),
    ];

    return {
      totalUsers,
      newUsers7d,
      onboardedCount,
      usersPerZone,
      activeEvents,
      pendingReports,
      messagesSent7d,
      openSupportMessages,
    };
  }

  public async listUsers(query: {
    search?: string;
    zone?: Zone | '';
    status?: 'active' | 'suspended' | 'deleted' | 'all';
    page: number;
  }) {
    const limit = 20;
    const skip = (query.page - 1) * limit;
    const filter: Record<string, unknown> = {};

    if (query.status === 'suspended') {
      filter.deletedAt = null;
      filter.isSuspended = true;
    } else if (query.status === 'deleted') {
      filter.deletedAt = { $ne: null };
    } else if (query.status === 'active') {
      filter.deletedAt = null;
      filter.isSuspended = false;
    }

    if (query.zone) {
      filter['location.zone'] = query.zone;
    }

    if (query.search) {
      const safe = new RegExp(escapeRegex(query.search), 'i');
      filter.$or = [{ name: safe }, { email: safe }];
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .select(
          'name email department year location.zone role canCreateCommunity isSuspended deletedAt createdAt'
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    const items = users.map((u) => ({
      id: u._id.toString(),
      name: u.name,
      email: u.email,
      department: u.department || '',
      year: u.year || '',
      zone: u.location?.zone ?? null,
      role: u.role,
      canCreateCommunity: Boolean(u.canCreateCommunity),
      status: u.deletedAt ? 'deleted' : u.isSuspended ? 'suspended' : 'active',
      createdAt: u.createdAt,
    }));

    return {
      items,
      meta: {
        page: query.page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  public async suspendUser(
    targetUserId: string,
    actorId: string,
    reason: string,
    io?: SocketIOServer,
    ip?: string
  ) {
    if (targetUserId === actorId) {
      throw new AppError('Admins cannot suspend themselves', 400, 'CANNOT_SUSPEND_SELF');
    }

    const target = await User.findById(targetUserId);
    if (!target || target.deletedAt) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    if (target.role === 'admin') {
      throw new AppError('Admins cannot suspend other admins', 403, 'CANNOT_MODIFY_ADMIN');
    }

    target.isSuspended = true;
    await target.save();

    // Revoke all refresh token families
    await RefreshTokenSession.updateMany(
      { user: target._id, revokedAt: null },
      { revokedAt: new Date() }
    );

    // Force-disconnect active Socket.IO sessions
    if (io) {
      io.in(`user:${target._id.toString()}`).disconnectSockets(true);
    }

    await createAuditLog({
      action: 'ADMIN_USER_SUSPENDED',
      actor: new Types.ObjectId(actorId),
      targetType: 'User',
      targetId: target._id.toString(),
      ip,
      metadata: { reason, email: target.email },
    });

    return {
      id: target._id.toString(),
      status: 'suspended',
    };
  }

  public async unsuspendUser(
    targetUserId: string,
    actorId: string,
    reason: string,
    ip?: string
  ) {
    if (targetUserId === actorId) {
      throw new AppError('Admins cannot unsuspend themselves', 400, 'INVALID_ACTION');
    }

    const target = await User.findById(targetUserId);
    if (!target || target.deletedAt) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    if (target.role === 'admin') {
      throw new AppError('Admins cannot modify other admins', 403, 'CANNOT_MODIFY_ADMIN');
    }

    target.isSuspended = false;
    await target.save();

    await createAuditLog({
      action: 'ADMIN_USER_UNSUSPENDED',
      actor: new Types.ObjectId(actorId),
      targetType: 'User',
      targetId: target._id.toString(),
      ip,
      metadata: { reason, email: target.email },
    });

    return {
      id: target._id.toString(),
      status: 'active',
    };
  }

  public async updateUserRole(
    targetUserId: string,
    actorId: string,
    newRole: 'student' | 'ambassador',
    ip?: string
  ) {
    if (targetUserId === actorId) {
      throw new AppError('Admins cannot change their own role', 400, 'CANNOT_DEMOTE_SELF');
    }

    const target = await User.findById(targetUserId);
    if (!target || target.deletedAt) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    if (target.role === 'admin') {
      throw new AppError(
        'Admin roles are managed strictly via ADMIN_EMAILS',
        403,
        'CANNOT_MODIFY_ADMIN'
      );
    }

    const previousRole = target.role;
    target.role = newRole;
    await target.save();

    await createAuditLog({
      action: 'ADMIN_USER_ROLE_UPDATED',
      actor: new Types.ObjectId(actorId),
      targetType: 'User',
      targetId: target._id.toString(),
      ip,
      metadata: { previousRole, newRole, email: target.email },
    });

    return {
      id: target._id.toString(),
      role: target.role,
    };
  }

  public async updateCommunityRole(
    targetUserId: string,
    actorId: string,
    canCreateCommunity: boolean,
    ip?: string
  ) {
    if (targetUserId === actorId) {
      throw new AppError(
        'Admins always have community creation access',
        400,
        'INVALID_ACTION'
      );
    }

    const target = await User.findById(targetUserId);
    if (!target || target.deletedAt) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    if (target.role === 'admin') {
      throw new AppError(
        'Admins always have community creation access',
        403,
        'CANNOT_MODIFY_ADMIN'
      );
    }

    const previousValue = Boolean(target.canCreateCommunity);
    target.canCreateCommunity = canCreateCommunity;
    await target.save();

    await createAuditLog({
      action: 'ADMIN_COMMUNITY_ROLE_UPDATED',
      actor: new Types.ObjectId(actorId),
      targetType: 'User',
      targetId: target._id.toString(),
      ip,
      metadata: {
        previousValue,
        canCreateCommunity,
        email: target.email,
      },
    });

    return {
      id: target._id.toString(),
      canCreateCommunity: target.canCreateCommunity,
    };
  }

  private async getMessageContextForReport(messageId: Types.ObjectId) {
    const reportedMsg = await Message.findById(messageId).lean();
    if (!reportedMsg) return null;

    const [beforeMsgs, afterMsgs] = await Promise.all([
      Message.find({
        pairKey: reportedMsg.pairKey,
        createdAt: { $lt: reportedMsg.createdAt },
      })
        .sort({ createdAt: -1 })
        .limit(2)
        .lean(),
      Message.find({
        pairKey: reportedMsg.pairKey,
        createdAt: { $gt: reportedMsg.createdAt },
      })
        .sort({ createdAt: 1 })
        .limit(3)
        .lean(),
    ]);

    const combined = [...beforeMsgs.reverse(), reportedMsg, ...afterMsgs].slice(0, 6);

    return combined.map((m) => ({
      id: m._id.toString(),
      sender: m.sender.toString(),
      body: m.body,
      createdAt: m.createdAt,
      isReported: m._id.toString() === reportedMsg._id.toString(),
    }));
  }

  public async listReports(query: {
    status?: ReportStatus | 'all';
    page: number;
  }) {
    const limit = 20;
    const skip = (query.page - 1) * limit;
    const filter: Record<string, unknown> = {};

    if (query.status && query.status !== 'all') {
      filter.status = query.status;
    }

    const [reports, total] = await Promise.all([
      Report.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('reporter', 'name email location.zone')
        .populate('reportedUser', 'name email role isSuspended location.zone')
        .populate('reviewedBy', 'name email')
        .lean(),
      Report.countDocuments(filter),
    ]);

    const items = await Promise.all(
      reports.map(async (r) => {
        const reporter = r.reporter as unknown as any;
        const reportedUser = r.reportedUser as unknown as any;
        const reviewedBy = r.reviewedBy as unknown as any;

        const messageContext = r.messageId
          ? await this.getMessageContextForReport(r.messageId)
          : null;

        return {
          id: r._id.toString(),
          status: r.status,
          reason: r.reason,
          resolutionNote: r.resolutionNote || '',
          createdAt: r.createdAt,
          reviewedAt: r.reviewedAt,
          reviewedBy: reviewedBy
            ? { id: reviewedBy._id.toString(), name: reviewedBy.name }
            : null,
          reporter: reporter
            ? {
                id: reporter._id.toString(),
                name: reporter.name,
                email: reporter.email,
                zone: reporter.location?.zone ?? null,
              }
            : null,
          reportedUser: reportedUser
            ? {
                id: reportedUser._id.toString(),
                name: reportedUser.name,
                email: reportedUser.email,
                role: reportedUser.role,
                isSuspended: Boolean(reportedUser.isSuspended),
                zone: reportedUser.location?.zone ?? null,
              }
            : null,
          messageId: r.messageId ? r.messageId.toString() : null,
          messageContext,
        };
      })
    );

    return {
      items,
      meta: {
        page: query.page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  public async updateReport(
    reportId: string,
    actorId: string,
    data: {
      status: ReportStatus;
      resolutionNote?: string;
      action?: 'suspend_reported_user';
    },
    io?: SocketIOServer,
    ip?: string
  ) {
    const report = await Report.findById(reportId);
    if (!report) {
      throw new AppError('Safety report not found', 404, 'REPORT_NOT_FOUND');
    }

    report.status = data.status;
    if (data.resolutionNote !== undefined) {
      report.resolutionNote = data.resolutionNote;
    }
    report.reviewedBy = new Types.ObjectId(actorId);
    report.reviewedAt = new Date();
    await report.save();

    if (data.action === 'suspend_reported_user') {
      await this.suspendUser(
        report.reportedUser.toString(),
        actorId,
        data.resolutionNote || `Suspended during report review (${report.reason})`,
        io,
        ip
      );
    }

    await createAuditLog({
      action: 'ADMIN_REPORT_UPDATED',
      actor: new Types.ObjectId(actorId),
      targetType: 'Report',
      targetId: report._id.toString(),
      ip,
      metadata: {
        status: report.status,
        action: data.action || 'none',
      },
    });

    return {
      id: report._id.toString(),
      status: report.status,
      resolutionNote: report.resolutionNote,
      reviewedAt: report.reviewedAt,
    };
  }

  public async createAnnouncement(
    actorId: string,
    data: { title: string; body: string; target: AnnouncementTarget },
    io?: SocketIOServer,
    ip?: string
  ) {
    const announcement = await Announcement.create({
      title: data.title,
      body: data.body,
      target: data.target,
      createdBy: new Types.ObjectId(actorId),
    });

    const payload = {
      id: announcement._id.toString(),
      title: announcement.title,
      body: announcement.body,
      target: announcement.target,
      createdAt: announcement.createdAt.toISOString(),
    };

    const targetFilter: Record<string, unknown> = {
      deletedAt: null,
      isSuspended: false,
    };
    if (data.target !== 'all') {
      targetFilter['location.zone'] = data.target;
    }

    const targetedUsers = await User.find(targetFilter).select('_id').lean();
    const targetIds = targetedUsers.map((u) => u._id.toString());

    if (io) {
      if (data.target === 'all') {
        const rooms = targetIds.map((id) => `user:${id}`);
        if (rooms.length > 0) {
          io.to(rooms).emit('announcement:new', payload);
        }
      } else {
        io.to(`zone:${data.target}`).emit('announcement:new', payload);
      }
    }

    await notificationService.notifyUsersBatch({
      recipientIds: targetIds,
      type: 'announcement',
      title: announcement.title,
      body: announcement.body.slice(0, 280),
      link: '/dashboard',
      meta: { announcementId: announcement._id.toString() },
      io,
    });

    await createAuditLog({
      action: 'ADMIN_ANNOUNCEMENT_CREATED',
      actor: new Types.ObjectId(actorId),
      targetType: 'Announcement',
      targetId: announcement._id.toString(),
      ip,
      metadata: { title: announcement.title, target: announcement.target },
    });

    return payload;
  }

  public async listAnnouncements() {
    const items = await Announcement.find()
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('createdBy', 'name email')
      .lean();

    return items.map((a) => ({
      id: a._id.toString(),
      title: a.title,
      body: a.body,
      target: a.target,
      createdAt: a.createdAt,
      createdBy: (a.createdBy as unknown as { name?: string })?.name || 'Admin',
    }));
  }

  public async listAuditLogs(query: {
    actor?: string;
    action?: string;
    page: number;
  }) {
    const limit = 25;
    const skip = (query.page - 1) * limit;
    const filter: Record<string, unknown> = {};

    if (query.action) {
      filter.action = new RegExp(escapeRegex(query.action), 'i');
    }

    if (query.actor) {
      if (/^[0-9a-fA-F]{24}$/.test(query.actor)) {
        filter.actor = new Types.ObjectId(query.actor);
      } else {
        const safe = new RegExp(escapeRegex(query.actor), 'i');
        const matchedUsers = await User.find({
          $or: [{ name: safe }, { email: safe }],
        })
          .select('_id')
          .lean();
        filter.actor = { $in: matchedUsers.map((u) => u._id) };
      }
    }

    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('actor', 'name email role')
        .lean(),
      AuditLog.countDocuments(filter),
    ]);

    const items = logs.map((l) => {
      const actor = l.actor as unknown as any;
      return {
        id: l._id.toString(),
        action: l.action,
        targetType: l.targetType || '',
        targetId: l.targetId || '',
        metadata: sanitizeAuditMetadata(l.metadata),
        ip: l.ip || '',
        createdAt: l.createdAt,
        actor: actor
          ? {
              id: actor._id.toString(),
              name: actor.name,
              email: actor.email,
              role: actor.role,
            }
          : null,
      };
    });

    return {
      items,
      meta: {
        page: query.page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }
}

export const adminService = new AdminService();
