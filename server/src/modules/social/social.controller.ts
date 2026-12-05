import { Response, NextFunction } from 'express';
import { Server as SocketIOServer } from 'socket.io';
import { AuthenticatedRequest } from '../../types/index.js';
import { socialService } from './social.service.js';
import { sendSuccess, sendError } from '../../utils/response.js';

export class SocialController {
  public async updateMyLocation(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      const userId = req.user._id.toString();
      const updatedUser = await socialService.updateMyZone(userId, req.body.zone);

      const io = req.app.get('io') as SocketIOServer | undefined;
      if (io) {
        const sockets = await io.in(`user:${userId}`).fetchSockets();
        for (const s of sockets) {
          for (const room of s.rooms) {
            if (room.startsWith('zone:')) s.leave(room);
          }
          s.join(`zone:${req.body.zone}`);
        }
      }

      sendSuccess(res, updatedUser, 'Hostel zone updated successfully');
    } catch (error) {
      next(error);
    }
  }

  public async getNearby(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      const peers = await socialService.getNearbyUsers(req.user);
      sendSuccess(res, peers);
    } catch (error) {
      next(error);
    }
  }

  public async createConnection(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      const io = req.app.get('io') as SocketIOServer | undefined;
      const connection = await socialService.createConnectionRequest(
        req.user,
        req.body.to,
        io
      );
      sendSuccess(res, connection, 'Connection request sent', 201);
    } catch (error) {
      next(error);
    }
  }

  public async respondToConnection(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      const io = req.app.get('io') as SocketIOServer | undefined;
      const connection = await socialService.respondToConnection(
        req.params.id as string,
        req.user._id.toString(),
        req.body.action,
        io
      );
      sendSuccess(res, connection, 'Connection updated');
    } catch (error) {
      next(error);
    }
  }

  public async listConnections(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      const connections = await socialService.listMyConnections(
        req.user._id.toString()
      );
      sendSuccess(res, connections);
    } catch (error) {
      next(error);
    }
  }

  public async getMessages(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      const messages = await socialService.getMessageHistory(
        req.user._id.toString(),
        req.params.userId as string,
        req.query.before as string | undefined
      );
      sendSuccess(res, messages);
    } catch (error) {
      next(error);
    }
  }

  public async getUnreadCounts(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      const summary = await socialService.getUnreadMessageSummary(
        req.user._id.toString()
      );
      sendSuccess(res, summary);
    } catch (error) {
      next(error);
    }
  }

  public async markConversationRead(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      const result = await socialService.markConversationRead(
        req.user._id.toString(),
        req.params.userId as string
      );
      sendSuccess(res, result, 'Messages marked as read');
    } catch (error) {
      next(error);
    }
  }

  public async createReport(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      const report = await socialService.createSafetyReport({
        reporterId: req.user._id.toString(),
        reportedUserId: req.body.reportedUserId,
        reason: req.body.reason,
        messageId: req.body.messageId,
        ip: req.ip,
      });
      sendSuccess(res, report, 'Safety report submitted', 201);
    } catch (error) {
      next(error);
    }
  }
}

export const socialController = new SocialController();
