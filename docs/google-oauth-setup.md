# Google Cloud Console OAuth 2.0 Setup Guide

NotAlone uses Google OAuth 2.0 Authorization Code flow with the `google-auth-library` for verified campus sign-in.

---

## Step 1: Create a Google Cloud Project
1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Click **Select a project** > **New Project**.
3. Name your project (e.g. `notalone-tiet`) and click **Create**.

---

## Step 2: Configure the OAuth Consent Screen
1. Navigate to **APIs & Services** > **OAuth consent screen**.
2. Select **External** user type (to allow `@thapar.edu` Google Workspace accounts).
3. Fill in required application details:
   - **App name:** `NotAlone TIET`
   - **User support email:** Your admin email (e.g. `admin@thapar.edu`)
   - **Developer contact information:** Your email address
4. Click **Save and Continue**.
5. **Scopes:**
   - Click **Add or Remove Scopes**.
   - Select:
     - `.../auth/userinfo.email`
     - `.../auth/userinfo.profile`
     - `openid`
   - Click **Update** > **Save and Continue**.
6. **Publishing Status:**
   - In development: You can add test users under **Test users**.
   - **Before Production Launch:** Click **Publish App** so that all `@thapar.edu` students can sign in without encountering testing restrictions.

---

## Step 3: Create OAuth 2.0 Client Credentials
1. Navigate to **APIs & Services** > **Credentials**.
2. Click **Create Credentials** > **OAuth client ID**.
3. Set **Application type** to `Web application`.
4. Name: `NotAlone Web Client`.
5. **Authorized JavaScript origins:**
   - Development: `http://localhost:5173`
   - Production: `https://app.notalone.in` (or your registered subdomain)
6. **Authorized redirect URIs:**
   - Development: `http://localhost:5001/api/v1/auth/google/callback`
   - Production: `https://api.notalone.in/api/v1/auth/google/callback`
7. Click **Create**.
8. Copy your **Client ID** and **Client Secret** into your `.env` file:
   ```env
   GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=your_client_secret
   GOOGLE_REDIRECT_URI=http://localhost:5001/api/v1/auth/google/callback
   ```

---

## Step 4: Verification & Security Details
- The server will verify token signature, issuer, audience, expiration, and nonce.
- The server enforces that `email_verified === true` and that the email domain matches `ALLOWED_EMAIL_DOMAINS` (`thapar.edu`).
