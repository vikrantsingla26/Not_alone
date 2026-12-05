import { Response, NextFunction } from 'express';
import { Server as SocketIOServer } from 'socket.io';
import { AuthenticatedRequest } from '../../types/index.js';
import { eventService } from './event.service.js';
import { sendSuccess, sendError } from '../../utils/response.js';
import { verifyAccessToken } from '../../utils/tokens.js';
import { COOKIE_ACCESS_NAME } from '../../utils/cookies.js';
import { User } from '../users/user.model.js';

const getOptionalViewer = async (
  req: AuthenticatedRequest
): Promise<{ id: string; role: string } | undefined> => {
  if (req.user) {
    return { id: req.user._id.toString(), role: req.user.role };
  }
  let token = req.cookies?.[COOKIE_ACCESS_NAME];
  if (!token && req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (!token) return undefined;
  try {
    const payload = verifyAccessToken(token);
    if (!payload?.userId) return undefined;
    const user = await User.findById(payload.userId)
      .select('_id role isSuspended deletedAt')
      .lean();
    if (!user || user.deletedAt || user.isSuspended) {
      return undefined;
    }
    return { id: user._id.toString(), role: user.role };
  } catch {
    return undefined;
  }
};

export class EventController {
  public async listEvents(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const viewer = await getOptionalViewer(req);
      const events = await eventService.listEvents(
        req.query as Record<string, any>,
        viewer
      );
      sendSuccess(res, events);
    } catch (error) {
      next(error);
    }
  }

  public async getEvent(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const viewer = await getOptionalViewer(req);
      const event = await eventService.getEventById(
        req.params.id as string,
        viewer
      );
      sendSuccess(res, event);
    } catch (error) {
      next(error);
    }
  }

  public async createEvent(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      const created = await eventService.createEvent(
        { id: req.user._id.toString(), role: req.user.role },
        req.body,
        req.ip
      );
      sendSuccess(res, created, 'Event created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  public async updateEvent(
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
      const updated = await eventService.updateEvent(
        req.params.id as string,
        { id: req.user._id.toString(), role: req.user.role },
        req.body,
        req.ip,
        io
      );
      sendSuccess(res, updated, 'Event updated successfully');
    } catch (error) {
      next(error);
    }
  }

  public async deleteEvent(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      await eventService.deleteEvent(
        req.params.id as string,
        { id: req.user._id.toString(), role: req.user.role },
        req.ip
      );
      sendSuccess(res, null, 'Event deleted successfully');
    } catch (error) {
      next(error);
    }
  }

  public async joinEvent(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      const event = await eventService.joinEvent(
        req.params.id as string,
        req.user._id.toString()
      );
      sendSuccess(res, event, 'Joined gathering');
    } catch (error) {
      next(error);
    }
  }

  public async leaveEvent(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      const event = await eventService.leaveEvent(
        req.params.id as string,
        req.user._id.toString()
      );
      sendSuccess(res, event, 'Left gathering');
    } catch (error) {
      next(error);
    }
  }

  public async getAttendees(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      const attendees = await eventService.getEventAttendees(
        req.params.id as string,
        { id: req.user._id.toString(), role: req.user.role }
      );
      sendSuccess(res, attendees);
    } catch (error) {
      next(error);
    }
  }
}

export const eventController = new EventController();
