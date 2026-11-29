import { fetchAirQuality } from './airDataService.js';
import { TODAY_HOURS } from '../config/constants.js';
import { evaluateAirWindows } from '../../../shared/airRules.js';

/**
 * Fetches live Open-Meteo air data for a household and builds the 24h summary and activity windows.
 * Returns a structured unavailable payload (never throws) if the upstream air provider fails.
 *
 * @param {Object} household
 * @returns {Promise<Object>}
 */
export async function getHouseholdTodayReport(household) {
  let air;
  try {
    air = await fetchAirQuality(household.latitude, household.longitude, household.timezone);
  } catch (providerErr) {
    return {
      household,
      air: {
        available: false,
        source: 'Open-Meteo',
        message:
          providerErr.message ||
          'Air quality data is currently unavailable. Please try again shortly.',
      },
      summary: null,
      windows: null,
    };
  }

  const next24h = air.hourly.slice(0, TODAY_HOURS);
  const { summary, windows } = evaluateAirWindows(next24h, household);

  return {
    household,
    air: {
      available: true,
      source: air.source,
      fetchedAt: air.fetchedAt,
      timezone: air.timezone,
      current: air.current,
      hourly: next24h,
    },
    summary,
    windows,
  };
}

