import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../app.js';
import { User } from '../users/user.model.js';
import { RefreshTokenSession } from './refreshToken.model.js';
import { authService } from './auth.service.js';
import { COOKIE_REFRESH_NAME } from '../../utils/cookies.js';
import { signAccessToken } from '../../utils/tokens.js';

describe('Auth Module Integration Tests', () => {
  const app = createApp();

  beforeEach(async () => {
    await User.deleteMany({});
    await RefreshTokenSession.deleteMany({});
  });

  describe('Google Auth Callback Domain & Security Checks', () => {
    it('should reject callback when state does not match', async () => {
      await expect(
        authService.handleGoogleCallback({
          state: 'state_from_url',
          storedStateCookie: { state: 'different_state', nonce: 'nonce123' },
          mockPayload: {
            sub: 'google_123',
            email: 'student@thapar.edu',
            email_verified: true,
          },
        })
      ).rejects.toThrow('State parameter mismatch');
    });

    it('should reject unverified Google emails', async () => {
      await expect(
        authService.handleGoogleCallback({
          state: 'valid_state',
          storedStateCookie: { state: 'valid_state', nonce: 'nonce123' },
          mockPayload: {
            sub: 'google_123',
            email: 'student@thapar.edu',
            email_verified: false,
          },
        })
      ).rejects.toThrow('Email must be verified by Google');
    });

    it('should reject email outside ALLOWED_EMAIL_DOMAINS and extra allowlist', async () => {
      await expect(
        authService.handleGoogleCallback({
          state: 'valid_state',
          storedStateCookie: { state: 'valid_state', nonce: 'nonce123' },
          mockPayload: {
            sub: 'google_123',
            email: 'random@gmail.com',
            email_verified: true,
          },
        })
      ).rejects.toThrow('Access restricted to verified college email domain');
    });

    it('should create new student user with onboardingCompleted=false on first login', async () => {
      const result = await authService.handleGoogleCallback({
        state: 'valid_state',
        storedStateCookie: { state: 'valid_state', nonce: 'nonce123' },
        mockPayload: {
          sub: 'google_sub_100',
          email: 'raghav@thapar.edu',
          email_verified: true,
          name: 'Raghav Gupta',
          picture: 'https://example.com/avatar.jpg',
        },
      });

      expect(result.accessToken).toBeDefined();
      expect(result.refreshToken).toBeDefined();
      expect(result.redirectUrl).toContain('/onboarding');

      const user = await User.findOne({ email: 'raghav@thapar.edu' });
      expect(user).toBeDefined();
      expect(user?.role).toBe('student');
      expect(user?.onboardingCompleted).toBe(false);
      expect(user?.googleId).toBe('google_sub_100');
    });

    it('should link pre-provisioned user by email when googleId is unset', async () => {
      const preProvisioned = await User.create({
        name: 'Pre Ambassador',
        email: 'ambassador@thapar.edu',
        role: 'ambassador',
        onboardingCompleted: true,
      });

      const result = await authService.handleGoogleCallback({
        state: 'valid_state',
        storedStateCookie: { state: 'valid_state', nonce: 'nonce123' },
        mockPayload: {
          sub: 'google_sub_ambassador',
          email: 'ambassador@thapar.edu',
          email_verified: true,
          name: 'Pre Ambassador Google',
        },
      });

      expect(result.redirectUrl).toContain('/dashboard');

      const updated = await User.findById(preProvisioned._id);
      expect(updated?.googleId).toBe('google_sub_ambassador');
      expect(updated?.role).toBe('ambassador');
    });

    it('should block suspended user from logging in', async () => {
      await User.create({
        name: 'Suspended Student',
        email: 'suspended@thapar.edu',
        googleId: 'google_sub_suspended',
        isSuspended: true,
      });

      await expect(
        authService.handleGoogleCallback({
          state: 'valid_state',
          storedStateCookie: { state: 'valid_state', nonce: 'nonce123' },
          mockPayload: {
            sub: 'google_sub_suspended',
            email: 'suspended@thapar.edu',
            email_verified: true,
          },
        })
      ).rejects.toThrow('Your account has been suspended');
    });
  });

  describe('Refresh Token Rotation & Reuse Detection', () => {
    it('should rotate refresh token and provide new access token', async () => {
      await User.create({
        name: 'Test Student',
        email: 'test@thapar.edu',
        role: 'student',
      });

      const loginResult = await authService.handleGoogleCallback({
        state: 'valid_state',
        storedStateCookie: { state: 'valid_state', nonce: 'nonce123' },
        mockPayload: {
          sub: 'google_sub_refresh_test',
          email: 'test@thapar.edu',
          email_verified: true,
        },
      });

      const refreshResponse = await request(app)
        .post('/api/v1/auth/refresh')
        .set('Cookie', [`${COOKIE_REFRESH_NAME}=${loginResult.refreshToken}`])
        .set('X-Requested-With', 'XMLHttpRequest');

      expect(refreshResponse.status).toBe(200);
      expect(refreshResponse.body.success).toBe(true);

      const cookies = refreshResponse.headers['set-cookie'] as unknown as string[];
      expect(cookies.some((c) => c.includes('notalone_access='))).toBe(true);
      expect(cookies.some((c) => c.includes('notalone_refresh='))).toBe(true);
    });

    it('should revoke entire token family when revoked refresh token is reused', async () => {
      await User.create({
        name: 'Test Student',
        email: 'reuse@thapar.edu',
        role: 'student',
      });

      const loginResult = await authService.handleGoogleCallback({
        state: 'valid_state',
        storedStateCookie: { state: 'valid_state', nonce: 'nonce123' },
        mockPayload: {
          sub: 'google_sub_reuse_test',
          email: 'reuse@thapar.edu',
          email_verified: true,
        },
      });

      // First refresh: consumes loginResult.refreshToken and rotates it
      const firstRefresh = await request(app)
        .post('/api/v1/auth/refresh')
        .set('Cookie', [`${COOKIE_REFRESH_NAME}=${loginResult.refreshToken}`])
        .set('X-Requested-With', 'XMLHttpRequest');

      expect(firstRefresh.status).toBe(200);

      // Malicious or stale reuse of the already-rotated token:
      const reuseAttempt = await request(app)
        .post('/api/v1/auth/refresh')
        .set('Cookie', [`${COOKIE_REFRESH_NAME}=${loginResult.refreshToken}`])
        .set('X-Requested-With', 'XMLHttpRequest');

      expect(reuseAttempt.status).toBe(401);
      expect(reuseAttempt.body.error.code).toBe('TOKEN_REUSE_DETECTED');

      // Verify all sessions in that family are now revoked
      const activeSessions = await RefreshTokenSession.find({ revokedAt: null });
      expect(activeSessions.length).toBe(0);
    });

    it('should revoke all user sessions on POST /auth/logout-all', async () => {
      const user = await User.create({
        name: 'Multi Session Student',
        email: 'multisession@thapar.edu',
        role: 'student',
      });

      const token = signAccessToken({ userId: user._id.toString(), role: user.role });

      // Create two sessions for this user
      await RefreshTokenSession.create({
        user: user._id,
        familyId: 'family_1',
        hashedToken: 'hash_1',
        expiresAt: new Date(Date.now() + 100000),
      });

      await RefreshTokenSession.create({
        user: user._id,
        familyId: 'family_2',
        hashedToken: 'hash_2',
        expiresAt: new Date(Date.now() + 100000),
      });

      const response = await request(app)
        .post('/api/v1/auth/logout-all')
        .set('Authorization', `Bearer ${token}`)
        .set('X-Requested-With', 'XMLHttpRequest');

      expect(response.status).toBe(200);

      const active = await RefreshTokenSession.find({ user: user._id, revokedAt: null });
      expect(active.length).toBe(0);
    });
  });
});
