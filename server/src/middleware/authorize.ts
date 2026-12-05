import { Response, NextFunction } from 'express';
import { AuthenticatedRequest, UserRole } from '../types/index.js';
import { AppError } from './errorHandler.js';
import { User } from '../modules/users/user.model.js';
import { createAuditLog } from '../modules/audit/audit.model.js';

const ROLE_HIERARCHY: Record<UserRole, number> = {
  student: 1,
  ambassador: 2,
  admin: 3,
};

export const requireRole = (...allowedRoles: UserRole[]) => {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }

    const userRole = req.user.role as UserRole;

    if (allowedRoles.includes(userRole) || userRole === 'admin') {
      return next();
    }

    const minRequiredLevel = Math.min(...allowedRoles.map((r) => ROLE_HIERARCHY[r] || 1));
    const userLevel = ROLE_HIERARCHY[userRole] || 1;

    if (userLevel >= minRequiredLevel) {
      return next();
    }

    return next(new AppError('Forbidden: Insufficient privileges', 403, 'FORBIDDEN'));
  };
};

export const authorize = requireRole;

/**
 * Strictly reloads the user from MongoDB on every admin request (never trusts JWT role alone),
 * verifies role === 'admin', active, and not deleted/suspended, and audit-logs denied attempts.
 */
export const requireAdmin = async (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user?._id) {
      await createAuditLog({
        action: 'ADMIN_ACCESS_DENIED',
        ip: req.ip,
        metadata: { path: req.originalUrl, method: req.method, reason: 'UNAUTHENTICATED' },
      });
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }

    const freshUser = await User.findById(req.user._id);

    if (
      !freshUser ||
      freshUser.deletedAt ||
      freshUser.isSuspended ||
      freshUser.role !== 'admin'
    ) {
      await createAuditLog({
        action: 'ADMIN_ACCESS_DENIED',
        actor: req.user._id,
        ip: req.ip,
        metadata: {
          path: req.originalUrl,
          method: req.method,
          role: freshUser?.role || 'unknown',
          suspended: Boolean(freshUser?.isSuspended),
        },
      });
      return next(new AppError('Forbidden: Admin access required', 403, 'FORBIDDEN'));
    }

    req.user = freshUser;
    return next();
  } catch (err) {
    return next(err);
  }
};

/**
 * Reloads user from MongoDB and requires either admin role OR explicit
 * community creation permission granted by an admin.
 */
export const requireCommunityCreator = async (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user?._id) {
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }

    const freshUser = await User.findById(req.user._id);
    if (!freshUser || freshUser.deletedAt || freshUser.isSuspended) {
      return next(new AppError('Account inactive or suspended', 403, 'FORBIDDEN'));
    }

    if (freshUser.role !== 'admin' && !freshUser.canCreateCommunity) {
      await createAuditLog({
        action: 'COMMUNITY_CREATE_DENIED',
        actor: freshUser._id,
        ip: req.ip,
        metadata: {
          path: req.originalUrl,
          role: freshUser.role,
        },
      });
      return next(
        new AppError(
          'Forbidden: Community creation permission required from an admin',
          403,
          'FORBIDDEN'
        )
      );
    }

    req.user = freshUser;
    return next();
  } catch (err) {
    return next(err);
  }
};
