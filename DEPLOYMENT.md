# Vercel deployment

The repository root contains a Vercel Services deployment with two services:

- `web`: the Next.js + TypeScript frontend in `frontend/`
- `api`: the existing FastAPI backend in `backend/`, routed under `/api/`

Services are currently a Vercel Beta feature. Import the repository into Vercel
with the **repository root** as the project root so Vercel can read the root
`vercel.json` and build both services together.

Configure these variables for the API service in each Vercel environment:

| Variable | Required value |
| --- | --- |
| `APP_ENV` | `production` |
| `DATABASE_URL` | Reachable PostgreSQL connection string; use a pooled connection URL where available |
| `ADMIN_PASSWORD` | Private password of at least 12 characters |
| `ADMIN_COOKIE_SECURE` | `true` |

Use separate databases for Preview and Production if previews are enabled. Do
not add secrets to the repository. The API requires PostgreSQL in production;
Vercel's function filesystem is not persistent. Admin sessions and failed-login
limits are stored in PostgreSQL so they work across serverless instances, and
signing out revokes the saved session.

For local development, run the frontend with `npm install` and `npm run dev`
from `frontend/`; run the API with `uvicorn main:app --reload` from the
repository root. Set local backend variables in the root `.env`. To test the
same-origin service routing locally, use the Vercel CLI from the repository
root with `vercel dev`.
