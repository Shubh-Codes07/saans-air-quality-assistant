/**
 * Date, time, and range formatting helpers for Saans.
 * Operates on Open-Meteo local ISO timestamps (YYYY-MM-DDTHH:MM) and UTC fetchedAt strings.
 */

/**
 * Formats a numeric hour (0–23), "HH:MM" label, or ISO local timestamp into 12-hour format (e.g. "6 AM", "3 PM").
 *
 * @param {number|string} input
 * @returns {string}
 */
export function formatHourLabel12h(input) {
  let hourNum;
  if (typeof input === 'number') {
    hourNum = input;
  } else {
    const str = String(input || '');
    const timePart = str.includes('T') ? str.split('T')[1] : str;
    hourNum = Number(timePart.split(':')[0]);
  }

  if (!Number.isFinite(hourNum)) return '';
  const h = ((Math.floor(hourNum) % 24) + 24) % 24;
  if (h === 0) return '12 AM';
  if (h < 12) return `${h} AM`;
  if (h === 12) return '12 PM';
  return `${h - 12} PM`;
}

/**
 * Formats a window's start and end labels (e.g. "06:00", "09:00") into "6 AM to 9 AM".
 *
 * @param {string} startLabel
 * @param {string} endLabel
 * @returns {string}
 */
export function formatWindowRange(startLabel, endLabel) {
  const start = formatHourLabel12h(startLabel);
  const end = formatHourLabel12h(endLabel);
  if (!start || !end) return '';
  return `${start} to ${end}`;
}

/**
 * Formats an ISO UTC timestamp in the given IANA timezone.
 *
 * @param {string} isoTimestamp
 * @param {string} [timezone='Asia/Kolkata']
 * @returns {string}
 */
export function formatFetchedAt(isoTimestamp, timezone = 'Asia/Kolkata') {
  if (!isoTimestamp) return 'Unavailable';
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return 'Unavailable';

  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: timezone || 'UTC',
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  }
}

/**
 * Merges consecutive 1-hour entries (by index or 1-hour timestamp delta) into display ranges.
 *
 * @param {Array<{ time: string, [key: string]: unknown }>} hours
 * @returns {Array<{ startTime: string, endTime: string, startLabel: string, endLabel: string, count: number, items: Array<Object> }>}
 */
export function mergeAdjacentHours(hours) {
  if (!Array.isArray(hours) || hours.length === 0) return [];

  const toEpochHour = (timeStr) => {
    const ms = Date.parse(`${timeStr}:00Z`);
    if (Number.isNaN(ms)) return null;
    return Math.round(ms / 3600000);
  };

  const groups = [];
  let current = [hours[0]];

  for (let i = 1; i < hours.length; i += 1) {
    const prevHr = toEpochHour(hours[i - 1].time);
    const currHr = toEpochHour(hours[i].time);
    if (prevHr !== null && currHr !== null && currHr === prevHr + 1) {
      current.push(hours[i]);
    } else {
      groups.push(current);
      current = [hours[i]];
    }
  }
  groups.push(current);

  return groups.map((items) => {
    const first = items[0];
    const last = items[items.length - 1];
    const startLabel = formatHourLabel12h(first.time);
    const lastHourNum = Number(String(last.time).split('T')[1]?.split(':')[0] || 0);
    const endLabel = formatHourLabel12h((lastHourNum + 1) % 24);
    return {
      startTime: first.time,
      endTime: last.time,
      startLabel,
      endLabel,
      count: items.length,
      items,
    };
  });
}

