import { Router } from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { z } from 'zod';
import { supabaseAdmin } from '../lib/supabase.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { PREFERRED_LANGUAGES } from '../../../shared/householdSchemas.js';
import { generateOrGetHouseholdPlan, getLocalPlanDate } from '../services/planService.js';

export const plansRouter = Router({ mergeParams: true });

const uuidSchema = z.string().uuid('Invalid household ID format');

const planBodySchema = z.object({
  language: z.enum(PREFERRED_LANGUAGES).optional(),
  force: z.boolean().optional().default(false),
});

const aiPlanLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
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

async function loadOwnedHousehold(householdId, userId) {
  const { data, error } = await supabaseAdmin
    .from('aq_households')
    .select('*')
    .eq('id', householdId)
    .eq('owner_id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

/**
 * POST /api/households/:id/plan
 * Generates (or returns cached <3h) personalized air quality plan.
 */
plansRouter.post('/', aiPlanLimiter, async (req, res, next) => {
  try {
    const idCheck = uuidSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return res.status(400).json({
        success: false,
        error: { message: idCheck.error.issues[0]?.message, code: 'VALIDATION_ERROR' },
      });
    }

    const bodyCheck = planBodySchema.safeParse(req.body || {});
    if (!bodyCheck.success) {
      return res.status(400).json({
        success: false,
        error: { message: bodyCheck.error.issues[0]?.message, code: 'VALIDATION_ERROR' },
      });
    }

    const household = await loadOwnedHousehold(idCheck.data, req.user.id);
    if (!household) {
      return res.status(404).json({
        success: false,
        error: { message: 'Household not found', code: 'NOT_FOUND' },
      });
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
    const idCheck = uuidSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return res.status(400).json({
        success: false,
        error: { message: idCheck.error.issues[0]?.message, code: 'VALIDATION_ERROR' },
      });
    }

    const household = await loadOwnedHousehold(idCheck.data, req.user.id);
    if (!household) {
      return res.status(404).json({
        success: false,
        error: { message: 'Household not found', code: 'NOT_FOUND' },
      });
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

