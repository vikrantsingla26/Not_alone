import { OAuth2Client } from 'google-auth-library';
import { env } from '../../config/env.js';
import { User, IUserDocument } from '../users/user.model.js';
import { RefreshTokenSession } from './refreshToken.model.js';
import { createAuditLog } from '../audit/audit.model.js';
import {
  generateSecureToken,
  generateFamilyId,
  hashToken,
  signAccessToken,
} from '../../utils/tokens.js';
import { AppError } from '../../middleware/errorHandler.js';
import { GoogleTokenPayload, GoogleAuthStateCookie, AuthSuccessResult } from './auth.types.js';

export class AuthService {
  private oauth2Client: OAuth2Client;

  constructor(oauth2Client?: OAuth2Client) {
    this.oauth2Client =
      oauth2Client ||
      new OAuth2Client(
        env.GOOGLE_CLIENT_ID,
        env.GOOGLE_CLIENT_SECRET,
        env.GOOGLE_REDIRECT_URI
      );
  }

  /**
   * Generates Google OAuth redirect URL and state/nonce pair
   */
  public generateGoogleAuthUrl(): { url: string; stateCookie: GoogleAuthStateCookie } {
    const state = generateSecureToken(24);
    const nonce = generateSecureToken(24);

    const defaultDomain = env.ALLOWED_EMAIL_DOMAINS[0] || 'thapar.edu';

    const url = this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: ['openid', 'email', 'profile'],
      state,
      nonce,
      prompt: 'select_account',
      hd: defaultDomain, // UX hint only, server strictly validates in callback
    });

    return {
      url,
      stateCookie: { state, nonce },
    };
  }

  /**
   * Validates Google callback and exchanges code for user session
   */
  public async handleGoogleCallback(params: {
    code?: string;
    state?: string;
    storedStateCookie?: GoogleAuthStateCookie;
    mockPayload?: GoogleTokenPayload; // For automated tests
    ip?: string;
    userAgent?: string;
  }): Promise<AuthSuccessResult> {
    const { code, state, storedStateCookie, mockPayload, ip, userAgent } = params;

    // 1. Validate State
    if (!state || !storedStateCookie || state !== storedStateCookie.state) {
      await createAuditLog({
        action: 'AUTH_STATE_MISMATCH',
        ip,
        metadata: { stateReceived: state },
      });
      throw new AppError('State parameter mismatch or expired session', 400, 'STATE_MISMATCH');
    }

    // 2. Exchange code or use mockPayload (for testing)
    let payload: GoogleTokenPayload;

    if (mockPayload) {
      payload = mockPayload;
    } else {
      if (!code) {
        throw new AppError('Missing authorization code', 400, 'MISSING_CODE');
      }

      let tokens: { id_token?: string | null; access_token?: string | null; refresh_token?: string | null } | undefined;

      try {
        const body = new URLSearchParams({
          code,
          client_id: env.GOOGLE_CLIENT_ID,
          client_secret: env.GOOGLE_CLIENT_SECRET,
          redirect_uri: env.GOOGLE_REDIRECT_URI,
          grant_type: 'authorization_code',
        });

        const res = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: body.toString(),
        });

        const data = (await res.json()) as {
          id_token?: string;
          access_token?: string;
          refresh_token?: string;
          error?: string;
          error_description?: string;
        };

        if (data.id_token) {
          tokens = data;
        } else {
          console.error('[Google OAuth] Token exchange returned error:', data);
          throw new AppError(data.error_description || data.error || 'Token exchange failed', 400, 'INVALID_TOKEN');
        }
      } catch (fetchErr) {
        if (fetchErr instanceof AppError) {
          throw fetchErr;
        }
        console.warn('[Google OAuth] Native fetch failed, trying oauth2Client fallback:', fetchErr);
        const tokenRes = await this.oauth2Client.getToken(code);
        tokens = tokenRes.tokens;
      }

      if (!tokens?.id_token) {
        throw new AppError('No ID token received from Google', 400, 'INVALID_TOKEN');
      }

      const ticket = await this.oauth2Client.verifyIdToken({
        idToken: tokens.id_token,
        audience: env.GOOGLE_CLIENT_ID,
      });

      const googlePayload = ticket.getPayload();
      if (!googlePayload) {
        throw new AppError('Failed to parse Google ID token payload', 400, 'INVALID_PAYLOAD');
      }

      payload = {
        sub: googlePayload.sub,
        email: googlePayload.email || '',
        email_verified: Boolean(googlePayload.email_verified),
        name: googlePayload.name,
        picture: googlePayload.picture,
        hd: googlePayload.hd,
        nonce: (googlePayload as { nonce?: string }).nonce,
      };
    }

    // 3. Enforce OIDC Nonce verification (strict on live Google OAuth responses)
    if (!mockPayload) {
      if (!payload.nonce || !storedStateCookie.nonce || payload.nonce !== storedStateCookie.nonce) {
        await createAuditLog({
          action: 'AUTH_NONCE_MISMATCH',
          ip,
          metadata: { email: payload.email },
        });
        throw new AppError('Nonce mismatch', 400, 'NONCE_MISMATCH');
      }
    } else if (payload.nonce && storedStateCookie.nonce && payload.nonce !== storedStateCookie.nonce) {
      await createAuditLog({
        action: 'AUTH_NONCE_MISMATCH',
        ip,
        metadata: { email: payload.email },
      });
      throw new AppError('Nonce mismatch', 400, 'NONCE_MISMATCH');
    }

    // 4. Require email_verified === true
    if (!payload.email_verified) {
      await createAuditLog({
        action: 'AUTH_UNVERIFIED_EMAIL',
        ip,
        metadata: { email: payload.email },
      });
      throw new AppError('Email must be verified by Google', 403, 'EMAIL_NOT_VERIFIED');
    }

    // 5. Domain enforcement
    const email = payload.email.trim().toLowerCase();
    const emailDomain = email.split('@')[1];
    const isDomainAllowed = env.ALLOWED_EMAIL_DOMAINS.includes(emailDomain);
    const isExtraAllowed = env.ALLOWED_EXTRA_EMAILS.includes(email);

    let domainValid = false;
    if (env.REQUIRE_HD) {
      const hdMatches = payload.hd && env.ALLOWED_EMAIL_DOMAINS.includes(payload.hd.toLowerCase());
      domainValid = (Boolean(hdMatches) && isDomainAllowed) || isExtraAllowed;
    } else {
      domainValid = isDomainAllowed || isExtraAllowed;
    }

    if (!domainValid) {
      await createAuditLog({
        action: 'AUTH_DOMAIN_REJECTED',
        ip,
        metadata: { email, emailDomain, hd: payload.hd },
      });
      throw new AppError('Access restricted to verified college email domain', 403, 'INVALID_DOMAIN');
    }

    // 6. User resolution
    let user: IUserDocument | null = await User.findOne({ googleId: payload.sub });

    if (!user) {
      // Check pre-provisioned user by email
      const existingByEmail = await User.findOne({ email });
      if (existingByEmail) {
        if (existingByEmail.googleId && existingByEmail.googleId !== payload.sub) {
          await createAuditLog({
            action: 'AUTH_GOOGLE_ID_CONFLICT',
            ip,
            actor: existingByEmail._id,
            metadata: { email, existingSub: existingByEmail.googleId, newSub: payload.sub },
          });
          throw new AppError('Email already associated with a different Google ID', 409, 'ACCOUNT_CONFLICT');
        }
        // Link pre-provisioned user
        existingByEmail.googleId = payload.sub;
        if (payload.picture && !existingByEmail.profileImage?.url) {
          existingByEmail.profileImage = { url: payload.picture, publicId: '' };
        }
        await existingByEmail.save();
        user = existingByEmail;
      } else {
        // Create new user (admin if in ADMIN_EMAILS, else student)
        const isAdminEmail = env.ADMIN_EMAILS.includes(email);
        user = await User.create({
          googleId: payload.sub,
          name: payload.name || email.split('@')[0],
          email,
          profileImage: {
            url: payload.picture || '',
            publicId: '',
          },
          role: isAdminEmail ? 'admin' : 'student',
          onboardingCompleted: false,
          isSuspended: false,
        });

        await createAuditLog({
          action: 'USER_REGISTERED',
          actor: user._id,
          ip,
          metadata: { email, role: user.role },
        });
      }
    }

    // Enforce ADMIN_EMAILS role synchronization server-side on every Google login
    const isAdminEmail = env.ADMIN_EMAILS.includes(email);
    if (isAdminEmail && user.role !== 'admin') {
      user.role = 'admin';
      await createAuditLog({
        action: 'USER_ROLE_SYNC_ADMIN',
        actor: user._id,
        ip,
        metadata: { email, role: 'admin' },
      });
    } else if (!isAdminEmail && user.role === 'admin') {
      user.role = 'student';
      await createAuditLog({
        action: 'USER_ROLE_SYNC_DEMOTED',
        actor: user._id,
        ip,
        metadata: { email, role: 'student' },
      });
    }

    // 7. Check suspended status
    if (user.isSuspended) {
      await createAuditLog({
        action: 'AUTH_SUSPENDED_LOGIN_BLOCKED',
        actor: user._id,
        ip,
        metadata: { email },
      });
      throw new AppError('Your account has been suspended', 403, 'ACCOUNT_SUSPENDED');
    }

    // 8. Create Refresh Token Session
    const familyId = generateFamilyId();
    const rawRefreshToken = generateSecureToken(32);
    const hashedToken = hashToken(rawRefreshToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

    await RefreshTokenSession.create({
      user: user._id,
      familyId,
      hashedToken,
      userAgent: userAgent || '',
      expiresAt,
    });

    // 9. Generate Access Token (15 min)
    const accessToken = signAccessToken({
      userId: user._id.toString(),
      role: user.role,
    });

    user.lastActiveAt = new Date();
    await user.save();

    await createAuditLog({
      action: 'USER_LOGIN_SUCCESS',
      actor: user._id,
      ip,
      metadata: { email: user.email },
    });

    // 10. Post-login redirect to allowlisted path on FRONTEND_URL
    const targetPath = user.onboardingCompleted ? '/dashboard' : '/onboarding';
    const redirectUrl = `${env.FRONTEND_URL}${targetPath}`;

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      redirectUrl,
    };
  }

  /**
   * Refreshes access token and rotates refresh token with reuse detection
   */
  public async refreshSession(
    rawRefreshToken: string,
    userAgent?: string,
    ip?: string
  ): Promise<{ accessToken: string; newRefreshToken: string }> {
    if (!rawRefreshToken) {
      throw new AppError('Refresh token required', 401, 'MISSING_REFRESH_TOKEN');
    }

    const hashed = hashToken(rawRefreshToken);
    const session = await RefreshTokenSession.findOne({ hashedToken: hashed });

    if (!session) {
      throw new AppError('Invalid or expired refresh token', 401, 'INVALID_REFRESH_TOKEN');
    }

    // REUSE DETECTION: If token was already revoked, revoke entire token family!
    if (session.revokedAt) {
      await RefreshTokenSession.updateMany(
        { familyId: session.familyId, revokedAt: null },
        { revokedAt: new Date() }
      );

      await createAuditLog({
        action: 'AUTH_REFRESH_TOKEN_REUSE_DETECTED',
        actor: session.user,
        ip,
        metadata: { familyId: session.familyId },
      });

      throw new AppError(
        'Suspicious activity detected. All sessions in this family have been terminated.',
        401,
        'TOKEN_REUSE_DETECTED'
      );
    }

    // Check expiration
    if (session.expiresAt < new Date()) {
      session.revokedAt = new Date();
      await session.save();
      throw new AppError('Refresh token expired', 401, 'REFRESH_TOKEN_EXPIRED');
    }

    // Check user active
    const user = await User.findById(session.user);
    if (!user || user.isSuspended || user.deletedAt) {
      session.revokedAt = new Date();
      await session.save();
      throw new AppError('Account is not active', 401, 'ACCOUNT_INACTIVE');
    }

    // Rotate refresh token
    const newRawRefreshToken = generateSecureToken(32);
    const newHashedToken = hashToken(newRawRefreshToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const newSession = await RefreshTokenSession.create({
      user: user._id,
      familyId: session.familyId,
      hashedToken: newHashedToken,
      userAgent: userAgent || '',
      expiresAt,
    });

    session.revokedAt = new Date();
    session.replacedBy = newSession._id;
    await session.save();

    const accessToken = signAccessToken({
      userId: user._id.toString(),
      role: user.role,
    });

    return {
      accessToken,
      newRefreshToken: newRawRefreshToken,
    };
  }

  /**
   * Logs out the current session
   */
  public async logout(rawRefreshToken: string): Promise<void> {
    if (!rawRefreshToken) return;

    const hashed = hashToken(rawRefreshToken);
    await RefreshTokenSession.findOneAndUpdate(
      { hashedToken: hashed, revokedAt: null },
      { revokedAt: new Date() }
    );
  }

  /**
   * Logs out all sessions for a user
   */
  public async logoutAll(userId: string): Promise<void> {
    await RefreshTokenSession.updateMany(
      { user: userId, revokedAt: null },
      { revokedAt: new Date() }
    );
  }
}

export const authService = new AuthService();
