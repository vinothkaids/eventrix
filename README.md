# EVENTRIX – Smart Event Planning and Organization Platform

A full-stack MERN (MongoDB Atlas, Express.js, React, Node.js) web application for event discovery, planning, organizer management, atomic ticket booking, Razorpay test-mode payments, and Cloudinary HTTPS media storage.

---

## Architecture

```
EVENTRIX/
├── frontend/                  # React + Vite + Tailwind CSS + Framer Motion (Vercel)
├── backend/                   # Node.js + Express + Mongoose REST API (Render)
├── README.md
└── .gitignore
```

---

## Prerequisites

- Node.js 20+ and npm 10+
- MongoDB Atlas cluster (or local MongoDB for development)
- Cloudinary account (for HTTPS image uploads)
- Razorpay test keys (optional, for paid event checkout)
- SMTP credentials (optional, for forgot-password emails)

---

## 1. Backend Setup (`backend/`)

1. Navigate to `backend/` and copy `.env.example` to `.env`:
   ```bash
   cd backend
   cp .env.example .env
   ```
2. Fill in your `backend/.env` credentials:
   - `MONGODB_URI`: MongoDB Atlas connection string
   - `JWT_SECRET` & `CSRF_SECRET`: 64+ character random secrets
   - `CLIENT_URL`: `http://localhost:5173` (or your Vercel URL in production)
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` (optional for paid events)
   - `ADMIN_SEED_EMAIL`, `ADMIN_SEED_PASSWORD` (for initial admin creation)
3. Install dependencies and seed categories + initial admin:
   ```bash
   npm install
   npm run seed
   ```
4. Start the API server:
   ```bash
   npm run dev
   ```
5. Run automated security & integration tests:
   ```bash
   npm test
   ```

---

## 2. Frontend Setup (`frontend/`)

1. Navigate to `frontend/` and copy `.env.example` to `.env`:
   ```bash
   cd frontend
   cp .env.example .env
   ```
2. Verify `VITE_API_URL=https://eventrix-97yr.onrender.com/api` (or `http://localhost:5000/api` for local backend development).
3. Install dependencies and start Vite:
   ```bash
   npm install
   npm run dev
   ```

---

## 3. Production Deployment

### Backend on Render
- **Root Directory**: `backend`
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Environment Variables**: `PORT`, `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CSRF_SECRET`, `CLIENT_URL=https://your-frontend.vercel.app`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`.

### Frontend on Vercel
- **Root Directory**: `frontend`
- **Framework Preset**: `Vite`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variable**: `VITE_API_URL=https://eventrix-97yr.onrender.com/api`
- `frontend/vercel.json` handles React Router SPA fallback rewrites and security headers.

---

## Security Highlights

- HTTP-only `SameSite` cookies for JWT sessions (zero tokens stored in `localStorage`)
- HMAC-SHA256 CSRF token protection (`X-CSRF-Token`) on cookie-authenticated mutations
- Production HTTPS redirect/enforcement behind Render proxy (`trust proxy`)
- Explicit CORS origin allowlist via `CLIENT_URL`
- Helmet security headers, express-rate-limit, Zod input validation, and NoSQL operator sanitization
- Magic-byte + MIME + extension + 5 MB validation for Cloudinary uploads
- Server-computed ticket pricing, atomic seat decrement (`$gte`), and HMAC-SHA256 Razorpay signature verification
