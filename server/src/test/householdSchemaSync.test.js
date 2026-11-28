import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { describe, it, expect } from 'vitest';
import {
  COMMUTE_MODES,
  COOKING_FUELS,
  HEATING_METHODS,
  HOME_TYPES,
  PREFERRED_LANGUAGES,
  householdSchema,
} from '../../../shared/householdSchemas.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const migrationPath = path.resolve(__dirname, '../../../supabase/migrations/00002_saans_schema.sql');

/**
 * Extracts enum values from a `column ... CHECK (column IN ('a', 'b', ...))` clause in SQL.
 */
function extractSqlEnum(sql, columnName) {
  const regex = new RegExp(`CHECK\\s*\\(\\s*${columnName}\\s+IN\\s*\\(([^)]+)\\)`, 'i');
  const match = sql.match(regex);
  if (!match) {
    throw new Error(`Could not find CHECK constraint for ${columnName} in migration SQL`);
  }
  return match[1]
    .split(',')
    .map((s) => s.trim().replace(/^'|'$/g, ''));
}

describe('Shared householdSchemas & SQL migration sync', () => {
  const sql = fs.readFileSync(migrationPath, 'utf8');

  it('matches all enum arrays with 00002_saans_schema.sql CHECK constraints', () => {
    expect(COMMUTE_MODES).toEqual(extractSqlEnum(sql, 'commute_mode'));
    expect(COOKING_FUELS).toEqual(extractSqlEnum(sql, 'cooking_fuel'));
    expect(HEATING_METHODS).toEqual(extractSqlEnum(sql, 'heating_method'));
    expect(HOME_TYPES).toEqual(extractSqlEnum(sql, 'home_type'));
    expect(PREFERRED_LANGUAGES).toEqual(extractSqlEnum(sql, 'preferred_language'));
  });

  it('validates a valid household payload and rejects invalid coordinates/city', () => {
    const valid = householdSchema.safeParse({
      city_name: 'Bengaluru',
      country: 'India',
      latitude: 12.9716,
      longitude: 77.5946,
      timezone: 'Asia/Kolkata',
      has_children: true,
      commute_mode: 'public_transport',
      cooking_fuel: 'lpg',
    });
    expect(valid.success).toBe(true);

    const badLat = householdSchema.safeParse({
      city_name: 'Bengaluru',
      latitude: 95,
      longitude: 77.5,
      commute_mode: 'walk',
      cooking_fuel: 'lpg',
    });
    expect(badLat.success).toBe(false);

    const emptyCity = householdSchema.safeParse({
      city_name: '   ',
      latitude: 12.9,
      longitude: 77.5,
      commute_mode: 'walk',
      cooking_fuel: 'lpg',
    });
    expect(emptyCity.success).toBe(false);
  });
});

