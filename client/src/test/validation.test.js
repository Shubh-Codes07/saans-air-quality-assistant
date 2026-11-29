import { describe, it, expect } from 'vitest';
import { isValidUuid } from '../lib/validation';

describe('isValidUuid', () => {
  it('returns true for valid UUID strings', () => {
    expect(isValidUuid('11111111-1111-4111-8111-111111111111')).toBe(true);
    expect(isValidUuid('A1B2C3D4-E5F6-4789-ABCD-0123456789EF')).toBe(true);
  });

  it('returns false for non-UUID values', () => {
    expect(isValidUuid('demo')).toBe(false);
    expect(isValidUuid('')).toBe(false);
    expect(isValidUuid(null)).toBe(false);
    expect(isValidUuid(undefined)).toBe(false);
  });
});

