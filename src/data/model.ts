/**
 * FitCore records and rules (model v2). No React Native imports: plain node
 * runs the tests in test/ against this file.
 *
 * Shape: a member has one or more TERMS (one per plan period: start, end, fee)
 * and PAYMENTS that each belong to one term. Money owed is worked out per term,
 * so a renewal never mixes the new plan's payments with the old one's.
 *
 * The end date is the card's "date of renewal": the plan is still running on
 * that day and has ended the day after.
 *
 * Rules that came from the gym or from the user are cited by HANDOFF decision.
 */

import { addMonths, dayDiff, laterOf, rs, shiftDays } from './dates';

export * from './dates';

export type Plan = 'monthly' | '3-month' | '6-month' | 'annual';
export type Method = 'cash' | 'upi';

/** Decision 24: annual comes from the membership card. */
export const PLANS: Plan[] = ['monthly', '3-month', '6-month', 'annual'];
export const PLAN_MONTHS: Record<Plan, number> = { monthly: 1, '3-month': 3, '6-month': 6, annual: 12 };
export const PLAN_LABEL: Record<Plan, string> = {
  monthly: 'Monthly',
  '3-month': '3 months',
  '6-month': '6 months',
  annual: 'Annual',
};

/** Days ahead that count as "ending soon" until the gym sets its own (decision 7). */
export const DEFAULT_ENDING_WITHIN = 7;
/** A part payment's balance is promised "in about a week" (2026-11-30, second-hand). */
export const DEFAULT_PROMISE_DAYS = 7;

export type Branch = { id: string; name: string; code: string };

export type MemberRecord = {
  id: string;
  branchId: string;
  /** The gym's own ID No. from the paper card (481, 482…). Unique within a branch. */
  number: number;
  name: string;
  phone: string;
  joinDate: string;
  createdBy: string;
  createdAt: string;
};

export type Term = {
  id: string;
  memberId: string;
  plan: Plan;
  start: string;
  end: string;
  fee: number;
  /** The paper card has been handed over for this period (decision 23). */
  cardGiven: boolean;
  /** When the member said the rest will be paid; null when nothing is owed. */
  promisedBy: string | null;
  createdBy: string;
  createdOn: string;
};

export type Payment = {
  id: string;
  memberId: string;
  termId: string;
  date: string;
  amount: number;
  method: Method;
  receiptNo: string | null;
  createdBy: string;
  createdAt: string;
  voidedAt: string | null;
  voidReason: string | null;
  voidedBy: string | null;
};

/** A member with their terms and payments put together, as the screens use it. */
export type Member = MemberRecord & {
  /** The current plan period: the one that ends last. */
  term: Term;
  /** Every period, oldest first. */
  terms: Term[];
  plan: Plan;
  expiryDate: string;
  fee: number;
  /** Every payment on every period, voided ones included, oldest first. */
  payments: Payment[];
};

// ---------- putting records together ----------

function byEndThenStart(a: Term, b: Term): number {
  if (a.end !== b.end) return a.end < b.end ? -1 : 1;
  if (a.start !== b.start) return a.start < b.start ? -1 : 1;
  return a.createdOn < b.createdOn ? -1 : a.createdOn > b.createdOn ? 1 : 0;
}

function byDateThenCreated(a: Payment, b: Payment): number {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  return a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0;
}

/** Join the three tables. A member with no term is incomplete and is left out. */
export function assemble(records: MemberRecord[], terms: Term[], payments: Payment[]): Member[] {
  const termsBy = new Map<string, Term[]>();
  for (const t of terms) termsBy.set(t.memberId, [...(termsBy.get(t.memberId) ?? []), t]);
  const paysBy = new Map<string, Payment[]>();
  for (const p of payments) paysBy.set(p.memberId, [...(paysBy.get(p.memberId) ?? []), p]);

  const out: Member[] = [];
  for (const r of records) {
    const ts = (termsBy.get(r.id) ?? []).slice().sort(byEndThenStart);
    if (ts.length === 0) continue;
    const term = ts[ts.length - 1];
    out.push({
      ...r,
      term,
      terms: ts,
      plan: term.plan,
      expiryDate: term.end,
      fee: term.fee,
      payments: (paysBy.get(r.id) ?? []).slice().sort(byDateThenCreated),
    });
  }
  return out;
}

// ---------- money ----------

export function isLive(p: Payment): boolean {
  return p.voidedAt === null;
}

export function paidOn(member: Member, termId: string): number {
  return member.payments.filter((p) => p.termId === termId && isLive(p)).reduce((s, p) => s + p.amount, 0);
}

/** Paid towards the current period. */
export function paid(member: Member): number {
  return paidOn(member, member.term.id);
}

export function termBalance(member: Member, term: Term): number {
  return Math.max(0, term.fee - paidOn(member, term.id));
}

/** Everything still owed, across every period. Never negative. */
export function balance(member: Member): number {
  return member.terms.reduce((s, t) => s + termBalance(member, t), 0);
}

export function owes(member: Member): boolean {
  return balance(member) > 0;
}

/** The period a new payment goes to: the oldest one still owing, so old dues clear first. */
export function owingTerm(member: Member): Term | null {
  return member.terms.find((t) => termBalance(member, t) > 0) ?? null;
}

/** Earliest promise among periods still owing; null when nothing is owed or none was given. */
export function promisedBy(member: Member): string | null {
  const dates = member.terms
    .filter((t) => termBalance(member, t) > 0 && t.promisedBy)
    .map((t) => t.promisedBy as string)
    .sort();
  return dates[0] ?? null;
}

export function promiseLate(member: Member, today: string): boolean {
  const p = promisedBy(member);
  return p !== null && p < today;
}

/** Paid in full for the current period but the card has not been handed over (decision 23). */
export function cardDue(member: Member): boolean {
  return termBalance(member, member.term) === 0 && !member.term.cardGiven;
}

// ---------- dates and status ----------

export function daysLeft(member: Member, today: string): number {
  return dayDiff(today, member.expiryDate);
}

/** The plan date has passed. Says nothing about money. */
export function expired(member: Member, today: string): boolean {
  return daysLeft(member, today) < 0;
}

/** Ends today or within `within` days, and has not ended yet. */
export function endingSoon(member: Member, today: string, within = DEFAULT_ENDING_WITHIN): boolean {
  const d = daysLeft(member, today);
  return d >= 0 && d <= within;
}

export type Status = 'expired' | 'owing' | 'ending' | 'settled';

/** One chip per member: ended beats owing beats ending soon. */
export function status(member: Member, today: string, within = DEFAULT_ENDING_WITHIN): Status {
  if (expired(member, today)) return 'expired';
  if (owes(member)) return 'owing';
  if (endingSoon(member, today, within)) return 'ending';
  return 'settled';
}

function byExpiry(a: Member, b: Member): number {
  return a.expiryDate < b.expiryDate ? -1 : a.expiryDate > b.expiryDate ? 1 : 0;
}

/** Broken promises first, then the nearest promise, then the biggest balance. */
function byPromise(today: string) {
  return (a: Member, b: Member) => {
    const la = promiseLate(a, today) ? 0 : 1;
    const lb = promiseLate(b, today) ? 0 : 1;
    if (la !== lb) return la - lb;
    const pa = promisedBy(a) ?? '9999-12-31';
    const pb = promisedBy(b) ?? '9999-12-31';
    if (pa !== pb) return pa < pb ? -1 : 1;
    return balance(b) - balance(a);
  };
}

/**
 * The three lists on Today. They are independent: a member can be in two
 * (ended and owing), because that is the truth at the counter.
 */
export function attention(members: Member[], today: string, within = DEFAULT_ENDING_WITHIN) {
  return {
    ended: members.filter((m) => expired(m, today)).sort(byExpiry),
    owing: members.filter((m) => owes(m)).sort(byPromise(today)),
    ending: members.filter((m) => endingSoon(m, today, within)).sort(byExpiry),
  };
}

// ---------- roll-ups ----------

export type Rollup = {
  collectedToday: number;
  collectedTodayCount: number;
  cashToday: number;
  upiToday: number;
  collectedMonth: number;
  collectedMonthCount: number;
  cashMonth: number;
  upiMonth: number;
  /** Members whose join date falls in this month. */
  newThisMonth: number;
  /** Periods added this month that are not a member's first. */
  renewalsThisMonth: number;
  outstanding: number;
  owingCount: number;
  active: number;
  ended: number;
  endingThisWeek: number;
  memberCount: number;
};

export function rollup(members: Member[], today: string, within = DEFAULT_ENDING_WITHIN): Rollup {
  const month = today.slice(0, 7);
  const live = members.flatMap((m) => m.payments.filter(isLive));
  const todays = live.filter((p) => p.date === today);
  const months = live.filter((p) => p.date.slice(0, 7) === month);
  const sum = (ps: Payment[]) => ps.reduce((s, p) => s + p.amount, 0);
  const by = (ps: Payment[], method: Method) => sum(ps.filter((p) => p.method === method));

  return {
    collectedToday: sum(todays),
    collectedTodayCount: todays.length,
    cashToday: by(todays, 'cash'),
    upiToday: by(todays, 'upi'),
    collectedMonth: sum(months),
    collectedMonthCount: months.length,
    cashMonth: by(months, 'cash'),
    upiMonth: by(months, 'upi'),
    newThisMonth: members.filter((m) => m.joinDate.slice(0, 7) === month).length,
    renewalsThisMonth: members.reduce(
      (n, m) => n + m.terms.slice(1).filter((t) => t.createdOn.slice(0, 7) === month).length,
      0,
    ),
    outstanding: members.reduce((s, m) => s + balance(m), 0),
    owingCount: members.filter(owes).length,
    active: members.filter((m) => !expired(m, today)).length,
    ended: members.filter((m) => expired(m, today)).length,
    endingThisWeek: members.filter((m) => endingSoon(m, today, within)).length,
    memberCount: members.length,
  };
}

export function perBranch(members: Member[], branches: Branch[], today: string, within = DEFAULT_ENDING_WITHIN) {
  return branches.map((branch) => ({
    branch,
    rollup: rollup(members.filter((m) => m.branchId === branch.id), today, within),
  }));
}

/** Newest payment first, for the member screen. */
export function paymentsDesc(member: Member): Payment[] {
  return [...member.payments].reverse();
}

// ---------- numbering ----------

/** Next ID No. for a branch: one more than the highest so far. */
export function nextMemberNumber(members: { branchId: string; number: number }[], branchId: string): number {
  return members.filter((m) => m.branchId === branchId).reduce((max, m) => Math.max(max, m.number), 0) + 1;
}

/** Next receipt number for a branch code: `B3-0001`, `B3-0002`… */
export function nextReceiptNo(code: string, existing: (string | null)[]): string {
  const prefix = `${code}-`;
  const max = existing.reduce((n, r) => {
    if (!r || !r.startsWith(prefix)) return n;
    const k = Number(r.slice(prefix.length));
    return Number.isFinite(k) ? Math.max(n, k) : n;
  }, 0);
  return `${prefix}${String(max + 1).padStart(4, '0')}`;
}

// ---------- changes (each returns new rows; the store saves them) ----------

export type Ids = { id: () => string; now: () => string };

export class RuleError extends Error {}

function digits(phone: string): string {
  return phone.replace(/\D/g, '');
}

export type NewMemberInput = {
  branchId: string;
  number: number;
  name: string;
  phone: string;
  start: string;
  plan: Plan;
  fee: number;
  /** Paid at the desk while joining; 0 or missing means nothing yet. */
  amount?: number;
  method?: Method;
  receiptNo?: string | null;
  promisedBy?: string | null;
  by: string;
  today: string;
};

export function newMember(input: NewMemberInput, ids: Ids) {
  const name = input.name.trim().replace(/\s+/g, ' ');
  if (name.length < 2) throw new RuleError('Enter the member’s name.');
  if (digits(input.phone).length !== 10) throw new RuleError('Phone needs 10 digits.');
  if (!Number.isInteger(input.number) || input.number < 1) throw new RuleError('ID No. must be a whole number.');
  if (!(input.fee > 0)) throw new RuleError('The plan needs a fee.');
  const amount = input.amount ?? 0;
  if (amount < 0 || amount > input.fee) throw new RuleError('Amount must be between 0 and the plan fee.');

  const now = ids.now();
  const member: MemberRecord = {
    id: ids.id(),
    branchId: input.branchId,
    number: input.number,
    name,
    phone: digits(input.phone),
    joinDate: input.start,
    createdBy: input.by,
    createdAt: now,
  };
  const owing = input.fee - amount;
  const term: Term = {
    id: ids.id(),
    memberId: member.id,
    plan: input.plan,
    start: input.start,
    end: addMonths(input.start, PLAN_MONTHS[input.plan]),
    fee: input.fee,
    cardGiven: false,
    promisedBy: owing > 0 && amount > 0 ? (input.promisedBy ?? shiftDays(input.today, DEFAULT_PROMISE_DAYS)) : null,
    createdBy: input.by,
    createdOn: input.today,
  };
  const payment: Payment | null =
    amount > 0
      ? {
          id: ids.id(),
          memberId: member.id,
          termId: term.id,
          date: input.today,
          amount,
          method: input.method ?? 'cash',
          receiptNo: input.receiptNo ?? null,
          createdBy: input.by,
          createdAt: now,
          voidedAt: null,
          voidReason: null,
          voidedBy: null,
        }
      : null;
  return { member, term, payment };
}

/**
 * Decision 13: the new period starts at the later of today and the current end.
 * Renewing early keeps the days already paid for; renewing late never starts in the past.
 */
export function renew(member: Member, input: { plan: Plan; fee: number; by: string; today: string }, ids: Ids): Term {
  if (!(input.fee > 0)) throw new RuleError('The plan needs a fee.');
  const start = laterOf(input.today, member.expiryDate);
  return {
    id: ids.id(),
    memberId: member.id,
    plan: input.plan,
    start,
    end: addMonths(start, PLAN_MONTHS[input.plan]),
    fee: input.fee,
    cardGiven: false,
    promisedBy: null,
    createdBy: input.by,
    createdOn: input.today,
  };
}

/**
 * A payment goes to the oldest period still owing and may not exceed what that
 * period owes. Returns the payment and the period with its promise updated:
 * cleared when paid off, otherwise kept or set to about a week out.
 */
export function recordPayment(
  member: Member,
  input: {
    id: string;
    amount: number;
    method: Method;
    date: string;
    receiptNo: string | null;
    promisedBy?: string | null;
    by: string;
    today: string;
  },
  ids: Ids,
): { payment: Payment; term: Term } {
  const term = owingTerm(member);
  if (!term) throw new RuleError('Nothing is owed on this member.');
  const due = termBalance(member, term);
  if (!Number.isInteger(input.amount) || input.amount <= 0) throw new RuleError('Enter an amount in whole rupees.');
  if (input.amount > due) throw new RuleError(`Only ${rs(due)} is due on this plan.`);

  const left = due - input.amount;
  return {
    payment: {
      id: input.id,
      memberId: member.id,
      termId: term.id,
      date: input.date,
      amount: input.amount,
      method: input.method,
      receiptNo: input.receiptNo,
      createdBy: input.by,
      createdAt: ids.now(),
      voidedAt: null,
      voidReason: null,
      voidedBy: null,
    },
    term: {
      ...term,
      promisedBy: left > 0 ? (input.promisedBy ?? term.promisedBy ?? shiftDays(input.today, DEFAULT_PROMISE_DAYS)) : null,
    },
  };
}

/** A mistyped payment is voided with a reason, never deleted: the money trail stays. */
export function voidPayment(payment: Payment, input: { reason: string; by: string }, ids: Ids): Payment {
  if (payment.voidedAt) throw new RuleError('This payment is already voided.');
  const reason = input.reason.trim();
  if (reason.length < 3) throw new RuleError('Say why this payment is being voided.');
  return { ...payment, voidedAt: ids.now(), voidReason: reason, voidedBy: input.by };
}

export function giveCard(term: Term): Term {
  return { ...term, cardGiven: true };
}
