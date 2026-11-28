import { describe, it, expect } from 'vitest';
import {
  classifyAqi,
  householdSensitivity,
  dominantPollutant,
  findSafeWindows,
  summarizeDay,
} from '../../../shared/airRules.js';

function makeHours(aqiValues, startDate = '2026-11-28', startHour = 0) {
  return aqiValues.map((aqi, idx) => {
    const totalHours = startHour + idx;
    const dayOffset = Math.floor(totalHours / 24);
    const hour = totalHours % 24;
    const baseDate = new Date(`${startDate}T00:00:00Z`);
    baseDate.setUTCDate(baseDate.getUTCDate() + dayOffset);
    const dateStr = baseDate.toISOString().slice(0, 10);
    const time = `${dateStr}T${String(hour).padStart(2, '0')}:00`;
    return {
      time,
      aqi,
      pm2_5: aqi !== null ? Number((aqi * 0.4).toFixed(1)) : null,
      pm10: aqi !== null ? Number((aqi * 0.6).toFixed(1)) : null,
      no2: 18,
      so2: 8,
      co: 450,
      o3: 32,
    };
  });
}

const standardHousehold = {
  has_children: false,
  has_elderly: false,
  has_breathing_sensitivity: false,
};

const sensitiveHousehold = {
  has_children: true,
  has_elderly: false,
  has_breathing_sensitivity: false,
};

describe('airRules Risk Engine', () => {
  describe('classifyAqi', () => {
    it('maps all six US AQI band boundaries accurately', () => {
      expect(classifyAqi(0).band).toBe('good');
      expect(classifyAqi(50).band).toBe('good');
      expect(classifyAqi(51).band).toBe('moderate');
      expect(classifyAqi(100).band).toBe('moderate');
      expect(classifyAqi(101).band).toBe('sensitive');
      expect(classifyAqi(150).band).toBe('sensitive');
      expect(classifyAqi(151).band).toBe('unhealthy');
      expect(classifyAqi(200).band).toBe('unhealthy');
      expect(classifyAqi(201).band).toBe('very_unhealthy');
      expect(classifyAqi(300).band).toBe('very_unhealthy');
      expect(classifyAqi(301).band).toBe('hazardous');
      expect(classifyAqi(450).band).toBe('hazardous');
    });

    it('handles null and undefined AQI gracefully', () => {
      expect(classifyAqi(null).band).toBe('unknown');
      expect(classifyAqi(undefined).band).toBe('unknown');
    });
  });

  describe('householdSensitivity', () => {
    it('returns standard when no sensitive members and sensitive when any flag is true', () => {
      expect(householdSensitivity(standardHousehold)).toBe('standard');
      expect(householdSensitivity({ ...standardHousehold, has_children: true })).toBe('sensitive');
      expect(householdSensitivity({ ...standardHousehold, has_elderly: true })).toBe('sensitive');
      expect(householdSensitivity({ ...standardHousehold, has_breathing_sensitivity: true })).toBe(
        'sensitive',
      );
    });
  });

  describe('dominantPollutant', () => {
    it('identifies the pollutant with highest ratio to its health guideline', () => {
      const dom = dominantPollutant({
        pm2_5: 60, // 60 / 15 = 4.0
        pm10: 90, // 90 / 45 = 2.0
        no2: 30, // 30 / 25 = 1.2
        o3: 80,
      });
      expect(dom.key).toBe('pm2_5');
      expect(dom.label).toBe('PM2.5');
      expect(dom.ratio).toBe(4);
    });

    it('returns null when all pollutant readings are missing', () => {
      expect(dominantPollutant({})).toBeNull();
      expect(dominantPollutant(null)).toBeNull();
    });
  });

  describe('findSafeWindows', () => {
    it('applies stricter thresholds for sensitive households vs standard households', () => {
      // AQI 75 is moderate -> acceptable for standard outdoor_exercise, NOT for sensitive
      const hourly = makeHours([75, 75, 75, 160, 160]);
      const stdRes = findSafeWindows(hourly, standardHousehold, 'outdoor_exercise');
      const sensRes = findSafeWindows(hourly, sensitiveHousehold, 'outdoor_exercise');

      expect(stdRes.hasSafeWindow).toBe(true);
      expect(stdRes.safeWindows[0].hoursCount).toBe(3);

      expect(sensRes.hasSafeWindow).toBe(false);
      expect(sensRes.safeWindows).toEqual([]);
      expect(sensRes.message).toMatch(/No safe window today/i);
    });

    it('returns explicit no-safe-window result when all hours exceed thresholds', () => {
      const hourly = makeHours([220, 240, 260, 280]);
      const res = findSafeWindows(hourly, standardHousehold, 'commute');
      expect(res.hasSafeWindow).toBe(false);
      expect(res.safeWindows).toHaveLength(0);
      expect(res.avoidWindows.length).toBeGreaterThan(0);
    });

    it('detects contiguous windows crossing midnight', () => {
      const hourly = makeHours([40, 45, 42, 180], '2026-11-28', 22); // 22:00, 23:00, 00:00, 01:00
      const res = findSafeWindows(hourly, sensitiveHousehold, 'outdoor_exercise');
      expect(res.hasSafeWindow).toBe(true);
      expect(res.safeWindows[0].crossesMidnight).toBe(true);
      expect(res.safeWindows[0].startLabel).toBe('22:00');
      expect(res.safeWindows[0].endLabel).toBe('01:00');
    });

    it('prefers daytime hours for ventilation when available', () => {
      // Nighttime hours 00-02 have AQI 40; daytime hours 11-13 have AQI 60 (still acceptable)
      const aqis = Array(24).fill(180);
      aqis[0] = 40;
      aqis[1] = 40;
      aqis[11] = 60;
      aqis[12] = 60;
      const hourly = makeHours(aqis, '2026-11-28', 0);
      const res = findSafeWindows(hourly, standardHousehold, 'ventilation');

      expect(res.hasSafeWindow).toBe(true);
      expect(res.safeWindows[0].isDaytime).toBe(true);
      expect(res.safeWindows[0].startLabel).toBe('11:00');
    });

    it('skips null/missing hours cleanly', () => {
      const hourly = makeHours([40, null, 45, 45]);
      const res = findSafeWindows(hourly, standardHousehold, 'commute');
      expect(res.hasSafeWindow).toBe(true);
      expect(res.safeWindows).toHaveLength(2);
    });
  });

  describe('summarizeDay', () => {
    it('detects worsening, improving, and steady trends', () => {
      const worsening = summarizeDay(
        makeHours([45, 50, 55, 60, 110, 130, 150, 170]),
        standardHousehold,
      );
      expect(worsening.trend).toBe('worsening');
      expect(worsening.peakAqi).toBe(170);
      expect(worsening.riskLevel).toBe('high');

      const improving = summarizeDay(
        makeHours([180, 165, 150, 140, 70, 60, 50, 40]),
        standardHousehold,
      );
      expect(improving.trend).toBe('improving');

      const steady = summarizeDay(
        makeHours([80, 82, 79, 81, 80, 83, 78, 80]),
        standardHousehold,
      );
      expect(steady.trend).toBe('steady');
    });

    it('returns unavailable summary when no valid hourly readings exist', () => {
      const empty = summarizeDay([{ time: '2026-11-28T00:00', aqi: null }], standardHousehold);
      expect(empty.available).toBe(false);
      expect(empty.peakAqi).toBeNull();
    });
  });
});

