/**
 * Dates and money, as plain functions. No React Native imports: plain node
 * runs the tests in test/ against this file.
 *
 * Dates are ISO strings (YYYY-MM-DD) parsed at UTC midnight, so arithmetic never
 * depends on the phone's timezone. "Today" is read in the phone's own timezone.
 */

export const DAY_MS = 86400000;

export const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

/** True for a real calendar date in YYYY-MM-DD form (rejects 2026-02-30). */
export function isIsoDate(value: string): boolean {
  const m = ISO.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}

export function parseDate(iso: string): Date {
  const parts = iso.split('-').map(Number);
  return new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
}

export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Today as YYYY-MM-DD in the desk's own timezone, not UTC. */
export function todayLocal(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftDays(iso: string, days: number): string {
  return isoDate(new Date(parseDate(iso).getTime() + days * DAY_MS));
}

/** Whole days from `fromIso` to `toIso`; negative when `toIso` is earlier. */
export function dayDiff(fromIso: string, toIso: string): number {
  return Math.round((parseDate(toIso).getTime() - parseDate(fromIso).getTime()) / DAY_MS);
}

/**
 * Add whole months, clamping to the last day of the target month
 * (HANDOFF decision 20): 31 Jan + 1 month = 28 Feb, or 29 Feb in a leap year.
 */
export function addMonths(iso: string, months: number): string {
  const d = parseDate(iso);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + months;
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return isoDate(new Date(Date.UTC(y, m, Math.min(d.getUTCDate(), lastDay))));
}

export function laterOf(a: string, b: string): string {
  return a >= b ? a : b;
}

/** `29 Nov` */
export function shortDate(iso: string): string {
  const date = parseDate(iso);
  return `${date.getUTCDate()} ${MONTH_NAMES[date.getUTCMonth()]}`;
}

/** `29 Nov 2026` — for receipts, where the year matters. */
export function fullDate(iso: string): string {
  const date = parseDate(iso);
  return `${date.getUTCDate()} ${MONTH_NAMES[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/** `Sunday, 29 November` */
export function longDate(iso: string): string {
  const date = parseDate(iso);
  return `${DAY_NAMES[date.getUTCDay()]}, ${date.getUTCDate()} ${MONTH_LONG[date.getUTCMonth()]}`;
}

/** `Nov 2026` */
export function monthLabel(iso: string): string {
  const date = parseDate(iso);
  return `${MONTH_NAMES[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/**
 * Rupees with Indian digit grouping: ₹1,600 / ₹40,000 / ₹1,00,000.
 * Hand-rolled rather than Intl so the phone and the browser group identically.
 */
export function rs(amount: number): string {
  const rounded = Math.round(Math.abs(amount));
  const digits = String(rounded);
  const last3 = digits.slice(-3);
  const rest = digits.slice(0, -3);
  const grouped = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${last3}` : last3;
  return `${amount < 0 ? '-' : ''}₹${grouped}`;
}
