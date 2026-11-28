import crypto from 'crypto';
import { Router } from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { z } from 'zod';
import { supabaseAdmin } from '../lib/supabase.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { fetchAirQuality } from '../services/airDataService.js';
import { householdSchema, householdUpdateSchema } from '../../../shared/householdSchemas.js';
import { ACTIVITIES, findSafeWindows, summarizeDay } from '../../../shared/airRules.js';
import { plansRouter } from './plans.js';
import { actionsRouter } from './actions.js';

export const householdsRouter = Router();

const MAX_HOUSEHOLDS_PER_USER = 3;

const HOUSEHOLD_SAFE_FIELDS = [
  'id',
  'city_name',
  'country',
  'latitude',
  'longitude',
  'timezone',
  'has_children',
  'has_elderly',
  'has_breathing_sensitivity',
  'commute_mode',
  'cooking_fuel',
  'heating_method',
  'has_air_purifier',
  'home_type',
  'preferred_language',
  'share_token',
  'created_at',
  'updated_at',
].join(', ');

const uuidSchema = z.string().uuid('Invalid household ID format');

const householdsLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.id || ipKeyGenerator(req.ip),
  message: {
    success: false,
    error: {
      message: 'Too many household requests. Please try again later.',
      code: 'RATE_LIMIT_EXCEEDED',
    },
  },
});

householdsRouter.use(requireAuth, householdsLimiter);
householdsRouter.use('/:id/plan', plansRouter);
householdsRouter.use('/:id/actions', actionsRouter);

function validationError(res, zodError) {
  return res.status(400).json({
    success: false,
    error: {
      message: zodError.issues[0]?.message || 'Validation failed',
      code: 'VALIDATION_ERROR',
      issues: zodError.issues,
    },
  });
}

function notFoundError(res) {
  return res.status(404).json({
    success: false,
    error: {
      message: 'Household not found',
      code: 'NOT_FOUND',
    },
  });
}

/**
 * POST /api/households
 * Creates a new household (capped at 3 per user).
 */
householdsRouter.post('/', async (req, res, next) => {
  try {
    const parsed = householdSchema.safeParse(req.body);
    if (!parsed.success) {
      return validationError(res, parsed.error);
    }

    const { count, error: countError } = await supabaseAdmin
      .from('aq_households')
      .select('id', { count: 'exact', head: true })
      .eq('owner_id', req.user.id);

    if (countError) {
      throw countError;
    }

    if ((count ?? 0) >= MAX_HOUSEHOLDS_PER_USER) {
      return res.status(429).json({
        success: false,
        error: {
          message: `Maximum of ${MAX_HOUSEHOLDS_PER_USER} households per user reached.`,
          code: 'HOUSEHOLD_LIMIT_EXCEEDED',
        },
      });
    }

    const shareToken = crypto.randomBytes(24).toString('hex');
    const payload = {
      ...parsed.data,
      owner_id: req.user.id,
      share_token: shareToken,
    };

    const { data, error } = await supabaseAdmin
      .from('aq_households')
      .insert(payload)
      .select(HOUSEHOLD_SAFE_FIELDS)
      .single();

    if (error) {
      throw error;
    }

    return res.status(201).json({
      success: true,
      data,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/households
 * Lists all households owned by the authenticated user.
 */
householdsRouter.get('/', async (req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('aq_households')
      .select(HOUSEHOLD_SAFE_FIELDS)
      .eq('owner_id', req.user.id)
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    return res.status(200).json({
      success: true,
      data: data || [],
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/households/:id
 * Fetches a single household owned by the authenticated user.
 */
householdsRouter.get('/:id', async (req, res, next) => {
  try {
    const idCheck = uuidSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return validationError(res, idCheck.error);
    }

    const { data, error } = await supabaseAdmin
      .from('aq_households')
      .select(HOUSEHOLD_SAFE_FIELDS)
      .eq('id', idCheck.data)
      .eq('owner_id', req.user.id)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      return notFoundError(res);
    }

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/households/:id
 * Updates fields on a household owned by the authenticated user.
 */
householdsRouter.patch('/:id', async (req, res, next) => {
  try {
    const idCheck = uuidSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return validationError(res, idCheck.error);
    }

    const parsed = householdUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return validationError(res, parsed.error);
    }

    if (Object.keys(parsed.data).length === 0) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'No valid fields provided for update',
          code: 'VALIDATION_ERROR',
        },
      });
    }

    const { data, error } = await supabaseAdmin
      .from('aq_households')
      .update({
        ...parsed.data,
        updated_at: new Date().toISOString(),
      })
      .eq('id', idCheck.data)
      .eq('owner_id', req.user.id)
      .select(HOUSEHOLD_SAFE_FIELDS)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      return notFoundError(res);
    }

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * DELETE /api/households/:id
 * Deletes a household owned by the authenticated user.
 */
householdsRouter.delete('/:id', async (req, res, next) => {
  try {
    const idCheck = uuidSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return validationError(res, idCheck.error);
    }

    const { data, error } = await supabaseAdmin
      .from('aq_households')
      .delete()
      .eq('id', idCheck.data)
      .eq('owner_id', req.user.id)
      .select('id')
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      return notFoundError(res);
    }

    return res.status(200).json({
      success: true,
      data: { id: data.id },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/households/:id/regenerate-share-token
 * Rotates the cryptographic share token for a household owned by the user.
 */
householdsRouter.post('/:id/regenerate-share-token', async (req, res, next) => {
  try {
    const idCheck = uuidSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return validationError(res, idCheck.error);
    }

    const nextToken = crypto.randomBytes(24).toString('hex');
    const { data, error } = await supabaseAdmin
      .from('aq_households')
      .update({
        share_token: nextToken,
        updated_at: new Date().toISOString(),
      })
      .eq('id', idCheck.data)
      .eq('owner_id', req.user.id)
      .select(HOUSEHOLD_SAFE_FIELDS)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      return notFoundError(res);
    }

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/households/:id/today
 * Returns household details, live Open-Meteo air data (next 24h), deterministic day summary,
 * and safe/avoid activity windows. Returns a structured unavailable payload if Open-Meteo fails.
 */
householdsRouter.get('/:id/today', async (req, res, next) => {
  try {
    const idCheck = uuidSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return validationError(res, idCheck.error);
    }

    const { data: household, error } = await supabaseAdmin
      .from('aq_households')
      .select(HOUSEHOLD_SAFE_FIELDS)
      .eq('id', idCheck.data)
      .eq('owner_id', req.user.id)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!household) {
      return notFoundError(res);
    }

    let air;
    try {
      air = await fetchAirQuality(household.latitude, household.longitude, household.timezone);
    } catch (providerErr) {
      return res.status(200).json({
        success: true,
        data: {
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
        },
      });
    }

    const next24h = air.hourly.slice(0, 24);
    const summary = summarizeDay(next24h, household);
    const windows = {};
    for (const activity of ACTIVITIES) {
      windows[activity] = findSafeWindows(next24h, household, activity);
    }

    return res.status(200).json({
      success: true,
      data: {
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
      },
    });
  } catch (err) {
    return next(err);
  }
});
