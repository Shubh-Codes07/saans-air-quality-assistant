import { z } from 'zod';

/**
 * Household enum constants — kept in sync with supabase/migrations/00002_saans_schema.sql.
 */
export const COMMUTE_MODES = [
  'walk',
  'cycle',
  'public_transport',
  'two_wheeler',
  'car',
  'work_from_home',
];

export const COOKING_FUELS = [
  'lpg',
  'png',
  'induction',
  'firewood_or_biomass',
  'other',
];

export const HEATING_METHODS = [
  'none',
  'electric',
  'gas',
  'biomass_or_coal',
];

export const HOME_TYPES = [
  'apartment',
  'independent_house',
  'other',
];

export const PREFERRED_LANGUAGES = ['en', 'hi', 'kn'];

export const householdSchema = z.object({
  city_name: z
    .string()
    .trim()
    .min(1, 'City name is required')
    .max(80, 'City name must be 80 characters or less'),
  country: z.string().trim().max(100).optional().nullable(),
  latitude: z.coerce
    .number()
    .min(-90, 'Latitude must be between -90 and 90')
    .max(90, 'Latitude must be between -90 and 90'),
  longitude: z.coerce
    .number()
    .min(-180, 'Longitude must be between -180 and 180')
    .max(180, 'Longitude must be between -180 and 180'),
  timezone: z.string().trim().min(1).max(80).default('Asia/Kolkata'),
  has_children: z.boolean().default(false),
  has_elderly: z.boolean().default(false),
  has_breathing_sensitivity: z.boolean().default(false),
  commute_mode: z.enum(COMMUTE_MODES),
  cooking_fuel: z.enum(COOKING_FUELS),
  heating_method: z.enum(HEATING_METHODS).default('none'),
  has_air_purifier: z.boolean().default(false),
  home_type: z.enum(HOME_TYPES).default('apartment'),
  preferred_language: z.enum(PREFERRED_LANGUAGES).default('en'),
});

export const householdUpdateSchema = householdSchema.partial();

