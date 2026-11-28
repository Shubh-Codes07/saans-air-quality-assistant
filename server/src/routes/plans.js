import { Router } from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { z } from 'zod';
import { supabaseAdmin } from '../lib/supabase.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { AI_PLAN_RATE_LIMIT } from '../config/constants.js';
import { PREFERRED_LANGUAGES } from '../../../shared/householdSchemas.js';
import { generateOrGetHouseholdPlan, getLocalPlanDate } from '../services/planService.js';
import {
  parseUuidOrRespond,
  sendValidationError,
  sendNotFound,
  loadOwnedHousehold,
} from './routeHelpers.js';

export const plansRouter = Router({ mergeParams: true });

const planBodySchema = z.object({
  language: z.enum(PREFERRED_LANGUAGES).optional(),
  force: z.boolean().optional().default(false),
});

const aiPlanLimiter = rateLimit({
  windowMs: AI_PLAN_RATE_LIMIT.windowMs,
  max: AI_PLAN_RATE_LIMIT.max,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `${req.user?.id || 'anon'}:${ipKeyGenerator(req.ip)}`,
  message: {
    success: false,
    error: {
      message: 'Too many plan generation requests. Please try again in a few minutes.',
      code: 'RATE_LIMIT_EXCEEDED',
    },
  },
});

plansRouter.use(requireAuth);

/**
 * POST /api/households/:id/plan
 * Generates (or returns cached <3h) personalized air quality plan.
 */
plansRouter.post('/', aiPlanLimiter, async (req, res, next) => {
  try {
    const householdId = parseUuidOrRespond(req.params.id, res);
    if (!householdId) return undefined;

    const bodyCheck = planBodySchema.safeParse(req.body || {});
    if (!bodyCheck.success) {
      return sendValidationError(res, bodyCheck.error);
    }

    const household = await loadOwnedHousehold(householdId, req.user.id);
    if (!household) {
      return sendNotFound(res);
    }

    const plan = await generateOrGetHouseholdPlan({
      household,
      language: bodyCheck.data.language,
      force: bodyCheck.data.force,
      supabase: supabaseAdmin,
    });

    return res.status(200).json({ success: true, data: plan });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/households/:id/plan?language=...
 * Returns today's stored plan for the household, or 404 if not generated yet.
 */
plansRouter.get('/', async (req, res, next) => {
  try {
    const householdId = parseUuidOrRespond(req.params.id, res);
    if (!householdId) return undefined;

    const household = await loadOwnedHousehold(householdId, req.user.id);
    if (!household) {
      return sendNotFound(res);
    }

    const langParam = req.query.language;
    const lang = PREFERRED_LANGUAGES.includes(langParam)
      ? langParam
      : household.preferred_language || 'en';
    const planDate = getLocalPlanDate(household.timezone);

    const { data: existing, error } = await supabaseAdmin
      .from('aq_plans')
      .select('plan, source, created_at, plan_date, preferred_language')
      .eq('household_id', household.id)
      .eq('plan_date', planDate)
      .eq('preferred_language', lang)
      .maybeSingle();

    if (error) throw error;

    if (!existing) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'No plan generated for today yet.',
          code: 'PLAN_NOT_FOUND',
        },
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        ...existing.plan,
        source: existing.source,
        created_at: existing.created_at,
        plan_date: existing.plan_date,
        language: existing.preferred_language,
      },
    });
  } catch (err) {
    return next(err);
  }
});

