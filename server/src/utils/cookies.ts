import { Response, CookieOptions } from 'express';
import { env } from '../config/env.js';

export const COOKIE_ACCESS_NAME = 'notalone_access';
export const COOKIE_REFRESH_NAME = 'notalone_refresh';
export const COOKIE_AUTH_STATE_NAME = 'notalone_auth_state';

const isProd = env.NODE_ENV === 'production';
const PUBLIC_SUFFIX_HOSTS = new Set(['onrender.com', 'vercel.app', 'github.io', 'herokuapp.com']);

export const getBaseCookieOptions = (): CookieOptions => {
  const options: CookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
  };

  const cleanRoot = env.ROOT_DOMAIN?.trim().replace(/^\./, '').toLowerCase();
  if (isProd && cleanRoot && cleanRoot !== 'localhost' && !PUBLIC_SUFFIX_HOSTS.has(cleanRoot)) {
    options.domain = `.${cleanRoot}`;
  }

  return options;
};

export const setAuthCookies = (
  res: Response,
  accessToken: string,
  refreshToken: string
): void => {
  const baseOptions = getBaseCookieOptions();

  // Access token cookie (15 mins)
  res.cookie(COOKIE_ACCESS_NAME, accessToken, {
    ...baseOptions,
    maxAge: 15 * 60 * 1000, // 15 mins
    path: '/',
  });

  // Refresh token cookie (7 days) limited to /api/v1/auth
  res.cookie(COOKIE_REFRESH_NAME, refreshToken, {
    ...baseOptions,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: '/api/v1/auth',
  });
};

export const clearAuthCookies = (res: Response): void => {
  const baseOptions = getBaseCookieOptions();

  res.clearCookie(COOKIE_ACCESS_NAME, {
    ...baseOptions,
    path: '/',
  });

  res.clearCookie(COOKIE_REFRESH_NAME, {
    ...baseOptions,
    path: '/api/v1/auth',
  });
};

export const setAuthStateCookie = (
  res: Response,
  state: string,
  nonce: string
): void => {
  const payload = JSON.stringify({ state, nonce });
  res.cookie(COOKIE_AUTH_STATE_NAME, payload, {
    ...getBaseCookieOptions(),
    signed: true,
    maxAge: 10 * 60 * 1000, // 10 minutes
    path: '/api/v1/auth',
  });
};

export const clearAuthStateCookie = (res: Response): void => {
  res.clearCookie(COOKIE_AUTH_STATE_NAME, {
    ...getBaseCookieOptions(),
    signed: true,
    path: '/api/v1/auth',
  });
};
