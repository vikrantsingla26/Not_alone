import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../types/index.js';
import { communityService } from './community.service.js';
import { sendSuccess, sendError } from '../../utils/response.js';
import { verifyAccessToken } from '../../utils/tokens.js';
import { COOKIE_ACCESS_NAME } from '../../utils/cookies.js';
import { User } from '../users/user.model.js';

const getOptionalViewerId = async (
  req: AuthenticatedRequest
): Promise<string | undefined> => {
  if (req.user?._id) {
    return req.user._id.toString();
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
      .select('_id isSuspended deletedAt')
      .lean();
    if (!user || user.deletedAt || user.isSuspended) {
      return undefined;
    }
    return user._id.toString();
  } catch {
    return undefined;
  }
};

export class CommunityController {
  public async listCommunities(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const viewerId = await getOptionalViewerId(req);
      const communities = await communityService.listCommunities(
        req.query as { domain?: string; search?: string },
        viewerId
      );
      sendSuccess(res, communities);
    } catch (error) {
      next(error);
    }
  }

  public async getCommunity(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const viewerId = await getOptionalViewerId(req);
      const community = await communityService.getCommunityById(
        req.params.id as string,
        viewerId
      );
      sendSuccess(res, community);
    } catch (error) {
      next(error);
    }
  }

  public async createCommunity(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      const community = await communityService.createCommunity(
        req.user._id.toString(),
        req.body,
        req.ip
      );
      sendSuccess(res, community, 'Community created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  public async deleteCommunity(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      const result = await communityService.deleteCommunity(
        req.params.id as string,
        req.user._id.toString(),
        req.ip
      );
      sendSuccess(res, result, 'Community removed successfully');
    } catch (error) {
      next(error);
    }
  }

  public async joinCommunity(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      const community = await communityService.joinCommunity(
        req.params.id as string,
        req.user._id.toString()
      );
      sendSuccess(res, community, 'Joined community');
    } catch (error) {
      next(error);
    }
  }

  public async leaveCommunity(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      const community = await communityService.leaveCommunity(
        req.params.id as string,
        req.user._id.toString()
      );
      sendSuccess(res, community, 'Left community');
    } catch (error) {
      next(error);
    }
  }
}

export const communityController = new CommunityController();
