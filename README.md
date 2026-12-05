# NotAlone: Real Connections. Real People. Never Alone.

> **"College is better when you're not alone."**

NotAlone is an offline college micro-community platform built exclusively for students of **Thapar Institute of Engineering and Technology (TIET), Patiala**. It helps students beat campus loneliness by joining small offline group activities (6–10 people) and building authentic, lasting friendships.

---

## 🌟 Core Philosophy
- **Not a dating app:** Built strictly for friendships, hobby meetups, and academic circles.
- **Not a social feed:** Zero algorithmic feeds, no likes, no follower counts, and no vanity metrics.
- **Intimate Micro-Groups:** Gatherings are strictly capped at 6 to 10 verified students.
- **Verified College Domain Only:** Students authenticate with their official `@thapar.edu` Google account.
- **Public Venues Exclusively:** All events happen at public, well-lit campus spots (COS, Central Library, campus cafes, sports grounds).

---

## 🏗️ Architecture & Stack

### Client
- **Framework:** React 18 + Vite + TypeScript (Strict Mode)
- **Styling & Design System:** Natural human-centred palette (Background `#F7F5EF`, Forest Green `#244C3B`, Sage `#A7B9A1`, Deep Charcoal `#242824`, Terracotta `#C98569`), Tailwind CSS
- **Typography:** Editorial Serif (`Instrument Serif`) + Modern Sans-Serif (`Plus Jakarta Sans` / `Inter`)
- **3D Experience:** Three.js + React Three Fiber (`@react-three/fiber`, `@react-three/drei`) with organic connection sculpture and reduced-motion fallback
- **Animation:** Framer Motion (respects `prefers-reduced-motion`)
- **State & Server Cache:** Zustand (auth/UI state) + TanStack Query v5
- **Form Handling:** React Hook Form + Zod
- **Icons:** Lucide React

### Server
- **Runtime & Framework:** Node.js, Express, TypeScript (Strict Mode)
- **Database:** MongoDB with Mongoose (with automated in-memory MongoDB fallback in local dev)
- **Authentication:** Google OAuth 2.0 (Authorization Code flow via `google-auth-library`), JWT (15-min access token) + Rotating Refresh Tokens (SHA-256 stored in `RefreshTokenSession` with family ID reuse detection)
- **Security:** Helmet, CORS, express-rate-limit, CSRF verification (`X-Requested-With`), magic bytes image validation
- **Storage:** Cloudinary (+ Multer memory storage)
- **Real-time:** Socket.IO

---

## 🚀 Quick Start Guide

### Prerequisites
- Node.js v18+ (tested on v24)
- npm v9+

### 1. Installation
Clone the repository and install dependencies from the monorepo root:
```bash
git clone <repo-url>
cd notalone
npm install
```

### 2. Environment Configuration
Copy `.env.example` to `.env` in the root and configure credentials:
```bash
cp .env.example .env
```
Key variables:
- `ALLOWED_EMAIL_DOMAINS`: `thapar.edu`
- `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET`: From Google Cloud Console
- `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET`: Secure random secrets
- `COOKIE_SECRET`: Cookie signing key

### 3. Run Development Servers
Start both the API server (port 5001) and Vite frontend (port 5173) concurrently:
```bash
npm run dev
```
*(If no local MongoDB daemon is running, the server automatically boots an in-memory MongoDB instance for seamless local testing).*

### 4. Running Tests
Run the test suite across both workspaces:
```bash
npm run test
```

### 5. Typecheck & Build
Build both server and client for production:
```bash
npm run build
```

---

## 📁 Repository Structure
```
notalone/
├── client/                     # Frontend React + Vite SPA
│   ├── src/
│   │   ├── components/         # Reusable UI kit & Layouts
│   │   ├── features/           # Feature pages (Landing, Auth, Onboarding, Dashboard, Legal)
│   │   ├── store/              # Zustand state stores (auth, theme)
│   │   ├── lib/                # API client with token auto-refresh & CSRF
│   │   └── routes/             # App routing & protected route guards
├── server/                     # Backend API & Socket Server
│   ├── src/
│   │   ├── config/             # Zod environment validation & DB connection
│   │   ├── middleware/         # Auth, CSRF, error handling, rate limiting, validation
│   │   ├── modules/            # Auth, Users, Audit modules
│   │   └── utils/              # Tokens, cookies, magic bytes, Cloudinary
├── docs/                       # Architecture, Design System, API docs, OAuth setup guide
├── docker-compose.yml          # Local MongoDB service
└── package.json                # Monorepo workspaces
```

---

## 📑 Detailed Documentation
- [Google Cloud OAuth Setup Guide](docs/google-oauth-setup.md)
- [API Specification](docs/api.md)
- [Architecture & Security Overview](docs/architecture.md)
- [Production Deployment Guide](docs/deployment.md)

---

## 📄 License
This project is licensed under the [MIT License](LICENSE).
