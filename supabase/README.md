# ViceHub Supabase backend

This directory contains the replacement for the Railway FastAPI service.

## Required production secrets

Configure these in Supabase Edge Function Secrets. Never commit their values.

- `JWT_SECRET`
- `GROQ_API_KEY`
- `GROQ_MODEL`
- `RESEND_API_KEY`
- `SENDER_EMAIL`
- `PUBLIC_SITE_URL`
- `CORS_ORIGINS`

`SUPABASE_URL` and `SUPABASE_SECRET_KEYS` are supplied automatically by
Supabase. Blog images use the `blog-images` Storage bucket created by the
schema migration.

## Optional production secrets

- `ADMIN_EMAIL` and `ADMIN_PASSWORD` can bootstrap an administrator when the
  `admin_users` table is empty.
- `FRONTEND_DEPLOY_HOOK_URL` can trigger a Vercel rebuild when a published
  article changes.

## Compatibility

The `vicehub-api` function preserves the existing frontend API routes and
response shapes. Vercel can route `/api/:path*` to:

```text
https://<project-ref>.supabase.co/functions/v1/vicehub-api/:path*
```

Keep the Railway rewrite active until the Supabase database, storage, secrets,
and every end-to-end test pass.
