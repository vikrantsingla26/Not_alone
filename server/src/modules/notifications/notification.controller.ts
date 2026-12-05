import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../types/index.js';
import { notificationService } from './notification.service.js';
import { sendSuccess, sendError } from '../../utils/response.js';

export class NotificationController {
  public async list(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      const { page = 1, limit = 25 } = req.query as {
        page?: number;
        limit?: number;
      };
      const result = await notificationService.listMyNotifications(
        req.user._id.toString(),
        Number(page),
        Number(limit)
      );
      sendSuccess(
        res,
        { items: result.items, unreadCount: result.unreadCount },
        undefined,
        200,
        result.meta
      );
    } catch (error) {
      next(error);
    }
  }

  public async markRead(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      const item = await notificationService.markRead(
        req.params.id as string,
        req.user._id.toString()
      );
      sendSuccess(res, item, 'Notification marked as read');
    } catch (error) {
      next(error);
    }
  }

  public async markAllRead(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      const result = await notificationService.markAllRead(req.user._id.toString());
      sendSuccess(res, result, 'All notifications marked as read');
    } catch (error) {
      next(error);
    }
  }
}

export const notificationController = new NotificationController();
