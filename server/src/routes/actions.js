import { Router } from 'express';
import { z } from 'zod';
import { supabaseAdmin } from '../lib/supabase.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { ACTION_CATALOG_BY_KEY } from '../../../shared/actionCatalog.js';
import { getLocalPlanDate } from '../services/planService.js';
import {
  parseUuidOrRespond,
  sendValidationError,
  sendNotFound,
  loadOwnedHousehold,
} from './routeHelpers.js';

export const actionsRouter = Router({ mergeParams: true });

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

/**
 * POST /api/households/:id/actions
 * Marks an action as completed today (idempotent per household, key, and date).
 */
actionsRouter.post('/', async (req, res, next) => {
  try {
    const householdId = parseUuidOrRespond(req.params.id, res);
    if (!householdId) return undefined;

    const bodyCheck = actionBodySchema.safeParse(req.body);
    if (!bodyCheck.success) {
      return sendValidationError(res, bodyCheck.error);
    }

    const household = await loadOwnedHousehold(householdId, req.user.id, 'id, timezone');
    if (!household) {
      return sendNotFound(res);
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
    const householdId = parseUuidOrRespond(req.params.id, res);
    if (!householdId) return undefined;

    const keyCheck = actionBodySchema.safeParse({ action_key: req.params.actionKey });
    if (!keyCheck.success) {
      return sendValidationError(res, keyCheck.error);
    }

    const household = await loadOwnedHousehold(householdId, req.user.id, 'id, timezone');
    if (!household) {
      return sendNotFound(res);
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
    const householdId = parseUuidOrRespond(req.params.id, res);
    if (!householdId) return undefined;

    const qCheck = daysQuerySchema.safeParse(req.query);
    if (!qCheck.success) {
      return sendValidationError(res, qCheck.error);
    }

    const household = await loadOwnedHousehold(householdId, req.user.id, 'id, timezone');
    if (!household) {
      return sendNotFound(res);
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

