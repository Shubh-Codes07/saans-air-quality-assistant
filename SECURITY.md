# Security Policy

## Supported Versions

| Version | Supported |
| --- | --- |
| `1.x` (main) | Yes |

## Reporting a Vulnerability

If you discover a security issue in Saans, please **open a private GitHub Security Advisory** on this repository rather than filing a public issue. Include steps to reproduce, affected files/routes, and any suggested remediation.

## Scope

- Express API (`server/src/`)
- React client (`client/src/`, `client/vercel.json`)
- Shared validation, risk engine, and catalog (`shared/`)
- Supabase SQL migrations & RLS policies (`supabase/migrations/`)

## Security Design Summary

- **Server-side secrets**: `SUPABASE_SERVICE_ROLE_KEY` and `GEMINI_API_KEY` are strictly server-only and validated on startup via Zod.
- **Authentication & Ownership**: All household, geo, plan, and action routes require a verified Supabase Bearer JWT (`requireAuth`) and enforce `owner_id = req.user.id` in queries alongside Postgres RLS policies on `aq_households`, `aq_plans`, and `aq_actions`.
- **Rate Limiting**: Global IP rate limiting plus per-user/IP limits on geocoding, household CRUD, AI plan generation, and the public `/api/shared/:shareToken` endpoint.
- **Input & Output Guards**: Zod validation on request bodies/params/queries, 100 KB JSON body limit, prompt-injection-hardened Gemini JSON data blocks, and banned-content rejection for medical/mask misinformation.
- **Share Token Whitelist**: `/api/shared/:shareToken` uses 192-bit cryptographic tokens (`24` random bytes) and returns only whitelisted city and standard-household fields.
- **Production Hardening Note**: Enable Supabase **CAPTCHA** and **anonymous sign-in rate limits** in the Supabase Dashboard under **Authentication → Providers / Attack Protection** before public production launch.

