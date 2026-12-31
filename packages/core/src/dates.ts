import type { DateString } from './types';

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function toDateString(date: Date): DateString {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function todayDateString(now: Date = new Date()): DateString {
  return toDateString(now);
}

/**
 * Parses YYYY-MM-DD at local noon (12:00:00) so arithmetic never drifts
 * across DST transitions or UTC offset boundaries.
 */
export function parseDateString(dateStr: DateString): Date {
  const parts = dateStr.split('-').map(Number);
  const y = parts[0] ?? 2026;
  const m = parts[1] ?? 1;
  const d = parts[2] ?? 1;
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = parseDateString(value);
  return toDateString(parsed) === value;
}

export function addDays(dateStr: DateString, deltaDays: number): DateString {
  const date = parseDateString(dateStr);
  date.setDate(date.getDate() + deltaDays);
  return toDateString(date);
}

export function diffDays(startDate: DateString, endDate: DateString): number {
  const start = parseDateString(startDate);
  const end = parseDateString(endDate);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((end.getTime() - start.getTime()) / msPerDay);
}

/** 0 = Sunday, 1 = Monday, ..., 6 = Saturday */
export function getWeekday(dateStr: DateString): number {
  return parseDateString(dateStr).getDay();
}

/** Monday of the ISO week containing dateStr */
export function getWeekStart(dateStr: DateString): DateString {
  const weekday = getWeekday(dateStr);
  const offsetToMonday = weekday === 0 ? -6 : 1 - weekday;
  return addDays(dateStr, offsetToMonday);
}

/** Sunday of the ISO week containing dateStr */
export function getWeekEnd(dateStr: DateString): DateString {
  return addDays(getWeekStart(dateStr), 6);
}

export function enumerateDates(startDate: DateString, endDate: DateString): DateString[] {
  if (diffDays(startDate, endDate) < 0) return [];
  const result: DateString[] = [];
  let cursor = startDate;
  while (diffDays(cursor, endDate) >= 0) {
    result.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return result;
}

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const SHORT_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const LONG_WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export function formatShortDate(dateStr: DateString): string {
  const d = parseDateString(dateStr);
  return `${SHORT_MONTHS[d.getMonth()]} ${d.getDate()}`;
}

export function formatWeekdayShort(dateStr: DateString): string {
  return SHORT_WEEKDAYS[getWeekday(dateStr)] ?? 'Mon';
}

export function formatEditorialDate(dateStr: DateString): string {
  const d = parseDateString(dateStr);
  return `${LONG_WEEKDAYS[d.getDay()]}, ${SHORT_MONTHS[d.getMonth()]} ${d.getDate()}`;
}

export function formatClock12h(hhmm: string): string {
  const [rawH, rawM] = hhmm.split(':').map(Number);
  const h = Number.isFinite(rawH) ? rawH! : 8;
  const m = Number.isFinite(rawM) ? rawM! : 0;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${pad2(m)} ${suffix}`;
}
