/**
 * Fitcore counter-sheet rules (milestone 1).
 *
 * No React Native imports in this file on purpose: plain node can load it and
 * check the money, date and status rules without the app bundle.
 *
 * Milestone 1 keeps everything in memory: no database, no login.
 * See fitcore/HANDOFF.md section 12.
 */

export type Plan = 'monthly' | '3-month' | '6-month';

export type Payment = { id: string; date: string; amount: number };

export type Member = {
  id: string;
  name: string;
  phone: string;
  branchId: string;
  plan: Plan;
  /** ISO date (YYYY-MM-DD) the member joined. */
  joinDate: string;
  /** ISO date the current plan runs out. Stored, not derived, in milestone 1. */
  expiryDate: string;
  /** Price of the current plan, in rupees. */
  fee: number;
  payments: Payment[];
};

export type Branch = { id: string; name: string };

export const PLAN_MONTHS: Record<Plan, number> = {
  monthly: 1,
  '3-month': 3,
  '6-month': 6,
};

export const PLAN_LABEL: Record<Plan, string> = {
  monthly: 'Monthly',
  '3-month': '3 months',
  '6-month': '6 months',
};

export const PLANS: Plan[] = ['monthly', '3-month', '6-month'];

export const DAY_MS = 86400000;

export const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

/** Parse YYYY-MM-DD at UTC midnight, so a check never depends on the machine timezone. */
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

/** Whole days from `fromIso` to `toIso`; negative when `toIso` is in the past. */
export function dayDiff(fromIso: string, toIso: string): number {
  return Math.round((parseDate(toIso).getTime() - parseDate(fromIso).getTime()) / DAY_MS);
}

/**
 * Add whole months to an ISO date.
 *
 * Deliberately naive: 31 Jan + 1 month rolls into March, because the month-end
 * question (fitcore/HANDOFF.md section 13, row 8) is still a proposal and not a
 * decision. When row 8 is settled, change this one function.
 */
export function addMonths(iso: string, months: number): string {
  const date = parseDate(iso);
  date.setUTCMonth(date.getUTCMonth() + months);
  return isoDate(date);
}

/** `29 Nov` - the only date format the desk needs. */
export function shortDate(iso: string): string {
  const date = parseDate(iso);
  return `${date.getUTCDate()} ${MONTH_NAMES[date.getUTCMonth()]}`;
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** `Sunday, 29 November` - the Today screen's subtitle. */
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

export function paid(member: Member): number {
  return member.payments.reduce((sum, payment) => sum + payment.amount, 0);
}

/** Money still owed on the current plan. Never negative, even after an overpayment. */
export function balance(member: Member): number {
  return Math.max(0, member.fee - paid(member));
}

export function owes(member: Member): boolean {
  return balance(member) > 0;
}

export function daysLeft(member: Member, today: string): number {
  return dayDiff(today, member.expiryDate);
}

/** The plan date has passed. Says nothing about money: settled and unsettled both expire. */
export function expired(member: Member, today: string): boolean {
  return daysLeft(member, today) < 0;
}

/** Ends today or within the next `within` days, and has not ended yet. */
export function endingSoon(member: Member, today: string, within = 7): boolean {
  const days = daysLeft(member, today);
  return days >= 0 && days <= within;
}

export type Status = 'expired' | 'owing' | 'ending' | 'settled';

export function status(member: Member, today: string): Status {
  if (expired(member, today)) return 'expired';
  if (owes(member)) return 'owing';
  if (endingSoon(member, today)) return 'ending';
  return 'settled';
}

export function statusLabel(member: Member, today: string): string {
  switch (status(member, today)) {
    case 'expired': {
      const days = Math.abs(daysLeft(member, today));
      return days === 0 ? 'Ended today' : `Ended ${days} ${days === 1 ? 'day' : 'days'} ago`;
    }
    case 'owing':
      return `${rs(balance(member))} left`;
    case 'ending': {
      const days = daysLeft(member, today);
      return days === 0 ? 'Ends today' : `Ends in ${days} ${days === 1 ? 'day' : 'days'}`;
    }
    default:
      return `Paid to ${shortDate(member.expiryDate)}`;
  }
}

function byExpiry(a: Member, b: Member): number {
  if (a.expiryDate < b.expiryDate) return -1;
  if (a.expiryDate > b.expiryDate) return 1;
  return 0;
}

/**
 * The first screen: who has ended, who owes money, who ends this week.
 *
 * A member can land in two groups (ended *and* owing) - that is the truth at the
 * counter, so the screen shows it rather than hiding one of them.
 */
export function attention(members: Member[], today: string) {
  return {
    ended: members.filter((m) => expired(m, today)).sort(byExpiry),
    owing: members.filter((m) => owes(m)).sort((a, b) => balance(b) - balance(a)),
    ending: members.filter((m) => endingSoon(m, today)).sort(byExpiry),
  };
}

export type Rollup = {
  collectedMonth: number;
  collectedMonthCount: number;
  collectedToday: number;
  collectedTodayCount: number;
  outstanding: number;
  owingCount: number;
  active: number;
  ended: number;
  endingThisWeek: number;
  memberCount: number;
};

export function rollup(members: Member[], today: string): Rollup {
  const month = today.slice(0, 7);
  const allPayments = members.flatMap((m) => m.payments);
  const thisMonth = allPayments.filter((p) => p.date.slice(0, 7) === month);
  const todayPayments = allPayments.filter((p) => p.date === today);
  const sum = (rows: Payment[]) => rows.reduce((total, p) => total + p.amount, 0);

  return {
    collectedMonth: sum(thisMonth),
    collectedMonthCount: thisMonth.length,
    collectedToday: sum(todayPayments),
    collectedTodayCount: todayPayments.length,
    outstanding: members.reduce((total, m) => total + balance(m), 0),
    owingCount: members.filter((m) => owes(m)).length,
    active: members.filter((m) => !expired(m, today)).length,
    ended: members.filter((m) => expired(m, today)).length,
    endingThisWeek: members.filter((m) => endingSoon(m, today)).length,
    memberCount: members.length,
  };
}

export function perBranch(members: Member[], branches: Branch[], today: string) {
  return branches.map((branch) => ({
    branch,
    rollup: rollup(members.filter((m) => m.branchId === branch.id), today),
  }));
}

/** Newest payment first - what the member screen shows under the balance. */
export function paymentsDesc(member: Member): Payment[] {
  return [...member.payments].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

