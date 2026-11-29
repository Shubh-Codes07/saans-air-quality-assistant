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
