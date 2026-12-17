# NotAlone Production Deployment Guide

## Option 1: Single-Origin Deployment on Render (Recommended)
Deploying both the React frontend and Express/Socket.IO backend as a single Render Web Service keeps `/api/v1`, `/socket.io`, and the UI on the same `https://<your-service>.onrender.com` origin, so `SameSite=Lax` httpOnly cookies and WebSockets work without extra CORS or subdomain configuration.

### 1. Deploy from GitHub via `render.yaml`
1. Push your repository to GitHub (`https://github.com/vikrantsingla26/Not_alone`).
2. In Render, click **New +** -> **Blueprint** (or **New +** -> **Web Service** and connect the repository).
3. If creating a Web Service manually, use:
   - **Runtime:** `Node`
   - **Build Command:** `npm ci --include=dev && npm run build`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/health`
4. Fill in the secret environment variables:
   - `MONGODB_URI`: your MongoDB Atlas connection string (`mongodb+srv://...`)
   - `GOOGLE_CLIENT_ID`: Google OAuth 2.0 Client ID
   - `GOOGLE_CLIENT_SECRET`: Google OAuth 2.0 Client Secret
   - (`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `COOKIE_SECRET` are auto-generated when using `render.yaml`; set 32+ character random values if deploying manually.)
   - Render automatically sets `RENDER_EXTERNAL_URL` (used as fallback for `FRONTEND_URL` and `GOOGLE_REDIRECT_URI` if not explicitly set). If you attach a custom domain later, set `FRONTEND_URL` and `GOOGLE_REDIRECT_URI` to match your custom domain.
   - Leave `ROOT_DOMAIN` unset (or `localhost`) on `*.onrender.com` so cookies stay scoped to your service host.

### 2. Google Cloud Console & MongoDB Atlas Setup
1. **Google Cloud Console -> APIs & Services -> Credentials -> OAuth 2.0 Client:**
   - Add your Render origin to **Authorized JavaScript origins**:
     `https://<your-service>.onrender.com`
   - Add the callback URL to **Authorized redirect URIs**:
     `https://<your-service>.onrender.com/api/v1/auth/google/callback`
2. **MongoDB Atlas -> Network Access:**
   - Allow connections from Render (e.g., add `0.0.0.0/0` if not using static egress/private networking).

---

## Option 2: Split Hosting (Vercel + Render/Docker with Custom Domain)
To host frontend and backend on separate services while keeping secure `SameSite=Lax` httpOnly cookies:
- **Registrable Domain:** `notalone.in` (example)
- **Frontend App:** `app.notalone.in` (Vercel)
- **Backend API & WebSockets:** `api.notalone.in` (Render or Railway)
- **Cookie Domain:** `.notalone.in`

> **Note:** Never rely on default `*.vercel.app` and `*.onrender.com` domains together for split-host auth cookies. Modern browsers block cross-site `SameSite=Lax` cookies between separate registered public suffixes.

### Server Deployment (`server/Dockerfile`)
```bash
docker build -f server/Dockerfile -t notalone-server .
docker run -p 5001:5001 --env-file .env notalone-server
```

### Server Environment Variables (Split Host)
- `NODE_ENV=production`
- `PORT=5001`
- `FRONTEND_URL=https://app.notalone.in`
- `ROOT_DOMAIN=notalone.in`
- `MONGODB_URI=mongodb+srv://<user>:<password>@cluster0.mongodb.net/notalone?retryWrites=true&w=majority`
- `JWT_ACCESS_SECRET=<64-char-random-string>`
- `JWT_REFRESH_SECRET=<64-char-random-string>`
- `COOKIE_SECRET=<64-char-random-string>`
- `GOOGLE_CLIENT_ID=<google-client-id>`
- `GOOGLE_CLIENT_SECRET=<google-client-secret>`
- `GOOGLE_REDIRECT_URI=https://api.notalone.in/api/v1/auth/google/callback`
- `ALLOWED_EMAIL_DOMAINS=thapar.edu`
- `ALLOWED_EXTRA_EMAILS=`
- `REQUIRE_HD=false`
- `ADMIN_EMAILS=vsingla3_be24@thapar.edu,tbansal1_be24@thapar.edu`
- `SUPER_ADMIN_EMAIL=vsingla3_be24@thapar.edu`
- `CLOUDINARY_CLOUD_NAME=<cloudinary-cloud-name>`
- `CLOUDINARY_API_KEY=<cloudinary-api-key>`
- `CLOUDINARY_API_SECRET=<cloudinary-api-secret>`
- `CAMPUS_LAT=30.3564`
- `CAMPUS_LNG=76.3647`

### Frontend Deployment (Vercel)
1. Import repository on Vercel.
2. Root directory: `client`
3. Framework Preset: `Vite`
4. Build Command: `npm run build`
5. Output Directory: `dist`
6. Set `VITE_API_ORIGIN=https://api.notalone.in` (and configure Vercel rewrites for `/api/*` -> `https://api.notalone.in/api/$1` if keeping relative `/api/v1` requests).
7. Custom Domain: Set to `app.notalone.in`.
