# NotAlone Architecture & Security Specification

## 1. Domain Model & Entities
- **User:** Represents verified TIET campus students, ambassadors, and admins. Indexed by email, sparse unique googleId, role, and text search on name/interests.
- **RefreshTokenSession:** Stores rotating session families with SHA-256 hashed tokens and TTL expiration index.
- **AuditLog:** Records sensitive operations (logins, session invalidations, account deletions, domain rejections).

## 2. Authentication & Session Lifecycles
```
[Client] ---> GET /auth/google ---> [Server]
                                       | generates state & nonce
                                       | sets signed httpOnly cookie
                                       v
[Client] <--- 302 Redirect to Google OAuth <---
   |
   | (User signs in with @thapar.edu)
   v
[Client] ---> GET /auth/google/callback?code=...&state=... ---> [Server]
                                                                  | validates state cookie
                                                                  | exchanges code via google-auth-library
                                                                  | verifies ID token & nonce
                                                                  | checks email_verified === true
                                                                  | verifies thapar.edu domain
                                                                  | issues Access Token (15m) + Refresh Token (7d)
                                                                  v
[Client] <--- 302 Redirect to /dashboard or /onboarding <---
```

## 3. Token Rotation & Reuse Detection
- Each login generates a unique `familyId`.
- Every refresh request generates a brand new refresh token and invalidates the previous one (`revokedAt = new Date()`, `replacedBy = newSession._id`).
- If an already revoked refresh token is presented (e.g. from token leakage or replay), the server triggers **Reuse Detection** and revokes all sessions sharing that `familyId`.

## 4. Security Hardening
- **Helmet:** Sets modern security headers (HSTS, X-Content-Type-Options, etc.).
- **Strict CORS:** Restricted exclusively to `FRONTEND_URL` with credentials allowed.
- **CSRF Defense:** `X-Requested-With` header required on all mutating HTTP methods (POST, PUT, PATCH, DELETE).
- **Rate Limiting:** Global rate limit (300/15min) + strict auth limiter (10/min).
- **Zod Strict Validation:** Body, query, and params are strictly parsed and validated, stripping unexpected properties and blocking NoSQL operator injection.
- **Magic Bytes Validation:** Uploaded image buffers are checked against file signatures (`FF D8 FF` for JPEG, `89 50 4E 47` for PNG, `RIFF/WEBP` for WebP).
- **Privacy & DPDP Compliance:** Account deletion completely strips personal data and revokes sessions.
