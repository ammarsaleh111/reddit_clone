# Community Platform

Initial project setup for a Reddit-inspired community platform.

## Requirements

- Node.js 22+
- npm
- MongoDB Community Server

## Setup

1. Install dependencies:

   ```powershell
   cd frontend
   npm install
   cd ..\backend
   npm install
   ```

2. Copy `backend\.env.example` to `backend\.env`. The default URI uses the
   local MongoDB database `community_platform`.
3. Configure Google OAuth and SMTP values in `backend\.env`:
   - Create a Google OAuth web client and add the exact
     `GOOGLE_REDIRECT_URI` value as an authorized redirect URI.
   - Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
   - Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and optionally
     `SMTP_FROM` to a mail provider that can send account verification email.
   - Set `OTP_HASH_SECRET` to a random secret of at least 32 characters.

4. Start the local MongoDB service and ensure it is listening on
   `mongodb://localhost:27017`.

## Run

In separate terminals:

```powershell
cd frontend
npm run dev
```

```powershell
cd backend
npm run dev
```

The login page supports Google sign-in through the backend OAuth callback.
Authenticated users can request an email verification code in Settings and
use it to change their password. Email delivery and Google sign-in remain
unavailable until their corresponding environment variables are configured.

## Build

```powershell
cd frontend
npm run build

cd ..\backend
npm run build
```
