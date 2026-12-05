import { Response, NextFunction } from 'express';
import { Server as SocketIOServer } from 'socket.io';
import { AuthenticatedRequest } from '../../types/index.js';
import { userService } from './user.service.js';
import { sendSuccess, sendError } from '../../utils/response.js';
import { clearAuthCookies } from '../../utils/cookies.js';

export class UserController {
  public async getMe(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      sendSuccess(res, req.user);
    } catch (error) {
      next(error);
    }
  }

  public async updateMe(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      const updatedUser = await userService.updateProfile(req.user._id.toString(), req.body);
      sendSuccess(res, updatedUser, 'Profile updated successfully');
    } catch (error) {
      next(error);
    }
  }

  public async completeOnboarding(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      const user = await userService.completeOnboarding(req.user._id.toString(), req.body);
      sendSuccess(res, user, 'Onboarding completed successfully');
    } catch (error) {
      next(error);
    }
  }

  public async uploadAvatar(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      if (!req.file) {
        sendError(res, 'BAD_REQUEST', 'Avatar image file is required', 400);
        return;
      }

      const updatedUser = await userService.updateAvatar(
        req.user._id.toString(),
        req.file.buffer,
        req.file.mimetype
      );

      sendSuccess(res, updatedUser, 'Avatar updated successfully');
    } catch (error) {
      next(error);
    }
  }

  public async updatePrivacy(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      const updatedUser = await userService.updatePrivacySettings(req.user._id.toString(), req.body);
      sendSuccess(res, updatedUser, 'Privacy settings updated successfully');
    } catch (error) {
      next(error);
    }
  }

  public async updateNotificationPrefs(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      const updatedUser = await userService.updateNotificationPrefs(
        req.user._id.toString(),
        req.body
      );
      sendSuccess(res, updatedUser, 'Notification preferences updated successfully');
    } catch (error) {
      next(error);
    }
  }

  public async deleteMe(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      await userService.deleteAccount(req.user._id.toString(), req.ip);
      const io = req.app.get('io') as SocketIOServer | undefined;
      if (io) {
        io.in(`user:${req.user._id.toString()}`).disconnectSockets(true);
      }
      clearAuthCookies(res);
      sendSuccess(res, null, 'Account deleted and personal data anonymized successfully');
    } catch (error) {
      next(error);
    }
  }

  public async getUserById(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const id = req.params.id as string;
      const profile = await userService.getPublicProfile(id, req.user?._id?.toString());
      sendSuccess(res, profile);
    } catch (error) {
      next(error);
    }
  }
}

export const userController = new UserController();
