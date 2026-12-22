# Kiran.dev — full-stack portfolio

A creative, responsive developer portfolio for Venkata Kiran, written in vanilla HTML/CSS/JavaScript with Node.js, Express and MongoDB.

## Phase 1: Run locally

Prerequisites: Node.js 20+ and a running MongoDB Community Server (or your own Atlas database). Open the project in VS Code.

```powershell
npm install
Copy-Item .env.example .env
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Edit your local .env: set your admin email, a unique password of 12+ characters (maximum 72 bytes), and paste the generated JWT secret. Never commit .env. Keep the default local MongoDB URI or supply your Atlas URI.

```powershell
npm test
npm run dev
```

Visit http://localhost:5000/ and http://localhost:5000/admin.html. Sign in using the email/password you entered. Portfolio content is seeded only on first run; use the admin editor to update it. Contact messages are stored privately in MongoDB and displayed in the admin inbox.

## Features

- Responsive creative visual design, light/dark preference, accessible mobile menu and reduced-motion support.
- Public projects, technology skills, education, experience, certificates, resume and contact.
- Secure admin-only publishing with a 15-minute JWT access token and a rotating opaque refresh token. Only the refresh-token hash is stored in MongoDB; the token is in an HttpOnly, SameSite=Strict cookie.
- Server-side content validation, rate limits, security headers and no hard-coded credentials.
- Resume, photo, certificates and project images can be linked using HTTPS URLs. No public links or personal photos are invented.
- Admin content editor supports adding/removing entries, editing fields, publishing, and marking contact messages read.
- The starter content reflects known projects and experience; verify wording and add confirmed links before making the portfolio live.

## API

| Method | Route | Access |
|---|---|---|
| GET | /api/health | Public |
| GET | /api/portfolio | Public |
| POST | /api/contact | Public, rate-limited |
| POST | /api/auth/login | Admin password |
| POST | /api/auth/refresh | Refresh cookie |
| POST | /api/auth/logout | Refresh cookie |
| PUT | /api/admin/portfolio | JWT |
| GET | /api/admin/messages | JWT |
| PATCH | /api/admin/messages/:id | JWT |

## Deployment notes

This version serves the frontend and API from the same Express process. Deploy as one Node web service with a MongoDB Atlas connection; use HTTPS and NODE_ENV=production. Set TRUST_PROXY=1 only when exactly one trusted proxy is in front of the server. Set environment variables in your hosting dashboard, not GitHub. Use a dedicated database user with minimum required permissions.

Next phases: verify live database integration and browser layouts, add direct media upload (Cloudinary or another storage service), optional SMTP notifications, visitor analytics, and production deployment. This starter intentionally does not simulate unavailable integrations.

## Project structure

- backend/server.js: Express app, database, authentication and routes
- backend/validation.js: reusable input validation
- frontend/: public UI, admin UI, styling and editable seed content
- tests/: validation tests
- .env.example: configuration template (no secrets)
