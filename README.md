# Clauddit

A Reddit-inspired community platform with a React frontend and an Express,
MongoDB-backed API.

## Requirements

- Node.js 22+
- npm
- MongoDB (MongoDB Atlas for deployment)

## Local setup

Install dependencies:

```powershell
cd frontend
npm install
cd ..\backend
npm install
```

Copy `backend\.env.example` to `backend\.env`, then set `MONGODB_URI` to your
MongoDB connection string. The example uses a local `community_platform`
database. Configure Google OAuth and SMTP values if you want those features:

- Add the exact `GOOGLE_REDIRECT_URI` to the Google OAuth client's authorized
  redirect URIs.
- Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
- Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and optionally
  `SMTP_FROM`.
- Set `OTP_HASH_SECRET` to a random secret of at least 32 characters.

Start the frontend and backend in separate terminals:

```powershell
cd frontend
npm run dev
```

```powershell
cd backend
npm run dev
```

The Vite development server proxies `/api` to the local backend. The login page
supports Google sign-in; email verification and password changes require SMTP
configuration.

## Deploy to Vercel

Deploy the repository as **two Vercel projects**, both connected to the same
Git repository. Each project must use its own folder as its Root Directory.

### 1. Backend project

Create the backend project first:

- Root Directory: `backend`
- Framework Preset: Express
- Node.js version: 22.x
- Leave the default install and build settings. The project uses
  [`backend/vercel.json`](./backend/vercel.json) and exports its Express app
  from `src/app.ts`.
- Add these environment variables in the backend project's settings:
  - `MONGODB_URI` — your MongoDB Atlas connection string.
  - `CLIENT_URL` — the exact frontend origin, for example
    `https://cludd-it.vercel.app` (no path or trailing slash).
  - Optional: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
    `GOOGLE_REDIRECT_URI`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`,
    `SMTP_PASSWORD`, `SMTP_FROM`, `OTP_HASH_SECRET`, `GEMINI_API_KEY`, and
    `GEMINI_MODEL`.

Set `MONGODB_URI` and `CLIENT_URL` for each Vercel environment in which the
backend will run. Use a separate Atlas database for Preview deployments if
you enable backend previews.

Deploy the backend, then copy its stable Production domain from Vercel.

### 2. Frontend project

Create a second Vercel project using the same repository:

- Root Directory: `frontend`
- Framework Preset: Vite
- Build Command: `npm run build`
- Output Directory: `dist`
- Set `VITE_API_URL` to `/api` (also the frontend's default).
- In [`frontend/vercel.json`](./frontend/vercel.json), make sure the `/api/*`
  rewrite destination uses the backend project's stable Production domain. It
  currently targets `https://cluddit-backend.vercel.app`; replace that origin if
  your backend project has a different domain. This keeps browser requests on
  the frontend origin while Vercel proxies `/api/*` to the backend.

The proxy keeps authentication cookies first-party; do not set `VITE_API_URL`
to the backend's cross-origin URL when using this configuration. The backend's
`CLIENT_URL` must match the public frontend origin exactly.

For Google sign-in, add
`https://<frontend-domain>/api/auth/google/callback` as an authorized redirect
URI in Google Cloud, and set that exact URL as the backend's
`GOOGLE_REDIRECT_URI`. The callback goes through the frontend proxy.

The frontend proxy destination is static, so Preview deployments will also
target the backend domain in `frontend/vercel.json`. Avoid testing writes from
frontend previews against production data. For safe preview testing, configure
a separate staging backend/Atlas database and a matching frontend origin and
proxy target.

Vercel Functions do not have fixed outbound IPs by default. If Atlas IP access
lists are enabled, configure [Vercel Static IPs](https://vercel.com/docs/networking/static-ips)
or Secure Compute for the backend project, then add its egress IPs under
[Atlas Network Access](https://www.mongodb.com/docs/atlas/security/ip-access-list/).
Do not use `0.0.0.0/0` for production; it allows connections from anywhere. Use
a database user with only the permissions the app needs, and keep all
credentials in Vercel environment settings, not in the repository.

## Build locally

```powershell
cd frontend
npm run build

cd ..\backend
npm run build
```
