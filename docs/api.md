# NotAlone API Documentation (v1)

**Base URL:** `/api/v1`

---

## Response Format

### Success Response
```json
{
  "success": true,
  "data": { ... },
  "message": "Optional human-readable confirmation",
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 100
  }
}
```

### Error Response
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error explanation",
    "details": [ ... ]
  }
}
```

---

## Authentication Endpoints (`/auth`)

### 1. Initiate Google OAuth
- **Endpoint:** `GET /auth/google`
- **Rate Limit:** 10 requests / minute / IP
- **Description:** Generates state and nonce, sets signed short-lived httpOnly cookie, and redirects user to Google OAuth consent screen.

### 2. Google OAuth Callback
- **Endpoint:** `GET /auth/google/callback`
- **Query Params:** `code`, `state`
- **Description:** Validates state, exchanges authorization code for tokens, verifies ID token signature & nonce, enforces `@thapar.edu` domain. Issues access JWT (15 min) and rotating refresh token session (7 days), sets httpOnly cookies, and redirects user to `/onboarding` or `/dashboard`.

### 3. Refresh Access Token
- **Endpoint:** `POST /auth/refresh`
- **Headers:** `X-Requested-With: XMLHttpRequest`
- **Cookie:** `notalone_refresh`
- **Description:** Validates refresh token against database, performs automatic rotation, detects and neutralizes token reuse by revoking the whole session family. Issues new access and refresh token cookies.

### 4. Logout
- **Endpoint:** `POST /auth/logout`
- **Headers:** `X-Requested-With: XMLHttpRequest`
- **Cookie:** `notalone_refresh`
- **Description:** Revokes current refresh token session and clears authentication cookies.

### 5. Logout All Sessions
- **Endpoint:** `POST /auth/logout-all`
- **Authentication:** Required (access token)
- **Headers:** `X-Requested-With: XMLHttpRequest`
- **Description:** Revokes all active session families for the authenticated user and clears cookies.

---

## User Endpoints (`/users`)

### 1. Get Current User Profile
- **Endpoint:** `GET /users/me`
- **Authentication:** Required
- **Description:** Returns profile, role, onboarding status, and settings of authenticated student.

### 2. Update Profile
- **Endpoint:** `PATCH /users/me`
- **Authentication:** Required
- **Headers:** `X-Requested-With: XMLHttpRequest`
- **Body:**
```json
{
  "bio": "3rd year student passionate about robotics.",
  "interests": ["Robotics", "Badminton"],
  "preferredActivities": ["Coffee conversations", "Sports"]
}
```

### 3. Complete Onboarding
- **Endpoint:** `POST /users/me/onboarding`
- **Authentication:** Required
- **Headers:** `X-Requested-With: XMLHttpRequest`
- **Body:**
```json
{
  "name": "Rohan Sharma",
  "bio": "Excited to meet friends!",
  "interests": ["Badminton", "Photography"],
  "preferredActivities": ["Coffee conversations", "Food outings"],
  "acceptGuidelines": true
}
```

### 4. Upload Profile Avatar
- **Endpoint:** `POST /users/me/avatar`
- **Authentication:** Required
- **Headers:** `X-Requested-With: XMLHttpRequest`, `Content-Type: multipart/form-data`
- **Form Field:** `avatar` (File: JPEG, PNG, or WebP; Max size: 2 MB)
- **Security:** Magic bytes validation prevents file extension spoofing.

### 5. Update Privacy Settings
- **Endpoint:** `PATCH /users/privacy`
- **Authentication:** Required
- **Headers:** `X-Requested-With: XMLHttpRequest`
- **Body:**
```json
{
  "showInParticipantLists": true,
  "allowConnectionRequests": "everyone",
  "showInterests": true
}
```

### 6. Delete Account & Anonymize Data
- **Endpoint:** `DELETE /users/me`
- **Authentication:** Required
- **Headers:** `X-Requested-With: XMLHttpRequest`
- **Description:** Complies with the Digital Personal Data Protection (DPDP) Act. Strips name, email, avatar, bio, and interests, revokes all sessions, marks `deletedAt`, and audits the action.

### 7. Get Public Profile by ID
- **Endpoint:** `GET /users/:id`
- **Description:** Returns public user profile respecting privacy settings.
