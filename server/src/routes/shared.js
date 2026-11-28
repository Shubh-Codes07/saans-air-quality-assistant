import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { supabaseAdmin } from '../lib/supabase.js';
import { fetchAirQuality } from '../services/airDataService.js';
import { SHARED_RATE_LIMIT, TODAY_HOURS } from '../config/constants.js';
import { classifyAqi, findSafeWindows, summarizeDay } from '../../../shared/airRules.js';
import { ACTION_CATALOG_BY_KEY } from '../../../shared/actionCatalog.js';

export const sharedRouter = Router();

const sharedLimiter = rateLimit({
  windowMs: SHARED_RATE_LIMIT.windowMs,
  max: SHARED_RATE_LIMIT.max,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      message: 'Too many requests. Please try again later.',
      code: 'RATE_LIMIT_EXCEEDED',
    },
  },
});

const STANDARD_HOUSEHOLD = {
  has_children: false,
  has_elderly: false,
  has_breathing_sensitivity: false,
};

const COMMUNITY_ACTION_KEYS = [
  'never_burn_waste_or_leaves',
  'swap_to_public_transport_or_carpool',
  'switch_off_engine_at_signals',
  'avoid_traffic_roadside_smoke',
  'wet_mop_damp_dust',
];

const SHARE_TOKEN_RE = /^[a-f0-9]{16,128}$/i;

/**
 * GET /api/shared/:shareToken
 * Public, rate-limited community air quality view.
 * Returns strictly whitelisted city & standard-household fields—never coordinates,
 * owner_id, household flags, language, or private plan content.
 */
sharedRouter.get('/:shareToken', sharedLimiter, async (req, res, next) => {
  try {
    const { shareToken } = req.params;
    if (!shareToken || !SHARE_TOKEN_RE.test(shareToken)) {
      return res.status(404).json({
        success: false,
        error: { message: 'Community air plan not found.', code: 'NOT_FOUND' },
      });
    }

    const { data: hh, error } = await supabaseAdmin
      .from('aq_households')
      .select('city_name, country, latitude, longitude, timezone')
      .eq('share_token', shareToken)
      .maybeSingle();

    if (error) throw error;

    if (!hh) {
      return res.status(404).json({
        success: false,
        error: { message: 'Community air plan not found.', code: 'NOT_FOUND' },
      });
    }

    let air;
    try {
      air = await fetchAirQuality(hh.latitude, hh.longitude, hh.timezone);
    } catch {
      return res.status(502).json({
        success: false,
        error: {
          message: 'Live air quality data is temporarily unavailable.',
          code: 'AIR_PROVIDER_ERROR',
        },
        data: {
          city_name: hh.city_name,
          country: hh.country ?? null,
          air: {
            available: false,
            source: 'Open-Meteo',
          },
        },
      });
    }

    const next24h = air.hourly.slice(0, TODAY_HOURS);
    const summary = summarizeDay(next24h, STANDARD_HOUSEHOLD);
    const currentCls = classifyAqi(air.current?.aqi);

    const communityActions = COMMUNITY_ACTION_KEYS.map((key) => ACTION_CATALOG_BY_KEY[key])
      .filter(Boolean)
      .map((item) => ({
        key: item.key,
        title: item.title_en,
        action: item.action_en,
        why_it_helps: item.why_it_helps_en,
        effort: item.effort,
        impact: item.impact,
      }));

    return res.status(200).json({
      success: true,
      data: {
        city_name: hh.city_name,
        country: hh.country ?? null,
        air: {
          available: true,
          source: air.source,
          fetchedAt: air.fetchedAt,
          timezone: air.timezone,
          current_aqi:
            air.current?.aqi !== null && air.current?.aqi !== undefined
              ? Math.round(air.current.aqi)
              : null,
          band: currentCls.band,
          band_label: currentCls.label,
          dominant_pollutant: summary.dominantPollutant
            ? {
                key: summary.dominantPollutant.key,
                label: summary.dominantPollutant.label,
                value: summary.dominantPollutant.value,
                unit: summary.dominantPollutant.unit,
              }
            : null,
        },
        windows: {
          outdoor_exercise: findSafeWindows(next24h, STANDARD_HOUSEHOLD, 'outdoor_exercise'),
          ventilation: findSafeWindows(next24h, STANDARD_HOUSEHOLD, 'ventilation'),
        },
        community_actions: communityActions,
      },
    });
  } catch (err) {
    return next(err);
  }
});

