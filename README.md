# Saans 🌬️

**GenAI-powered Urban Air Quality Assistant** — built for **Google PromptWars Challenge 6**:
> *"Create a GenAI-powered assistant that helps families and communities navigate severe winter smog and urban air pollution. The application should suggest low-emission daily routines, indoor air quality hacks, and sustainable alternatives tailored to their location and lifestyle, while clearly explaining the direct impact of their choices."*

Saans ("breath" in Hindi) turns live air quality forecasts and coarse household context into an actionable daily plan—never just a raw AQI number.

---

## ⚡ How to Evaluate in 60 Seconds

1. **Open the app** (live link or `http://localhost:5173`) and click **"Try the demo"** for instant one-click guest access—no signup required.
2. **Complete the 3-step Setup Wizard**: Search any city (or pick a quick-pick like Delhi or Bengaluru), select household sensitivities (children, older adults 60+, breathing sensitivity), and choose commute, cooking fuel, heating, purifier, and language (`English`, `हिन्दी`, `ಕನ್ನಡ`).
3. **Explore the dashboard**:
   - **Today**: View current US AQI (paired with band label, icon, and plain-language meaning), dominant pollutant, 24-hour forecast strip, safe vs. avoid time windows, and **"Share with your community"**.
   - **Plan**: View low-emission daily routines with effort badges, `When` windows, Health/Cost/Emissions impact chips, **Assumptions** disclosures, and **Mark as done** toggles.
   - **Indoor**: Ventilation timing, cooking/heating adjustments, and low-cost indoor air fixes.
   - **Swaps**: Realistic commute and fuel alternatives with conservative ₹ and emissions impact ranges.
   - **Impact**: 7-day completion strip, streak, and weekly aggregated cost, health, and emissions estimates.
   - **Community (`/c/:shareToken`)**: Open the copied share link in an incognito window to see the public neighbourhood view (no login needed, standard thresholds only).

---

## Challenge Alignment & Features

| Requirement | Implementation in Saans |
| --- | --- |
| **Low-emission daily routines** | Deterministic safe vs. avoid windows for outdoor exercise, commuting, children's play, and ventilation + personalized routine cards |
| **Indoor air quality hacks** | Ventilation timing, kitchen exhaust, damp-mopping, smoke-source avoidance, gap sealing, HEPA upkeep, and attended DIY box-fan filter guidance |
| **Sustainable alternatives** | Tailored commute (metro/carpool/WFH/short-trip walk) and clean-cooking/heating swaps |
| **Clear impact explanations** | Every card shows Health, Cost (₹ range), and Emissions chips + expandable **Assumptions**, grounded strictly in `/shared/actionCatalog.js` |
| **Multilingual support** | English default with Hindi (`hi`) and Kannada (`kn`) AI-personalized plan output |

---

## Architecture

```mermaid
flowchart LR
  Client["React + Vite Client"] -->|"Bearer JWT"| API["Express API (/api)"]
  API -->|"15m cache, 8s timeout"| OpenMeteo["Open-Meteo Air & Geocoding"]
  API -->|"Pure functions"| Engine["Risk Engine (/shared/airRules.js)"]
  Engine -->|"Summary & Windows"| Selector["Action Selector (/shared/actionSelector.js)"]
  Catalog["Action Catalog (/shared/actionCatalog.js)"] --> Selector
  Selector -->|"JSON Data Block"| Gemini["Gemini API (server-only)"]
  Gemini -->|"Zod + Content Guards"| Merge["Server Merge & Fallback"]
  Catalog -->|"Impact Numbers & Assumptions"| Merge
  Merge -->|"RLS"| Supabase["Supabase Postgres & Auth"]
```

- **Deterministic Risk Engine (`/shared/airRules.js`)**: Pure functions compute AQI bands (`good` → `hazardous`), household sensitivity (stricter thresholds for children/elders/breathing sensitivity), dominant pollutant, and contiguous safe/avoid windows.
- **Grounded Action Catalog (`/shared/actionCatalog.js`)**: All ₹ cost ranges, emissions levels, health exposure levels, and assumptions live exclusively here. Gemini never invents numbers or time windows.
- **AI Personalization & Guards (`server/src/services/planService.js`)**: Requests strict JSON from Gemini, strips unknown keys, restores missing items, rejects banned medical or inaccurate mask claims, and falls back deterministically if Gemini is unavailable. Server logs record `[PLAN] source=gemini|fallback language=...` without logging personal data.

---

## Safety, Honesty & Security

- **Data Source & Limits**: Air quality data comes from the **Open-Meteo Air Quality API**. Values are **modeled estimates on the US AQI scale** and may differ from local ground monitoring stations such as CPCB. Data source and `fetchedAt` timestamp are always shown; provider failures surface a clear unavailable state.
- **Estimate Labelling**: All cost, health, and emissions figures are conservative ranges labelled as estimates, with visible assumptions.
- **Medical Disclaimer & Mask Accuracy**: All guidance is general environmental information, not medical advice. Users are never advised to stop or change medication, and mask guidance accurately states that only a well-fitted N95/FFP2 respirator meaningfully filters PM2.5.
- **Privacy & Security**:
  - Stores only city, coordinates, and coarse household flags (no exact street address, no medical records).
  - Service role key and Gemini API key are strictly server-only.
  - `helmet`, strict `CORS_ORIGIN` (wildcards `*` ignored in production), `100kb` JSON/urlencoded body limit, `X-Request-Id` request correlation, Zod input validation, and rate limiting (`aiPlanLimiter` keyed by user ID + IP).
  - `client/vercel.json` sets `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY`, `Permissions-Policy`, `Strict-Transport-Security`, and `Content-Security-Policy-Report-Only`. CSP is deployed in `Report-Only` mode first so any third-party Supabase/API/font host issues appear in browser DevTools without breaking live users; once verified in production, rename the header key to `Content-Security-Policy` to enforce it.
  - Row Level Security (RLS) on `aq_households`, `aq_plans`, and `aq_actions`; 3-household cap per user.
  - Public `/api/shared/:shareToken` uses 48-char cryptographic tokens and returns strictly whitelisted city & standard-household fields.
  - See [SECURITY.md](SECURITY.md) for vulnerability reporting and security design details.

---

## API Endpoints

All endpoints require `Authorization: Bearer <supabase_access_token>` unless marked public.

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Public service health check |
| `GET` | `/api/geo/search?q=...` | City search via Open-Meteo Geocoding (up to 5 results) |
| `POST` | `/api/households` | Create household (max 3 per user) |
| `GET` | `/api/households` | List user's households |
| `GET` | `/api/households/:id` | Get owned household |
| `PATCH` | `/api/households/:id` | Update owned household |
| `DELETE` | `/api/households/:id` | Delete owned household |
| `POST` | `/api/households/:id/regenerate-share-token` | Rotate cryptographic share token |
| `GET` | `/api/households/:id/today` | Live 24h air data, deterministic summary, and safe/avoid windows |
| `POST` | `/api/households/:id/plan` | Generate or return cached (<3h) AI-personalized daily plan |
| `GET` | `/api/households/:id/plan?language=...` | Fetch today's stored plan (404 if not generated yet) |
| `POST` | `/api/households/:id/actions` | Mark a catalog action as done today |
| `DELETE` | `/api/households/:id/actions/:actionKey` | Unmark a catalog action for today |
| `GET` | `/api/households/:id/actions?days=7` | Completed action keys grouped by date |
| `GET` | `/api/shared/:shareToken` | **Public**, rate-limited community air view |

---

## Testing & Coverage

```bash
npm run lint      # ESLint across client & server (0 warnings)
npm run typecheck # JSDoc / checkJs static checks via jsconfig.json
npm test          # Vitest + Testing Library + Supertest + vitest-axe
npm run coverage  # V8 coverage reports for client & server
npm run build     # Vite production build
```

CI (`.github/workflows/ci.yml`) automatically runs install, lint, typecheck, test, build, and `npm audit --omit=dev --audit-level=high` on every push and pull request using Node LTS. Dependabot (`.github/dependabot.yml`) keeps npm and GitHub Actions dependencies up to date weekly.

Test suites cover:
- **Security & API guardrails** (`server/src/test/security.test.js`): IDOR 404 isolation across all household-scoped endpoints, public share token privacy whitelist, rate limiting (`429`), oversized body rejection (`413`), CORS enforcement (`403`), `X-Request-Id` headers, and Zod validation.
- **Client contexts, hooks & user flows**: `AuthContext`, `HouseholdContext`, `useHouseholdPlan`, `useTheme`, component branch tests, accessibility (`vitest-axe`), and an end-to-end mocked user flow (`Setup` → `Today` → `Plan` → `Impact`).

**Latest Verified Totals** (enforced via V8 coverage thresholds in `client/vite.config.js` and `server/vitest.config.js`):
- **Client**: 19 test files, 61 tests passing (including 5 `vitest-axe` checks with 0 violations); **87.44% statements / 88.97% lines** (thresholds: 81% stmts / 82% lines).
- **Server**: 13 test files, 61 tests passing; **90.36% statements / 92.02% lines** (services **94.18% statements / 95.56% lines**; thresholds: 84% stmts / 86% lines).

---

## Project Structure

```text
├── .github/workflows/ci.yml  # CI pipeline (lint, typecheck, test, build, npm audit)
├── .editorconfig             # Editor formatting rules matching Prettier
├── jsconfig.json             # checkJs / JSDoc static typecheck config
├── SECURITY.md               # Security policy & vulnerability disclosure
├── shared/                   # Shared Zod schemas, risk engine, catalog/ (routines, indoor, swaps), selector, impact aggregator, JSDoc types
├── client/                   # React + Vite frontend (lib/, hooks/, pages/setup/*, pages/components/*, pages/dashboard/components/*)
├── server/                   # Express API backend (config/constants, lib/errors, middleware/, routes/routeHelpers, services/)
└── supabase/migrations/      # Postgres schema & RLS migrations
```

---

## Setup & Deployment

### Environment Variables

- **Frontend (`client/.env`)**: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_URL`
- **Backend (`server/.env`)**: `PORT`, `CORS_ORIGIN`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`

### Database Migration

Apply `supabase/migrations/00002_saans_schema.sql` in the Supabase SQL Editor (creates `aq_households`, `aq_plans`, `aq_actions` with RLS enabled without modifying existing tables).

### Deployment Notes

- **Frontend**: Deploy `client/` to Vercel (`client/vercel.json` handles SPA rewrites).
- **Backend**: Deploy `server/` to Render, Railway, or Cloud Run. Note: Render's free tier may spin down when idle and take up to ~1 minute to wake on the first request.

## License

MIT
