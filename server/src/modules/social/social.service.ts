import { Server as SocketIOServer } from 'socket.io';
import { Types } from 'mongoose';
import { User, IUserDocument } from '../users/user.model.js';
import { Connection, pairKeyOf, ConnectionStatus } from './connection.model.js';
import { Message } from './message.model.js';
import { Report } from './report.model.js';
import { createAuditLog } from '../audit/audit.model.js';
import { notificationService } from '../notifications/notification.service.js';
import { AppError } from '../../middleware/errorHandler.js';
import { Zone } from '../../constants/zones.js';

export type NearbyConnectionState =
  | 'none'
  | 'pending_sent'
  | 'pending_received'
  | 'accepted'
  | 'declined';

export interface NearbyUserDTO {
  id: string;
  name: string;
  department: string;
  year: string;
  avatarUrl: string;
  bio: string;
  interests: string[];
  connectionStatus: NearbyConnectionState;
  connectionId?: string;
}

export interface ConnectionListItemDTO {
  id: string;
  status: ConnectionStatus;
  direction: 'incoming' | 'outgoing';
  unreadCount: number;
  user: {
    id: string;
    name: string;
    department: string;
    year: string;
    avatarUrl: string;
    zone: Zone | null;
    bio: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface MessageDTO {
  id: string;
  sender: string;
  to: string;
  body: string;
  createdAt: Date;
}

export class SocialService {
  public async updateMyZone(userId: string, zone: Zone): Promise<IUserDocument> {
    const user = await User.findById(userId);
    if (!user || user.deletedAt) {
      throw new AppError('User not found', 404, 'USER_NOT_FOUND');
    }

    user.location = { zone };
    await user.save();

    return user;
  }

  public async getNearbyUsers(me: {
    _id: Types.ObjectId;
    location?: { zone?: Zone | null };
  }): Promise<NearbyUserDTO[]> {
    const myZone = me.location?.zone;
    if (!myZone) {
      throw new AppError(
        'Please select your hostel or zone before discovering nearby peers',
        400,
        'ZONE_NOT_SET'
      );
    }

    const myIdStr = me._id.toString();

    // Load all existing connections involving me to identify blocks (either direction) and status
    const myConnections = await Connection.find({
      $or: [{ requester: me._id }, { recipient: me._id }],
    }).lean();

    const blockedUserIds: Types.ObjectId[] = [];
    const connectionMap = new Map<
      string,
      { id: string; status: ConnectionStatus; isIncoming: boolean }
    >();

    for (const conn of myConnections) {
      const isIncoming = conn.recipient.toString() === myIdStr;
      const otherId = isIncoming ? conn.requester : conn.recipient;
      const otherIdStr = otherId.toString();

      if (conn.status === 'blocked') {
        blockedUserIds.push(otherId);
      } else {
        connectionMap.set(otherIdStr, {
          id: conn._id.toString(),
          status: conn.status,
          isIncoming,
        });
      }
    }

    const peers = await User.find({
      'location.zone': myZone,
      _id: { $nin: [me._id, ...blockedUserIds] },
      deletedAt: null,
      isSuspended: false,
      onboardingCompleted: true,
      'privacySettings.showLocation': { $ne: false },
    })
      .select('name department year profileImage bio interests privacySettings.showInterests')
      .limit(50)
      .lean();

    return peers.map((peer) => {
      const peerIdStr = peer._id.toString();
      const conn = connectionMap.get(peerIdStr);

      let connectionStatus: NearbyConnectionState = 'none';
      if (conn) {
        if (conn.status === 'pending') {
          connectionStatus = conn.isIncoming ? 'pending_received' : 'pending_sent';
        } else if (conn.status === 'accepted') {
          connectionStatus = 'accepted';
        } else if (conn.status === 'declined') {
          connectionStatus = 'declined';
        }
      }

      return {
        id: peerIdStr,
        name: peer.name,
        department: peer.department || '',
        year: peer.year || '',
        avatarUrl: peer.profileImage?.url || '',
        bio: peer.bio || '',
        interests:
          peer.privacySettings?.showInterests === false ? [] : peer.interests || [],
        connectionStatus,
        ...(conn ? { connectionId: conn.id } : {}),
      };
    });
  }

  public async createConnectionRequest(
    requester: {
      _id: Types.ObjectId;
      name: string;
      department?: string;
      year?: string;
      profileImage?: { url: string };
    },
    toUserId: string,
    io?: SocketIOServer
  ) {
    const requesterIdStr = requester._id.toString();
    if (requesterIdStr === toUserId) {
      throw new AppError('You cannot connect with yourself', 400, 'CANNOT_CONNECT_SELF');
    }

    const target = await User.findById(toUserId).select(
      'name department year profileImage privacySettings deletedAt isSuspended onboardingCompleted'
    );

    if (!target || target.deletedAt || target.isSuspended || !target.onboardingCompleted) {
      throw new AppError('Target student not found', 404, 'USER_NOT_FOUND');
    }

    if (target.privacySettings?.allowConnectionRequests === 'people_from_my_events') {
      throw new AppError(
        'This student only accepts connection requests from people from their events',
        403,
        'CONNECTION_RESTRICTED'
      );
    }

    const pairKey = pairKeyOf(requesterIdStr, toUserId);
    const existing = await Connection.findOne({ pairKey });
    if (existing) {
      throw new AppError(
        'A connection or request already exists with this student',
        409,
        'CONNECTION_EXISTS'
      );
    }

    const connection = await Connection.create({
      requester: requester._id,
      recipient: target._id,
      pairKey,
      status: 'pending',
    });

    if (io) {
      io.to(`user:${toUserId}`).emit('connection:request', {
        id: connection._id.toString(),
        status: connection.status,
        from: {
          id: requesterIdStr,
          name: requester.name,
          department: requester.department || '',
          year: requester.year || '',
          avatarUrl: requester.profileImage?.url || '',
        },
        createdAt: connection.createdAt,
      });
    }

    await notificationService.notifyUser({
      recipientId: toUserId,
      type: 'connection_request',
      title: 'New connection request',
      body: `${requester.name} wants to connect with you.`,
      link: '/messages',
      meta: {
        fromUserId: requesterIdStr,
        connectionId: connection._id.toString(),
      },
      io,
      preferenceKey: 'connectionRequests',
    });

    return {
      id: connection._id.toString(),
      requester: connection.requester.toString(),
      recipient: connection.recipient.toString(),
      status: connection.status,
      createdAt: connection.createdAt,
    };
  }

  public async respondToConnection(
    connectionId: string,
    actorId: string,
    action: 'accept' | 'decline' | 'block',
    io?: SocketIOServer
  ) {
    const connection = await Connection.findById(connectionId);
    if (!connection) {
      throw new AppError('Connection request not found', 404, 'CONNECTION_NOT_FOUND');
    }

    if (connection.recipient.toString() !== actorId) {
      throw new AppError(
        'Only the recipient of this request can respond to it',
        403,
        'FORBIDDEN'
      );
    }

    if (connection.status === 'blocked') {
      throw new AppError('This connection is already blocked', 400, 'ALREADY_BLOCKED');
    }

    if ((action === 'accept' || action === 'decline') && connection.status !== 'pending') {
      throw new AppError(
        'Only pending connection requests can be accepted or declined',
        400,
        'INVALID_CONNECTION_STATE'
      );
    }

    const statusMap: Record<'accept' | 'decline' | 'block', ConnectionStatus> = {
      accept: 'accepted',
      decline: 'declined',
      block: 'blocked',
    };

    connection.status = statusMap[action];
    await connection.save();

    if (io) {
      io.to(`user:${connection.requester.toString()}`).emit('connection:update', {
        id: connection._id.toString(),
        status: connection.status,
        by: actorId,
        updatedAt: connection.updatedAt,
      });
    }

    if (action === 'accept') {
      const accepter = await User.findById(actorId).select('name').lean();
      await notificationService.notifyUser({
        recipientId: connection.requester.toString(),
        type: 'connection_accepted',
        title: 'Connection accepted',
        body: `${accepter?.name || 'A TIET peer'} accepted your connection request.`,
        link: `/messages?user=${actorId}`,
        meta: {
          fromUserId: actorId,
          connectionId: connection._id.toString(),
        },
        io,
        preferenceKey: 'connectionRequests',
      });
    }

    return {
      id: connection._id.toString(),
      requester: connection.requester.toString(),
      recipient: connection.recipient.toString(),
      status: connection.status,
      updatedAt: connection.updatedAt,
    };
  }

  public async getUnreadMessageSummary(myId: string): Promise<{
    unreadCount: number;
    byPeer: Record<string, number>;
  }> {
    const myObjectId = new Types.ObjectId(myId);
    const accepted = await Connection.find({
      status: 'accepted',
      $or: [{ requester: myObjectId }, { recipient: myObjectId }],
    })
      .select('pairKey')
      .lean();

    if (accepted.length === 0) {
      return { unreadCount: 0, byPeer: {} };
    }

    const pairKeys = accepted.map((c) => c.pairKey);
    const agg = await Message.aggregate<{ _id: Types.ObjectId; count: number }>([
      {
        $match: {
          pairKey: { $in: pairKeys },
          sender: { $ne: myObjectId },
          readAt: null,
        },
      },
      {
        $group: {
          _id: '$sender',
          count: { $sum: 1 },
        },
      },
    ]);

    const byPeer: Record<string, number> = {};
    let unreadCount = 0;
    for (const row of agg) {
      const peerId = row._id.toString();
      byPeer[peerId] = row.count;
      unreadCount += row.count;
    }

    return { unreadCount, byPeer };
  }

  public async markConversationRead(
    myId: string,
    otherUserId: string
  ): Promise<{ markedCount: number }> {
    const pairKey = pairKeyOf(myId, otherUserId);
    const res = await Message.updateMany(
      {
        pairKey,
        sender: new Types.ObjectId(otherUserId),
        readAt: null,
      },
      { $set: { readAt: new Date() } }
    );
    await notificationService.markMessageNotificationsRead(myId, otherUserId);
    return { markedCount: res.modifiedCount };
  }

  public async listMyConnections(myId: string): Promise<ConnectionListItemDTO[]> {
    const myObjectId = new Types.ObjectId(myId);

    const [connections, unreadSummary] = await Promise.all([
      Connection.find({
        $or: [
          { requester: myObjectId, status: 'accepted' },
          { recipient: myObjectId, status: { $in: ['accepted', 'pending'] } },
        ],
      })
        .sort({ updatedAt: -1 })
        .populate(
          'requester',
          'name department year profileImage location.zone bio deletedAt isSuspended'
        )
        .populate(
          'recipient',
          'name department year profileImage location.zone bio deletedAt isSuspended'
        )
        .lean(),
      this.getUnreadMessageSummary(myId),
    ]);

    const results: ConnectionListItemDTO[] = [];

    for (const conn of connections) {
      const reqUser = conn.requester as unknown as {
        _id: Types.ObjectId;
        name: string;
        department?: string;
        year?: string;
        profileImage?: { url: string };
        location?: { zone?: Zone | null };
        bio?: string;
        deletedAt?: Date | null;
        isSuspended?: boolean;
      };
      const recUser = conn.recipient as unknown as typeof reqUser;

      if (!reqUser?._id || !recUser?._id) continue;

      const isIncoming = recUser._id.toString() === myId;
      const other = isIncoming ? reqUser : recUser;

      if (other.deletedAt || other.isSuspended) continue;

      const otherId = other._id.toString();
      results.push({
        id: conn._id.toString(),
        status: conn.status,
        direction: isIncoming ? 'incoming' : 'outgoing',
        unreadCount:
          conn.status === 'accepted' ? unreadSummary.byPeer[otherId] || 0 : 0,
        user: {
          id: otherId,
          name: other.name,
          department: other.department || '',
          year: other.year || '',
          avatarUrl: other.profileImage?.url || '',
          zone: other.location?.zone ?? null,
          bio: other.bio || '',
        },
        createdAt: conn.createdAt,
        updatedAt: conn.updatedAt,
      });
    }

    return results;
  }

  public async getMessageHistory(
    myId: string,
    otherUserId: string,
    before?: string
  ): Promise<MessageDTO[]> {
    const pairKey = pairKeyOf(myId, otherUserId);

    const connection = await Connection.findOne({
      pairKey,
      status: 'accepted',
    }).lean();

    if (!connection) {
      throw new AppError(
        'Messaging is only permitted between accepted connections',
        403,
        'CONNECTION_NOT_ACCEPTED'
      );
    }

    const otherUser = await User.findById(otherUserId)
      .select('deletedAt isSuspended')
      .lean();
    if (!otherUser || otherUser.deletedAt || otherUser.isSuspended) {
      throw new AppError('User is unavailable', 403, 'USER_UNAVAILABLE');
    }

    if (!before) {
      await this.markConversationRead(myId, otherUserId);
    }

    const filter: { pairKey: string; createdAt?: { $lt: Date } } = { pairKey };
    if (before) {
      filter.createdAt = { $lt: new Date(before) };
    }

    const messagesDesc = await Message.find(filter)
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return messagesDesc.reverse().map((msg) => {
      const senderStr = msg.sender.toString();
      return {
        id: msg._id.toString(),
        sender: senderStr,
        to: senderStr === myId ? otherUserId : myId,
        body: msg.body,
        createdAt: msg.createdAt,
      };
    });
  }

  public async createSafetyReport(params: {
    reporterId: string;
    reportedUserId: string;
    reason: string;
    messageId?: string;
    ip?: string;
  }) {
    const { reporterId, reportedUserId, reason, messageId, ip } = params;

    if (reporterId === reportedUserId) {
      throw new AppError('You cannot report yourself', 400, 'CANNOT_REPORT_SELF');
    }

    const reportedUser = await User.findById(reportedUserId).select('_id').lean();
    if (!reportedUser) {
      throw new AppError('Reported user not found', 404, 'USER_NOT_FOUND');
    }

    if (messageId) {
      const msg = await Message.findById(messageId).select('_id pairKey').lean();
      if (!msg) {
        throw new AppError('Referenced message not found', 404, 'MESSAGE_NOT_FOUND');
      }
      const expectedPairKey = pairKeyOf(reporterId, reportedUserId);
      if (msg.pairKey !== expectedPairKey) {
        throw new AppError('Cannot report message outside this conversation', 403, 'FORBIDDEN');
      }
    }

    const report = await Report.create({
      reporter: new Types.ObjectId(reporterId),
      reportedUser: new Types.ObjectId(reportedUserId),
      messageId: messageId ? new Types.ObjectId(messageId) : null,
      reason,
    });

    // Audit log without tokens or message bodies
    await createAuditLog({
      action: 'SAFETY_REPORT_CREATED',
      actor: new Types.ObjectId(reporterId),
      targetType: 'User',
      targetId: reportedUserId,
      ip,
      metadata: {
        reportId: report._id.toString(),
        ...(messageId ? { messageId } : {}),
      },
    });

    return {
      id: report._id.toString(),
      status: report.status,
      createdAt: report.createdAt,
    };
  }
}

export const socialService = new SocialService();
