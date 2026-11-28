import { z } from 'zod';
import { supabaseAdmin } from '../lib/supabase.js';

const uuidSchema = z.string().uuid('Invalid household ID format');

/**
 * Sends a consistent 400 validation error response from a ZodError.
 *
 * @param {import('express').Response} res
 * @param {import('zod').ZodError} zodError
 * @returns {import('express').Response}
 */
export function sendValidationError(res, zodError) {
  return res.status(400).json({
    success: false,
    error: {
      message: zodError.issues[0]?.message || 'Validation failed',
      code: 'VALIDATION_ERROR',
      issues: zodError.issues,
    },
  });
}

/**
 * Sends a consistent 404 not-found error response.
 *
 * @param {import('express').Response} res
 * @param {string} [message='Household not found']
 * @returns {import('express').Response}
 */
export function sendNotFound(res, message = 'Household not found') {
  return res.status(404).json({
    success: false,
    error: {
      message,
      code: 'NOT_FOUND',
    },
  });
}

/**
 * Validates a route :id parameter as a UUID. Sends 400 and returns null if invalid.
 *
 * @param {string} id
 * @param {import('express').Response} res
 * @returns {string | null}
 */
export function parseUuidOrRespond(id, res) {
  const check = uuidSchema.safeParse(id);
  if (!check.success) {
    sendValidationError(res, check.error);
    return null;
  }
  return check.data;
}

/**
 * Loads a household owned by the authenticated user. Returns null if not found or not owned.
 *
 * @param {string} householdId
 * @param {string} userId
 * @param {string} [columns='*']
 * @returns {Promise<Object | null>}
 */
export async function loadOwnedHousehold(householdId, userId, columns = '*') {
  const { data, error } = await supabaseAdmin
    .from('aq_households')
    .select(columns)
    .eq('id', householdId)
    .eq('owner_id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

