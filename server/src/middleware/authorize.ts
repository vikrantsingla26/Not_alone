import { Response, NextFunction } from 'express';
import { AuthenticatedRequest, UserRole } from '../types/index.js';
import { AppError } from './errorHandler.js';

const ROLE_HIERARCHY: Record<UserRole, number> = {
  student: 1,
  ambassador: 2,
  admin: 3,
  super_admin: 4,
};

export const authorize = (...allowedRoles: UserRole[]) => {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }

    const userRole = req.user.role as UserRole;

    // Direct match or super_admin always allowed
    if (allowedRoles.includes(userRole) || userRole === 'super_admin') {
      return next();
    }

    // Role hierarchy check
    const minRequiredLevel = Math.min(...allowedRoles.map((r) => ROLE_HIERARCHY[r] || 1));
    const userLevel = ROLE_HIERARCHY[userRole] || 1;

    if (userLevel >= minRequiredLevel) {
      return next();
    }

    return next(new AppError('Forbidden: Insufficient privileges', 403, 'FORBIDDEN'));
  };
};
