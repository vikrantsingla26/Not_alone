import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types/index.js';
import { verifyAccessToken } from '../utils/tokens.js';
import { COOKIE_ACCESS_NAME } from '../utils/cookies.js';
import { User } from '../modules/users/user.model.js';
import { AppError } from './errorHandler.js';

export const authenticate = async (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // 1. Extract token from httpOnly cookie or Authorization header
    let token = req.cookies?.[COOKIE_ACCESS_NAME];

    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      throw new AppError('Authentication required', 401, 'UNAUTHORIZED');
    }

    // 2. Verify token
    let payload;
    try {
      payload = verifyAccessToken(token);
    } catch {
      throw new AppError('Invalid or expired authentication token', 401, 'TOKEN_EXPIRED');
    }

    // 3. Load user
    const user = await User.findById(payload.userId);
    if (!user) {
      throw new AppError('User not found or deleted', 401, 'USER_NOT_FOUND');
    }

    // 4. Check suspension & deletion
    if (user.isSuspended) {
      throw new AppError('Your account has been suspended. Please contact support.', 403, 'ACCOUNT_SUSPENDED');
    }

    if (user.deletedAt) {
      throw new AppError('This account has been deleted', 401, 'ACCOUNT_DELETED');
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};
