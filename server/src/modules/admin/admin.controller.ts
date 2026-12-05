import { Response, NextFunction } from 'express';
import { Server as SocketIOServer } from 'socket.io';
import { AuthenticatedRequest } from '../../types/index.js';
import { adminService } from './admin.service.js';
import { contactService } from '../contact/contact.service.js';
import { sendSuccess, sendError } from '../../utils/response.js';

export class AdminController {
  public async getStats(
    _req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const stats = await adminService.getStats();
      sendSuccess(res, stats);
    } catch (error) {
      next(error);
    }
  }

  public async listUsers(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await adminService.listUsers(req.query as any);
      sendSuccess(res, result.items, undefined, 200, result.meta);
    } catch (error) {
      next(error);
    }
  }

  public async suspendUser(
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
      const result = await adminService.suspendUser(
        req.params.id as string,
        req.user._id.toString(),
        req.body.reason,
        io,
        req.ip
      );
      sendSuccess(res, result, 'User suspended');
    } catch (error) {
      next(error);
    }
  }

  public async unsuspendUser(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      const result = await adminService.unsuspendUser(
        req.params.id as string,
        req.user._id.toString(),
        req.body.reason,
        req.ip
      );
      sendSuccess(res, result, 'User unsuspended');
    } catch (error) {
      next(error);
    }
  }

  public async updateUserRole(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      const result = await adminService.updateUserRole(
        req.params.id as string,
        req.user._id.toString(),
        req.body.role,
        req.ip
      );
      sendSuccess(res, result, 'User role updated');
    } catch (error) {
      next(error);
    }
  }

  public async updateCommunityRole(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      const result = await adminService.updateCommunityRole(
        req.params.id as string,
        req.user._id.toString(),
        req.body.canCreateCommunity,
        req.ip
      );
      sendSuccess(res, result, 'Community creator role updated');
    } catch (error) {
      next(error);
    }
  }

  public async listReports(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await adminService.listReports(req.query as any);
      sendSuccess(res, result.items, undefined, 200, result.meta);
    } catch (error) {
      next(error);
    }
  }

  public async updateReport(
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
      const result = await adminService.updateReport(
        req.params.id as string,
        req.user._id.toString(),
        req.body,
        io,
        req.ip
      );
      sendSuccess(res, result, 'Report updated');
    } catch (error) {
      next(error);
    }
  }

  public async createAnnouncement(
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
      const result = await adminService.createAnnouncement(
        req.user._id.toString(),
        req.body,
        io,
        req.ip
      );
      sendSuccess(res, result, 'Announcement broadcast sent', 201);
    } catch (error) {
      next(error);
    }
  }

  public async listAnnouncements(
    _req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const items = await adminService.listAnnouncements();
      sendSuccess(res, items);
    } catch (error) {
      next(error);
    }
  }

  public async listAuditLogs(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await adminService.listAuditLogs(req.query as any);
      sendSuccess(res, result.items, undefined, 200, result.meta);
    } catch (error) {
      next(error);
    }
  }

  public async listContactMessages(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await contactService.listAdminMessages(req.query as any);
      sendSuccess(
        res,
        { items: result.items, openCount: result.openCount },
        undefined,
        200,
        result.meta
      );
    } catch (error) {
      next(error);
    }
  }

  public async updateContactMessage(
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
      const updated = await contactService.updateAdminMessage(
        req.params.id as string,
        req.user._id.toString(),
        req.body,
        io,
        req.ip
      );
      sendSuccess(res, updated, 'Support message updated');
    } catch (error) {
      next(error);
    }
  }
}

export const adminController = new AdminController();
