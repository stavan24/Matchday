# MatchDay Deployment & Google OAuth Setup Guide

## 1. Required Environment Variables

### Backend (`backend/.env`)
- `PORT`: Port for Express + Socket.IO (default `5000`; cloud platforms typically inject this automatically).
- `NODE_ENV`: Set to `production` in deployed environments.
- `MONGODB_URI`: MongoDB Atlas SRV connection string (`mongodb+srv://...`).
- `JWT_SECRET`: Strong random secret (`>= 32` characters, e.g. generated with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`). Never reuse placeholders.
- `JWT_EXPIRES_IN`: Token lifetime (default `7d`).
- `CLIENT_URL` / `CORS_ORIGINS`: Deployed HTTPS frontend origin(s), comma-separated (e.g. `https://matchday.vercel.app`).
- `COOKIE_SAMESITE`: `lax` (default) when frontend & API share a site; set `none` when frontend & backend are hosted on separate HTTPS domains so persistent `HttpOnly` session cookies work cross-origin (`SameSite=None; Secure`).
- `TRUST_PROXY`: Set to `true` when behind Render, Railway, Fly.io, Nginx, or Cloudflare so `express-rate-limit` inspects client IPs safely.
- `GOOGLE_CLIENT_ID`: Google OAuth 2.0 Web Client ID used by `google-auth-library` to verify Google ID tokens.

### Frontend (`frontend/.env` / Build Environment)
- `VITE_API_URL`: Public HTTPS URL of your deployed backend + Socket.IO server without trailing slash (e.g. `https://api.matchday.example.com`).
- `VITE_GOOGLE_CLIENT_ID`: Optional at build time (same public Google Web Client ID as `GOOGLE_CLIENT_ID`; if omitted, `GoogleAuthButton` and `GoogleOneTap` fetch it cleanly from `GET /api/auth/providers`).

---

## 2. Google Cloud Console Setup (Google Identity Services)

1. Open [Google Cloud Console](https://console.cloud.google.com/) and select or create a project.
2. Navigate to **Google Auth platform -> Branding / OAuth consent screen**:
   - Choose **External** (or **Internal** for Google Workspace only).
   - Fill in App Name (`MatchDay`), User Support Email, and Developer Contact Email.
   - Add authorized domain (`yourdomain.com`) if deploying to a custom domain.
   - Ensure standard scopes (`openid`, `email`, `profile`) are enabled; if still in **Testing** publishing status, add test Gmail users under **Audience -> Test users**.
3. Navigate to **Clients -> Create Client -> Web application**:
   - Add **Authorized JavaScript origins**:
     - Local development:
       - `http://localhost:5173`
       - `http://127.0.0.1:5173`
     - Production:
       - `https://your-frontend-domain.vercel.app` (exact origin, no path/trailing slash)
   - No client secret needs to be sent to the frontend; MatchDay verifies the signed GIS ID token (`credential`) on the backend using `google-auth-library`.
4. Copy the generated **Client ID** (`*.apps.googleusercontent.com`) into `GOOGLE_CLIENT_ID` in `backend/.env` (and optionally `VITE_GOOGLE_CLIENT_ID` in your frontend build environment).

---

## 3. Build, Health Check & SPA Routing

- **Backend Start:** `cd backend && npm ci && npm start` (fails fast at startup if `NODE_ENV=production` is missing `JWT_SECRET`, `MONGODB_URI`, or `CLIENT_URL`/`CORS_ORIGINS`).
- **Health Endpoint:** `GET /api/health` returns `200` JSON status without exposing database URIs or secrets.
- **Session & CSRF Protection:** Login, registration, and Google OAuth issue a persistent `HttpOnly` cookie (`matchday_session`) alongside JWT Bearer auth for Socket.IO/mobile clients. Cookie-authenticated state-changing requests enforce `X-Requested-With` / `X-MatchDay-CSRF` and `Origin`/`Referer` validation.
- **Google One Tap & FedCM:** `GoogleOneTap` enables `use_fedcm_for_prompt: true` and `itp_support: true`, degrades gracefully if blocked by browser privacy settings, and respects dismissal cooldowns.
- **Frontend Production Build:** `cd frontend && npm ci && npm run build` emits code-split static assets into `frontend/dist/`.
- **SPA Fallback Included:** `frontend/vercel.json` (Vercel) and `frontend/public/_redirects` (Netlify/Render Static) rewrite unknown paths to `/index.html` for client-side React Router routes.
