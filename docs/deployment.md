# NotAlone Production Deployment Guide

## 1. Domain & Cookie Architecture
To support secure, cross-subdomain httpOnly cookies with `SameSite=Lax` and WebSockets:
- **Registrable Domain:** `notalone.in` (example)
- **Frontend App:** `app.notalone.in` (Vercel)
- **Backend API & WebSockets:** `api.notalone.in` (Render or Railway)
- **Cookie Domain:** `.notalone.in`

> **Note:** Never rely on default `*.vercel.app` and `*.onrender.com` domains for production auth cookies. Modern browsers block cross-site cookies between separate registered public suffixes.

---

## 2. Server Deployment (Render / Railway / Docker)

### Dockerfile
Build and run the server using the provided `server/Dockerfile`:
```bash
docker build -f server/Dockerfile -t notalone-server .
docker run -p 5001:5001 --env-file .env notalone-server
```

### Environment Variables on Server Host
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
- `ALLOWED_EXTRA_EMAILS=admin@thapar.edu`
- `REQUIRE_HD=false`
- `SUPER_ADMIN_EMAIL=admin@thapar.edu`
- `CLOUDINARY_CLOUD_NAME=<cloudinary-cloud-name>`
- `CLOUDINARY_API_KEY=<cloudinary-api-key>`
- `CLOUDINARY_API_SECRET=<cloudinary-api-secret>`
- `CAMPUS_LAT=30.3564`
- `CAMPUS_LNG=76.3647`

---

## 3. Frontend Deployment (Vercel)
1. Import repository on Vercel.
2. Root directory: `client`
3. Framework Preset: `Vite`
4. Build Command: `npm run build`
5. Output Directory: `dist`
6. Custom Domain: Set to `app.notalone.in`.
