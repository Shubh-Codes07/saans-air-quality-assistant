# Saans 🌬️

**GenAI-powered Urban Air Quality Assistant** — built for Google PromptWars Challenge 6.

Saans ("breath" in Hindi) helps families and communities navigate severe winter smog and urban air pollution. Instead of showing only a raw AQI number, Saans combines real air quality forecast data with your household details to provide low-emission daily routines, indoor air quality hacks, and sustainable habit swaps—each with estimated health, cost (₹), and emissions impacts.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19 · Vite · React Router · CSS Modules |
| Backend | Node.js · Express |
| Database | Supabase (Postgres with RLS + Auth) |
| AI | Google Gemini API (server-only, structured JSON with Zod + deterministic fallback) |
| Validation | Zod (shared) |
| Testing | Vitest · Supertest · Testing Library |

## Getting Started

### Prerequisites

- Node.js ≥ 18
- A [Supabase](https://supabase.com) project (with **Anonymous sign-ins** enabled under Authentication > Providers for the guest demo)
- A [Google AI Studio](https://aistudio.google.com) Gemini API key (optional — deterministic fallbacks work offline)

### 1. Install dependencies

```bash
# Client
cd client && npm install

# Server
cd ../server && npm install
```

### 2. Set up environment variables

```bash
cp client/.env.example client/.env
cp server/.env.example server/.env
```

#### Frontend (`client/.env`)

| Variable | Description | Exposed to Browser? |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Supabase project URL (`https://xyz.supabase.co`) | Yes (public) |
| `VITE_SUPABASE_ANON_KEY` | Supabase anonymous public key | Yes (public, protected by RLS) |
| `VITE_API_URL` | Backend Express API base URL (default `http://localhost:3001/api`) | Yes (public) |

#### Backend (`server/.env`)

| Variable | Description | Exposed to Browser? |
| --- | --- | --- |
| `PORT` | HTTP port for the Express API (default: `3001`) | **No (server-only)** |
| `CORS_ORIGIN` | Allowed frontend origin(s), comma-separated in production | **No (server-only)** |
| `SUPABASE_URL` | Supabase project URL | **No (server-only)** |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service-role secret key | **No (server-only, confidential)** |
| `GEMINI_API_KEY` | Google Gemini API key | **No (server-only, confidential)** |
| `GEMINI_MODEL` | Google Gemini model name (default: `gemini-2.5-flash`) | **No (server-only)** |

### 3. Apply database migrations

Run `supabase/migrations/00002_saans_schema.sql` in your Supabase SQL Editor (or via `supabase db push`). This creates `aq_households`, `aq_plans`, and `aq_actions` with Row Level Security enabled, without modifying any existing tables.

### 4. Run locally

```bash
# Terminal 1 — API server
npm run dev:server

# Terminal 2 — Frontend
npm run dev:client
```

### 5. Run lint, tests, and build

```bash
# Lint client & server
npm run lint

# Run all client & server tests
npm test

# Production build
npm run build
```

## API Endpoints

All endpoints below require `Authorization: Bearer <supabase_access_token>` unless noted otherwise.

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Public service health check |
| `GET` | `/api/geo/search?q=...` | Search cities via Open-Meteo Geocoding API (up to 5 results) |
| `POST` | `/api/households` | Create a household (max 3 per user) |
| `GET` | `/api/households` | List authenticated user's households |
| `GET` | `/api/households/:id` | Get a single owned household |
| `PATCH` | `/api/households/:id` | Update an owned household |
| `DELETE` | `/api/households/:id` | Delete an owned household |
| `POST` | `/api/households/:id/regenerate-share-token` | Rotate cryptographic share token |
| `GET` | `/api/households/:id/today` | Live Open-Meteo air data (24h), deterministic risk summary, and safe/avoid windows |
| `POST` | `/api/households/:id/plan` | Generate or return cached (<3h) AI-personalized daily plan (supports `language` and `force`) |
| `GET` | `/api/households/:id/plan` | Fetch today's stored plan for the household (returns 404 if not generated yet) |
| `POST` | `/api/households/:id/actions` | Mark a catalog action as done today |
| `DELETE` | `/api/households/:id/actions/:actionKey` | Unmark a catalog action for today |
| `GET` | `/api/households/:id/actions?days=7` | Fetch completed action keys grouped by date |
| `GET` | `/api/shared/:shareToken` | Public, rate-limited community air view (whitelisted city & standard-household data only) |

### How Plans & Impact Estimates Are Grounded

1. **Deterministic Risk Engine (`/shared/airRules.js`)**: Computes the household's sensitivity, AQI band, dominant pollutant, and safe/avoid activity windows from real Open-Meteo forecast data.
2. **Curated Action Catalog (`/shared/actionCatalog.js`)**: Selects tailored actions across routines, indoor hacks, and sustainable swaps. **All cost ranges (in ₹), emissions estimates, health exposure levels, and assumptions live strictly in this catalog.**
3. **AI Personalization & Safety Guards (`server/src/services/planService.js`)**: Gemini personalizes the wording and translates into English, Hindi, or Kannada using only the engine summary and selected catalog items. Server-side guards strip unknown keys, preserve catalog impact numbers/windows verbatim, and reject any banned medical or inaccurate mask claims (falling back to the deterministic catalog if needed). Every plan generation logs `[PLAN] source=gemini|fallback language=...` on the server without personal data.

### Air Quality Data Note

Air quality readings and 48-hour forecasts are fetched server-side from the **Open-Meteo Air Quality API** with a 15-minute coordinate-rounded cache and 8-second timeout. Values are **modeled estimates on the US AQI scale** and may differ from local ground monitoring stations such as CPCB.

## Project Structure

```
├── client/           # React + Vite frontend
├── server/           # Express API backend
├── supabase/
│   └── migrations/   # Postgres migration SQL files
├── .eslintrc.json
├── .prettierrc
└── README.md
```

## License

MIT
