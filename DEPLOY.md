# Deploy and environment

**Hosting:** Vercel (`frontend/`), Render or similar (`backend/`), MongoDB Atlas.

| Variable | Where |
|---|---|
| All entries in backend/.env.example | backend host |
| BACKEND_URL (for the /api rewrite) | Vercel |

## Steps
1. Create the Atlas database and a limited-permission database user.
2. Add backend variables, using a long random JWT_SECRET; keep `.env` out of git.
3. Deploy the backend and seed exercises.
4. Set BACKEND_URL and FRONTEND_ORIGIN, then deploy the frontend.
5. Run testing.md on a phone.

**Logs:** host logs. Never log keys, tokens, passwords, audio or health messages.

**Rollback:** redeploy the previous version of each app. Database changes don't roll back, so keep them additive.
