import crypto from 'crypto';
import { Router } from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { supabaseAdmin } from '../lib/supabase.js';
import { AppError } from '../lib/errors.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { getHouseholdTodayReport } from '../services/todayService.js';
import {
  HOUSEHOLDS_RATE_LIMIT,
  MAX_HOUSEHOLDS_PER_USER,
  SHARE_TOKEN_BYTES,
} from '../config/constants.js';
import { householdSchema, householdUpdateSchema } from '../../../shared/householdSchemas.js';
import { plansRouter } from './plans.js';
import { actionsRouter } from './actions.js';
import {
  assertValidUuid,
  createValidationError,
  createNotFoundError,
  loadOwnedHousehold,
} from './routeHelpers.js';

export const householdsRouter = Router();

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

const householdsLimiter = rateLimit({
  windowMs: HOUSEHOLDS_RATE_LIMIT.windowMs,
  max: HOUSEHOLDS_RATE_LIMIT.max,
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

/**
 * POST /api/households
 * Creates a new household (capped at 3 per user).
 */
householdsRouter.post('/', async (req, res, next) => {
  try {
    const parsed = householdSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(createValidationError(parsed.error));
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

    const shareToken = crypto.randomBytes(SHARE_TOKEN_BYTES).toString('hex');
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
    const householdId = assertValidUuid(req.params.id);

    const data = await loadOwnedHousehold(householdId, req.user.id, HOUSEHOLD_SAFE_FIELDS);
    if (!data) {
      return next(createNotFoundError());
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
    const householdId = assertValidUuid(req.params.id);

    if (!req.body || typeof req.body !== 'object' || Object.keys(req.body).length === 0) {
      return next(new AppError('No valid fields provided for update', 400, 'VALIDATION_ERROR'));
    }

    const parsed = householdUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(createValidationError(parsed.error));
    }

    if (Object.keys(parsed.data).length === 0) {
      return next(new AppError('No valid fields provided for update', 400, 'VALIDATION_ERROR'));
    }

    const { data, error } = await supabaseAdmin
      .from('aq_households')
      .update({
        ...parsed.data,
        updated_at: new Date().toISOString(),
      })
      .eq('id', householdId)
      .eq('owner_id', req.user.id)
      .select(HOUSEHOLD_SAFE_FIELDS)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      return next(createNotFoundError());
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
    const householdId = assertValidUuid(req.params.id);

    const { data, error } = await supabaseAdmin
      .from('aq_households')
      .delete()
      .eq('id', householdId)
      .eq('owner_id', req.user.id)
      .select('id')
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      return next(createNotFoundError());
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
    const householdId = assertValidUuid(req.params.id);

    const nextToken = crypto.randomBytes(SHARE_TOKEN_BYTES).toString('hex');
    const { data, error } = await supabaseAdmin
      .from('aq_households')
      .update({
        share_token: nextToken,
        updated_at: new Date().toISOString(),
      })
      .eq('id', householdId)
      .eq('owner_id', req.user.id)
      .select(HOUSEHOLD_SAFE_FIELDS)
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      return next(createNotFoundError());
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
    const householdId = assertValidUuid(req.params.id);

    const household = await loadOwnedHousehold(householdId, req.user.id, HOUSEHOLD_SAFE_FIELDS);
    if (!household) {
      return next(createNotFoundError());
    }

    const report = await getHouseholdTodayReport(household);
    return res.status(200).json({
      success: true,
      data: report,
    });
  } catch (err) {
    return next(err);
  }
});
