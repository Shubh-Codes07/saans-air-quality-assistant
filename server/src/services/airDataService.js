import { z } from 'zod';
import {
  AIR_REQUEST_TIMEOUT_MS,
  AIR_CACHE_TTL_MS,
  FORECAST_HOURS,
} from '../config/constants.js';
import { AppError } from '../lib/errors.js';

/**
 * Open-Meteo API base URLs.
 * Note: Air quality values are modeled estimates on the US AQI scale
 * and may differ from local ground monitoring stations such as CPCB.
 */
export const OPEN_METEO_GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
export const OPEN_METEO_AIR_QUALITY_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';

/**
 * In-memory TTL cache for air quality responses, keyed by rounded coordinates.
 */
const airQualityCache = new Map();

/**
 * Clears the in-memory air quality cache (primarily for testing).
 */
export function clearAirQualityCache() {
  airQualityCache.clear();
}

/**
 * Creates a typed operational 502 error for upstream air/geocoding provider failures.
 *
 * @param {string} message
 * @returns {Error}
 */
function createProviderError(message) {
  return new AppError(message, 502, 'AIR_PROVIDER_ERROR');
}

const geocodingResponseSchema = z.object({
  results: z
    .array(
      z.object({
        name: z.string(),
        admin1: z.string().optional().nullable(),
        country: z.string().optional().nullable(),
        latitude: z.number(),
        longitude: z.number(),
        timezone: z.string().optional().nullable(),
      }),
    )
    .optional()
    .default([]),
});

const nullableNumArray = z.array(z.number().nullable());

const airQualityResponseSchema = z.object({
  timezone: z.string().optional(),
  current: z.object({
    time: z.string(),
    pm2_5: z.number().nullable().optional(),
    pm10: z.number().nullable().optional(),
    nitrogen_dioxide: z.number().nullable().optional(),
    sulphur_dioxide: z.number().nullable().optional(),
    carbon_monoxide: z.number().nullable().optional(),
    ozone: z.number().nullable().optional(),
    us_aqi: z.number().nullable().optional(),
  }),
  hourly: z.object({
    time: z.array(z.string()),
    pm2_5: nullableNumArray.optional(),
    pm10: nullableNumArray.optional(),
    nitrogen_dioxide: nullableNumArray.optional(),
    sulphur_dioxide: nullableNumArray.optional(),
    carbon_monoxide: nullableNumArray.optional(),
    ozone: nullableNumArray.optional(),
    us_aqi: nullableNumArray.optional(),
  }),
});

/**
 * Fetches JSON from an upstream URL with an 8-second AbortController timeout.
 *
 * @param {string} url
 * @param {string} providerLabel
 * @returns {Promise<unknown>}
 */
async function fetchWithTimeout(url, providerLabel) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), AIR_REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw createProviderError(`${providerLabel} is temporarily unavailable (HTTP ${response.status}).`);
    }
    return await response.json();
  } catch (err) {
    if (err.isOperational) throw err;
    if (err.name === 'AbortError') {
      throw createProviderError(`${providerLabel} request timed out. Please try again.`);
    }
    throw createProviderError(`Unable to reach ${providerLabel}. Please try again later.`);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Searches cities via Open-Meteo Geocoding API (up to 5 results).
 *
 * @param {string} query
 * @returns {Promise<Array<{ name: string, admin1: string | null, country: string | null, latitude: number, longitude: number, timezone: string }>>}
 */
export async function searchCities(query) {
  const url = `${OPEN_METEO_GEOCODING_URL}?name=${encodeURIComponent(query)}&count=5&language=en&format=json`;
  const raw = await fetchWithTimeout(url, 'City geocoding service');

  const parsed = geocodingResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw createProviderError('Received an unexpected response from the city geocoding service.');
  }

  return parsed.data.results.slice(0, 5).map((item) => ({
    name: item.name,
    admin1: item.admin1 ?? null,
    country: item.country ?? null,
    latitude: item.latitude,
    longitude: item.longitude,
    timezone: item.timezone || 'UTC',
  }));
}

/**
 * Fetches current and 48-hour forecast air quality data from Open-Meteo.
 * Results are cached in memory for 15 minutes keyed by rounded coordinates.
 *
 * @param {number} lat
 * @param {number} lon
 * @param {string} [timezone='auto']
 * @returns {Promise<{
 *   source: string,
 *   fetchedAt: string,
 *   timezone: string,
 *   current: Object,
 *   hourly: Array<Object>
 * }>}
 */
export async function fetchAirQuality(lat, lon, timezone = 'auto') {
  const cacheKey = `${Number(lat).toFixed(2)},${Number(lon).toFixed(2)}`;
  const cached = airQualityCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.value;
  }

  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current: 'pm2_5,pm10,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide,ozone,us_aqi',
    hourly: 'pm2_5,pm10,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide,ozone,us_aqi',
    forecast_hours: String(FORECAST_HOURS),
    timezone: 'auto',
  });

  const url = `${OPEN_METEO_AIR_QUALITY_URL}?${params.toString()}`;
  const raw = await fetchWithTimeout(url, 'Air quality data service');

  const parsed = airQualityResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw createProviderError('Received malformed air quality data from Open-Meteo.');
  }

  const { current, hourly, timezone: resolvedTz } = parsed.data;
  const hourlyLength = Math.min(hourly.time.length, FORECAST_HOURS);
  const normalizedHourly = [];

  for (let i = 0; i < hourlyLength; i += 1) {
    normalizedHourly.push({
      time: hourly.time[i],
      aqi: hourly.us_aqi?.[i] ?? null,
      pm2_5: hourly.pm2_5?.[i] ?? null,
      pm10: hourly.pm10?.[i] ?? null,
      no2: hourly.nitrogen_dioxide?.[i] ?? null,
      so2: hourly.sulphur_dioxide?.[i] ?? null,
      co: hourly.carbon_monoxide?.[i] ?? null,
      o3: hourly.ozone?.[i] ?? null,
    });
  }

  const normalized = {
    source: 'Open-Meteo',
    fetchedAt: new Date().toISOString(),
    timezone: resolvedTz || timezone || 'UTC',
    current: {
      time: current.time,
      aqi: current.us_aqi ?? null,
      pm2_5: current.pm2_5 ?? null,
      pm10: current.pm10 ?? null,
      no2: current.nitrogen_dioxide ?? null,
      so2: current.sulphur_dioxide ?? null,
      co: current.carbon_monoxide ?? null,
      o3: current.ozone ?? null,
    },
    hourly: normalizedHourly,
  };

  airQualityCache.set(cacheKey, {
    value: normalized,
    expiresAt: Date.now() + AIR_CACHE_TTL_MS,
  });

  return normalized;
}

