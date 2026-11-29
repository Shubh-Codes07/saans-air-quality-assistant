/**
 * Centralized operational constants for the Saans backend.
 */

/** Global IP rate limit: allows normal SPA traffic while blocking automated floods. */
export const GLOBAL_RATE_LIMIT = {
  windowMs: 15 * 60 * 1000,
  max: 300,
};

/** Household CRUD rate limit per authenticated user. */
export const HOUSEHOLDS_RATE_LIMIT = {
  windowMs: 15 * 60 * 1000,
  max: 120,
};

/** Geocoding search rate limit per user (debounced 350ms on client). */
export const GEO_SEARCH_RATE_LIMIT = {
  windowMs: 60 * 1000,
  max: 30,
};

/** AI plan generation rate limit keyed by user ID + IP to protect Gemini quota. */
export const AI_PLAN_RATE_LIMIT = {
  windowMs: 15 * 60 * 1000,
  max: 30,
};

/** Public community share endpoint rate limit per IP. */
export const SHARED_RATE_LIMIT = {
  windowMs: 15 * 60 * 1000,
  max: 60,
};

/** Open-Meteo HTTP timeout (8s) so upstream stalls fail fast to friendly unavailable UI. */
export const AIR_REQUEST_TIMEOUT_MS = 8000;

/** 15-minute coordinate-rounded cache balances air data freshness with upstream etiquette. */
export const AIR_CACHE_TTL_MS = 15 * 60 * 1000;

/** Gemini structured JSON timeout (15s) before falling back to deterministic catalog. */
export const AI_REQUEST_TIMEOUT_MS = 15000;

/** 3-hour plan cache per household, local date, and language to avoid redundant LLM calls. */
export const PLAN_CACHE_MAX_AGE_MS = 3 * 60 * 60 * 1000;

/** Maximum households per user to prevent abuse of guest/free accounts. */
export const MAX_HOUSEHOLDS_PER_USER = 3;

/** Open-Meteo forecast window (48h) and daily summary horizon (24h). */
export const FORECAST_HOURS = 48;
export const TODAY_HOURS = 24;

/** 24 random bytes (48 hex chars) for unguessable community share tokens. */
export const SHARE_TOKEN_BYTES = 24;

/** Milliseconds in one 24-hour day, used for date lookback windows. */
export const MS_PER_DAY = 24 * 60 * 60 * 1000;

