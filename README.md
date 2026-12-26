# BingStack

BingStack is a student course community for finding classes, sharing notes, and discussing coursework. This repository contains the Next.js frontend and its Supabase-backed API routes.

## Tech stack

- Next.js 16 App Router
- React 19 and TypeScript 5
- Tailwind CSS 4
- Supabase Auth, Postgres, and `@supabase/ssr`
- AWS SDK for JavaScript v3 (`@aws-sdk/client-s3`) for Supabase Storage's S3-compatible API

## Requirements

- Node.js 20.9 or newer
- npm
- A Supabase project for authentication and course data

## Local development

1. Install dependencies:

   ```bash
   npm ci
   ```

2. Create a local environment file and fill in the values from your Supabase project:

   ```bash
   cp .env.example .env.local
   ```

3. Apply the SQL files in `supabase/migrations/` to the project. The auth routes depend on the `consume_auth_rate_limit` RPC created by the auth rate-limit migrations.

4. Start the frontend:

   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000).

Useful project commands:

```bash
npm run dev    # development server with hot reload
npm run lint   # ESLint
npm run build  # production build
npm run start  # serve a production build
```

## Environment variables

`.env.example` lists the variables used by this project. Copy it to `.env.local` and replace the placeholders. Never commit `.env.local` or put secret keys behind a `NEXT_PUBLIC_` name.

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL. This URL is public configuration. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Supabase publishable key used by the server-side session client. It is safe to expose; protect data with Supabase RLS. |
| `SUPABASE_SECRET_KEY` | Yes for auth routes | Server-only Supabase secret key used by the admin client and auth rate limiting. Never expose it to the browser. |
| `SUPABASE_S3_ENDPOINT` | When using the S3 client | Supabase Storage S3 endpoint, usually `https://<project-ref>.supabase.co/storage/v1/s3`. |
| `SUPABASE_S3_REGION` | When using the S3 client | S3 region configured for the Supabase project. |
| `SUPABASE_S3_ACCESS_KEY_ID` | When using the S3 client | S3 access key ID from Supabase Storage settings. |
| `SUPABASE_S3_SECRET_ACCESS_KEY` | When using the S3 client | S3 secret access key from Supabase Storage settings. Never use the Supabase publishable or secret key here. |
| `SUPABASE_JWKS_URL` | Optional | JWT key-set URL for a companion service. The frontend does not currently read this variable. |
| `BINGSTACK_AUTH_ORIGIN` | Optional | Origin used by the configured course rewrite; defaults to `http://127.0.0.1:8080`. |

The S3 client lives in `lib/supabase/s3.ts`, is server-only, and enables path-style addressing for Supabase Storage. The client is configured for future storage operations; this frontend does not currently expose upload or download endpoints.

## Pages and API endpoints

### Pages

| Path | Description |
| --- | --- |
| `/` | Landing page and course preview |
| `/courses` | Searchable course directory |
| `/auth/signup` | Account registration |
| `/auth/login` | Account login |

### API

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/courses` | Return the course list as `{ "courses": [...] }`. |
| `POST` | `/api/auth/signup` | Create an account. Accepts JSON `{ "email", "password", "username" }`; responds with `201` and whether email verification is required. |
| `POST` | `/api/auth/login` | Sign in with JSON `{ "email", "password" }`; responds with `200` on success. |
| `GET` | `/api/auth/session` | Return the current session user, or `401` with `{ "user": null }` when signed out. |
| `DELETE` | `/api/auth/session` | Sign out the current device; responds with `204` on success. |

Auth requests use Supabase cookie-based sessions. Account creation and login are rate limited by IP and email using the `consume_auth_rate_limit` database function.

## Project layout

```text
app/                  Pages, shared UI, and API route handlers
lib/supabase/         Supabase clients, including the server-only S3 client
lib/types.ts          Shared application types
supabase/migrations/  Database migrations required by the app
```

## Deployment notes

Set the same environment variables in the hosting provider. Keep Supabase secret and S3 credentials server-only, and serve production over HTTPS so session cookies can be stored securely. Apply the database migrations before enabling signup and login.
