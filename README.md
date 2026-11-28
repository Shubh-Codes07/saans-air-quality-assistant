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
