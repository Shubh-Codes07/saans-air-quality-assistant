import { Router } from 'express';
import { z } from 'zod';
import { supabaseAdmin } from '../lib/supabase.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { ACTION_CATALOG_BY_KEY } from '../../../shared/actionCatalog.js';
import { getLocalPlanDate } from '../services/planService.js';

export const actionsRouter = Router({ mergeParams: true });

const uuidSchema = z.string().uuid('Invalid household ID format');
const validKeys = Object.keys(ACTION_CATALOG_BY_KEY);

const actionBodySchema = z.object({
  action_key: z
    .string()
    .trim()
    .refine((val) => validKeys.includes(val), 'Invalid action_key'),
});

const daysQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(30).default(7),
});

actionsRouter.use(requireAuth);

async function loadOwnedHousehold(householdId, userId) {
  const { data, error } = await supabaseAdmin
    .from('aq_households')
    .select('id, timezone')
    .eq('id', householdId)
    .eq('owner_id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

/**
 * POST /api/households/:id/actions
 * Marks an action as completed today (idempotent per household, key, and date).
 */
actionsRouter.post('/', async (req, res, next) => {
  try {
    const idCheck = uuidSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return res.status(400).json({
        success: false,
        error: { message: idCheck.error.issues[0]?.message, code: 'VALIDATION_ERROR' },
      });
    }

    const bodyCheck = actionBodySchema.safeParse(req.body);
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

    const today = getLocalPlanDate(household.timezone);
    const { data: existing, error: findErr } = await supabaseAdmin
      .from('aq_actions')
      .select('id, action_key, completed_on')
      .eq('household_id', household.id)
      .eq('action_key', bodyCheck.data.action_key)
      .eq('completed_on', today)
      .maybeSingle();

    if (findErr) throw findErr;

    if (existing) {
      return res.status(200).json({ success: true, data: existing });
    }

    const { data: inserted, error: insertErr } = await supabaseAdmin
      .from('aq_actions')
      .insert({
        household_id: household.id,
        action_key: bodyCheck.data.action_key,
        completed_on: today,
      })
      .select('id, action_key, completed_on')
      .single();

    if (insertErr) throw insertErr;

    return res.status(201).json({ success: true, data: inserted });
  } catch (err) {
    return next(err);
  }
});

/**
 * DELETE /api/households/:id/actions/:actionKey
 * Unmarks an action for today.
 */
actionsRouter.delete('/:actionKey', async (req, res, next) => {
  try {
    const idCheck = uuidSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return res.status(400).json({
        success: false,
        error: { message: idCheck.error.issues[0]?.message, code: 'VALIDATION_ERROR' },
      });
    }

    const keyCheck = actionBodySchema.safeParse({ action_key: req.params.actionKey });
    if (!keyCheck.success) {
      return res.status(400).json({
        success: false,
        error: { message: keyCheck.error.issues[0]?.message, code: 'VALIDATION_ERROR' },
      });
    }

    const household = await loadOwnedHousehold(idCheck.data, req.user.id);
    if (!household) {
      return res.status(404).json({
        success: false,
        error: { message: 'Household not found', code: 'NOT_FOUND' },
      });
    }

    const today = getLocalPlanDate(household.timezone);
    const { error } = await supabaseAdmin
      .from('aq_actions')
      .delete()
      .eq('household_id', household.id)
      .eq('action_key', keyCheck.data.action_key)
      .eq('completed_on', today);

    if (error) throw error;

    return res.status(200).json({
      success: true,
      data: { action_key: keyCheck.data.action_key, completed_on: today },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/households/:id/actions?days=7
 * Returns completed action keys grouped by date for the last N days.
 */
actionsRouter.get('/', async (req, res, next) => {
  try {
    const idCheck = uuidSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return res.status(400).json({
        success: false,
        error: { message: idCheck.error.issues[0]?.message, code: 'VALIDATION_ERROR' },
      });
    }

    const qCheck = daysQuerySchema.safeParse(req.query);
    if (!qCheck.success) {
      return res.status(400).json({
        success: false,
        error: { message: qCheck.error.issues[0]?.message, code: 'VALIDATION_ERROR' },
      });
    }

    const household = await loadOwnedHousehold(idCheck.data, req.user.id);
    if (!household) {
      return res.status(404).json({
        success: false,
        error: { message: 'Household not found', code: 'NOT_FOUND' },
      });
    }

    const today = getLocalPlanDate(household.timezone);
    const sinceDate = new Date(Date.now() - (qCheck.data.days - 1) * 86400000)
      .toISOString()
      .slice(0, 10);

    const { data: rows, error } = await supabaseAdmin
      .from('aq_actions')
      .select('action_key, completed_on')
      .eq('household_id', household.id)
      .gte('completed_on', sinceDate)
      .order('completed_on', { ascending: false });

    if (error) throw error;

    const dates = {};
    for (const row of rows || []) {
      if (!dates[row.completed_on]) dates[row.completed_on] = [];
      if (!dates[row.completed_on].includes(row.action_key)) {
        dates[row.completed_on].push(row.action_key);
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        todayDate: today,
        today: dates[today] || [],
        dates,
      },
    });
  } catch (err) {
    return next(err);
  }
});

