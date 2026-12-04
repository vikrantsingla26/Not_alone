import { Request, Response, NextFunction } from 'express';
import { authService } from './auth.service.js';
import {
  setAuthStateCookie,
  clearAuthStateCookie,
  setAuthCookies,
  clearAuthCookies,
  COOKIE_AUTH_STATE_NAME,
  COOKIE_REFRESH_NAME,
} from '../../utils/cookies.js';
import { sendSuccess, sendError } from '../../utils/response.js';
import { env } from '../../config/env.js';
import { AuthenticatedRequest } from '../../types/index.js';
import { AppError } from '../../middleware/errorHandler.js';
import { GoogleAuthStateCookie } from './auth.types.js';

export class AuthController {
  public initiateGoogleAuth(req: Request, res: Response): void {
    const { url, stateCookie } = authService.generateGoogleAuthUrl();
    console.log('[DEBUG AUTH] initiateGoogleAuth host:', req.headers.host, 'state:', stateCookie.state);
    setAuthStateCookie(res, stateCookie.state, stateCookie.nonce);
    res.redirect(url);
  }

  public async handleGoogleCallback(
    req: Request,
    res: Response,
    _next: NextFunction
  ): Promise<void> {
    const { code, state, error } = req.query as {
      code?: string;
      state?: string;
      error?: string;
    };

    console.log('[DEBUG AUTH] Callback received query:', req.query);
    console.log('[DEBUG AUTH] Callback signedCookies:', req.signedCookies);
    console.log('[DEBUG AUTH] Callback raw cookies:', req.cookies);

    if (error) {
      console.warn('[DEBUG AUTH] Google returned error:', error);
      clearAuthStateCookie(res);
      res.redirect(`${env.FRONTEND_URL}/login?error=cancelled`);
      return;
    }

    let storedStateCookie: GoogleAuthStateCookie | undefined;
    if (req.signedCookies && req.signedCookies[COOKIE_AUTH_STATE_NAME]) {
      try {
        storedStateCookie = JSON.parse(req.signedCookies[COOKIE_AUTH_STATE_NAME]);
      } catch {
        storedStateCookie = undefined;
      }
    }

    try {
      const result = await authService.handleGoogleCallback({
        code,
        state,
        storedStateCookie,
        ip: req.ip,
        userAgent: req.headers['user-agent'],
      });

      clearAuthStateCookie(res);
      setAuthCookies(res, result.accessToken, result.refreshToken);
      res.redirect(result.redirectUrl);
    } catch (err) {
      console.error('[DEBUG AUTH] Callback threw error:', err);
      clearAuthStateCookie(res);
      clearAuthCookies(res);

      if (err instanceof AppError) {
        if (err.code === 'INVALID_DOMAIN') {
          res.redirect(`${env.FRONTEND_URL}/login?error=domain`);
          return;
        }
        if (err.code === 'ACCOUNT_SUSPENDED') {
          res.redirect(`${env.FRONTEND_URL}/login?error=suspended`);
          return;
        }
      }

      res.redirect(`${env.FRONTEND_URL}/login?error=cancelled`);
    }
  }

  public async refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const refreshToken =
        req.cookies?.[COOKIE_REFRESH_NAME] ||
        (req.headers['x-refresh-token'] as string | undefined);

      if (!refreshToken) {
        clearAuthCookies(res);
        sendError(res, 'UNAUTHORIZED', 'Missing refresh token', 401);
        return;
      }

      const { accessToken, newRefreshToken } = await authService.refreshSession(
        refreshToken,
        req.headers['user-agent'],
        req.ip
      );

      setAuthCookies(res, accessToken, newRefreshToken);
      sendSuccess(res, null, 'Session refreshed');
    } catch (error) {
      clearAuthCookies(res);
      next(error);
    }
  }

  public async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const refreshToken = req.cookies?.[COOKIE_REFRESH_NAME];
      if (refreshToken) {
        await authService.logout(refreshToken);
      }
      clearAuthCookies(res);
      sendSuccess(res, null, 'Logged out successfully');
    } catch (error) {
      next(error);
    }
  }

  public async logoutAll(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user) {
        sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);
        return;
      }
      await authService.logoutAll(req.user._id.toString());
      clearAuthCookies(res);
      sendSuccess(res, null, 'All sessions logged out successfully');
    } catch (error) {
      next(error);
    }
  }
}

export const authController = new AuthController();
