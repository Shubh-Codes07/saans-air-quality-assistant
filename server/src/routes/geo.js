import { Router } from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { z } from 'zod';
import { requireAuth } from '../middleware/requireAuth.js';
import { searchCities } from '../services/airDataService.js';
import { GEO_SEARCH_RATE_LIMIT } from '../config/constants.js';

export const geoRouter = Router();

const geoSearchLimiter = rateLimit({
  windowMs: GEO_SEARCH_RATE_LIMIT.windowMs,
  max: GEO_SEARCH_RATE_LIMIT.max,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id || ipKeyGenerator(req.ip),
  message: {
    success: false,
    error: {
      message: 'Too many city search requests. Please wait a minute and try again.',
      code: 'RATE_LIMIT_EXCEEDED',
    },
  },
});

const geoQuerySchema = z.object({
  q: z
    .string({ required_error: 'Search query q is required' })
    .trim()
    .min(2, 'Search query must be at least 2 characters')
    .max(80, 'Search query must be 80 characters or less'),
});

geoRouter.use(requireAuth);

/**
 * GET /api/geo/search?q=...
 * Searches cities via Open-Meteo Geocoding API (up to 5 results).
 */
geoRouter.get('/search', geoSearchLimiter, async (req, res, next) => {
  try {
    const parsed = geoQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: {
          message: parsed.error.issues[0]?.message || 'Invalid search query',
          code: 'VALIDATION_ERROR',
        },
      });
    }

    const results = await searchCities(parsed.data.q);
    return res.status(200).json({
      success: true,
      data: results,
    });
  } catch (err) {
    return next(err);
  }
});
