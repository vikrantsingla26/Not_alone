import http from 'http';
import { Express } from 'express';
import { Server as SocketIOServer, Socket } from 'socket.io';
import cookie from 'cookie';
import { z } from 'zod';
import { env } from './config/env.js';
import { verifyAccessToken } from './utils/tokens.js';
import { COOKIE_ACCESS_NAME } from './utils/cookies.js';
import { User } from './modules/users/user.model.js';
import { Connection, pairKeyOf } from './modules/social/connection.model.js';
import { Message } from './modules/social/message.model.js';
import { notificationService } from './modules/notifications/notification.service.js';

const messageSendSchema = z.object({
  to: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid recipient ID'),
  body: z
    .string()
    .trim()
    .min(1, 'Message cannot be empty')
    .max(1000, 'Message cannot exceed 1000 characters'),
});

// Per-user sliding window rate limiter: 10 messages per 10 seconds
const MESSAGE_WINDOW_MS = 10_000;
const MESSAGE_MAX_IN_WINDOW = 10;
const userMessageTimestamps = new Map<string, number[]>();

const checkMessageRateLimit = (userId: string): boolean => {
  const now = Date.now();

  // Periodically prune expired keys so idle users cannot accumulate memory
  if (userMessageTimestamps.size > 1000) {
    for (const [uid, list] of userMessageTimestamps.entries()) {
      const active = list.filter((ts) => now - ts < MESSAGE_WINDOW_MS);
      if (active.length === 0) userMessageTimestamps.delete(uid);
      else userMessageTimestamps.set(uid, active);
    }
  }

  const timestamps = userMessageTimestamps.get(userId) || [];
  const recent = timestamps.filter((ts) => now - ts < MESSAGE_WINDOW_MS);

  if (recent.length >= MESSAGE_MAX_IN_WINDOW) {
    userMessageTimestamps.set(userId, recent);
    return false;
  }

  recent.push(now);
  userMessageTimestamps.set(userId, recent);
  return true;
};

export interface MessageAck {
  ok: boolean;
  error?: string;
  message?: {
    id: string;
    sender: string;
    to: string;
    body: string;
    createdAt: string;
  };
}

export const initSocket = (
  httpServer: http.Server,
  app: Express
): SocketIOServer => {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.FRONTEND_URL,
      credentials: true,
    },
    pingTimeout: 60000,
  });

  app.set('io', io);

  // Authenticate every socket handshake via notalone_access httpOnly cookie
  io.use(async (socket: Socket, next) => {
    try {
      const rawCookie = socket.handshake.headers.cookie || '';
      const parsed = cookie.parse(rawCookie);
      const token = parsed[COOKIE_ACCESS_NAME];

      if (!token) {
        return next(new Error('UNAUTHORIZED'));
      }

      let payload;
      try {
        payload = verifyAccessToken(token);
      } catch {
        return next(new Error('TOKEN_EXPIRED'));
      }

      if (!payload?.userId) {
        return next(new Error('UNAUTHORIZED'));
      }

      const user = await User.findById(payload.userId)
        .select('_id role isSuspended deletedAt location')
        .lean();

      if (!user || user.deletedAt || user.isSuspended) {
        return next(new Error('UNAUTHORIZED'));
      }

      socket.data.userId = user._id.toString();
      socket.data.role = user.role;
      socket.data.zone = user.location?.zone || null;
      return next();
    } catch {
      return next(new Error('UNAUTHORIZED'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const userId = socket.data.userId as string;
    const zone = socket.data.zone as string | null;

    socket.join(`user:${userId}`);
    if (zone) {
      socket.join(`zone:${zone}`);
    }

    socket.on(
      'message:send',
      async (rawPayload: unknown, ack?: (response: MessageAck) => void) => {
        const respond = (response: MessageAck) => {
          if (typeof ack === 'function') {
            ack(response);
          }
        };

        try {
          const parsed = messageSendSchema.safeParse(rawPayload);
          if (!parsed.success) {
            respond({
              ok: false,
              error: parsed.error.issues[0]?.message || 'Invalid message payload',
            });
            return;
          }

          const { to, body } = parsed.data;

          if (to === userId) {
            respond({ ok: false, error: 'Cannot send a message to yourself' });
            return;
          }

          if (!checkMessageRateLimit(userId)) {
            respond({
              ok: false,
              error: 'You are sending messages too quickly. Please wait a moment.',
            });
            return;
          }

          // Re-check sender isn't suspended before allowing message
          const senderDoc = await User.findById(userId)
            .select('_id name isSuspended deletedAt')
            .lean();
          if (!senderDoc || senderDoc.deletedAt || senderDoc.isSuspended) {
            respond({ ok: false, error: 'Account is unavailable.' });
            socket.disconnect(true);
            return;
          }

          // Verify accepted connection on EVERY message send
          const pairKey = pairKeyOf(userId, to);
          const connection = await Connection.findOne({
            pairKey,
            status: 'accepted',
          }).lean();

          if (!connection) {
            respond({
              ok: false,
              error: 'Messages can only be sent between accepted connections.',
            });
            return;
          }

          const recipient = await User.findById(to)
            .select('_id isSuspended deletedAt')
            .lean();

          if (!recipient || recipient.deletedAt || recipient.isSuspended) {
            respond({ ok: false, error: 'Recipient is unavailable.' });
            return;
          }

          const saved = await Message.create({
            pairKey,
            sender: userId,
            recipient: to,
            body,
          });

          const messagePayload = {
            id: saved._id.toString(),
            sender: userId,
            to,
            body: saved.body,
            createdAt: saved.createdAt.toISOString(),
          };

          io.to(`user:${userId}`).to(`user:${to}`).emit('message:new', messagePayload);

          await notificationService.notifyUser({
            recipientId: to,
            type: 'new_message',
            title: `Message from ${senderDoc.name}`,
            body: saved.body.length > 90 ? `${saved.body.slice(0, 87)}...` : saved.body,
            link: `/messages?user=${userId}`,
            meta: { fromUserId: userId },
            io,
            preferenceKey: 'chatMessages',
          });

          respond({ ok: true, message: messagePayload });
        } catch (err) {
          console.error('Socket message:send error:', err);
          respond({ ok: false, error: 'Failed to send message' });
        }
      }
    );
  });

  return io;
};
