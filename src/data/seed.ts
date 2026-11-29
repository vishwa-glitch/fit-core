/**
 * Sample data, model v2. Every name, number and amount is invented. The shape
 * comes from the notebook and the membership card (HANDOFF section 4 and the
 * 2026-11-30 addendum): ID No., name, joining date, renewal date, month or
 * annual, who did it. Fees are placeholders; the gym's real fees are unknown.
 *
 * Dates are relative to "today" so the demo never goes stale. Two branches,
 * so the owner screen has something to add up.
 */

import type { Branch, Member, MemberRecord, Method, Payment, Plan, Term } from './model';
import { PLAN_MONTHS, addMonths, assemble, laterOf, nextReceiptNo, shiftDays, todayLocal } from './model';

export const FEES: Record<Plan, number> = {
  monthly: 1600,
  '3-month': 4500,
  '6-month': 8500,
  annual: 15000,
};

export const BRANCHES: Branch[] = [
  { id: 'b3', name: 'Branch 3', code: 'B3' },
  { id: 'b5', name: 'Branch 5', code: 'B5' },
];

/** The gym's name as staff and members say it. Text only: FitCore is the brand (decision 14). */
export const GYM_NAME = 'Heartbeat';

export const DEFAULT_BRANCH_ID = 'b3';

/** Invented staff. PINs arrive with the login (plan step 9). */
export const STAFF = [
  { id: 'owner', name: 'Owner', role: 'owner' as const },
  { id: 'staff-anil', name: 'Anil', role: 'staff' as const },
  { id: 'staff-deepa', name: 'Deepa', role: 'staff' as const },
  { id: 'staff-kiran', name: 'Kiran', role: 'staff' as const },
];

type Spec = {
  name: string;
  phone: string;
  branchId: string;
  number: number;
  plan: Plan;
  /** Days from today until the current plan ends. Negative: it already did. */
  endsInDays: number;
  /** Payments on the current plan: how long ago, how much, how. */
  paid: { daysAgo: number; amount: number; method: Method }[];
  /** Days from today the balance was promised for. Negative: the promise is broken. */
  promiseInDays?: number;
  /** The member renewed this many days ago; the previous plan was paid in full. */
  renewedDaysAgo?: number;
  by: string;
};

const SPECS: Spec[] = [
  // Branch 3
  { name: 'Ravi Kumar', phone: '9849012345', branchId: 'b3', number: 471, plan: 'monthly', endsInDays: 6, paid: [{ daysAgo: 24, amount: 800, method: 'cash' }], promiseInDays: 2, by: 'staff-anil' },
  { name: 'Meera Joshi', phone: '9849012301', branchId: 'b3', number: 466, plan: 'monthly', endsInDays: -1, paid: [], by: 'staff-deepa' },
  { name: 'Suresh Reddy', phone: '9849022110', branchId: 'b3', number: 458, plan: '3-month', endsInDays: 40, paid: [{ daysAgo: 2, amount: 2000, method: 'upi' }], promiseInDays: 5, by: 'staff-kiran' },
  { name: 'Lakshmi Devi', phone: '9849033220', branchId: 'b3', number: 474, plan: 'monthly', endsInDays: 3, paid: [{ daysAgo: 0, amount: 1000, method: 'cash' }], promiseInDays: -2, by: 'staff-anil' },
  { name: 'Anjali Rao', phone: '9849044330', branchId: 'b3', number: 476, plan: 'monthly', endsInDays: 12, paid: [{ daysAgo: 0, amount: 1600, method: 'upi' }], by: 'staff-anil' },
  { name: 'Imran Khan', phone: '9849055440', branchId: 'b3', number: 431, plan: '6-month', endsInDays: 120, paid: [{ daysAgo: 1, amount: 8500, method: 'upi' }], by: 'staff-deepa' },
  { name: 'Vikram Singh', phone: '9849066550', branchId: 'b3', number: 452, plan: 'monthly', endsInDays: -8, paid: [{ daysAgo: 38, amount: 1600, method: 'cash' }], by: 'staff-kiran' },
  { name: 'Priya Nair', phone: '9849077660', branchId: 'b3', number: 468, plan: 'monthly', endsInDays: 0, paid: [{ daysAgo: 30, amount: 1600, method: 'cash' }], by: 'staff-deepa' },
  { name: 'Ramesh Babu', phone: '9849088770', branchId: 'b3', number: 440, plan: '3-month', endsInDays: 75, paid: [{ daysAgo: 14, amount: 4500, method: 'cash' }], by: 'staff-anil' },
  { name: 'Neha Gupta', phone: '9849099880', branchId: 'b3', number: 472, plan: 'monthly', endsInDays: 19, paid: [{ daysAgo: 11, amount: 1600, method: 'upi' }], by: 'staff-kiran' },
  { name: 'Arun Prakash', phone: '9849011223', branchId: 'b3', number: 412, plan: 'annual', endsInDays: 275, paid: [{ daysAgo: 90, amount: 15000, method: 'upi' }], by: 'staff-deepa' },
  { name: 'Karthik Iyer', phone: '9849022334', branchId: 'b3', number: 463, plan: 'monthly', endsInDays: 27, paid: [{ daysAgo: 3, amount: 1600, method: 'upi' }], renewedDaysAgo: 3, by: 'staff-anil' },
  // Branch 5
  { name: 'Kavita Sharma', phone: '9959012345', branchId: 'b5', number: 318, plan: 'monthly', endsInDays: 14, paid: [{ daysAgo: 16, amount: 1600, method: 'cash' }], by: 'staff-kiran' },
  { name: 'Arjun Das', phone: '9959012301', branchId: 'b5', number: 322, plan: 'monthly', endsInDays: -3, paid: [], by: 'staff-deepa' },
  { name: 'Fatima Begum', phone: '9959022110', branchId: 'b5', number: 301, plan: '3-month', endsInDays: 55, paid: [{ daysAgo: 4, amount: 3000, method: 'upi' }], promiseInDays: 3, by: 'staff-kiran' },
  { name: 'Naveen Kumar', phone: '9959033220', branchId: 'b5', number: 287, plan: '6-month', endsInDays: 150, paid: [{ daysAgo: 20, amount: 8500, method: 'cash' }], by: 'staff-anil' },
  { name: 'Divya Menon', phone: '9959044330', branchId: 'b5', number: 325, plan: 'monthly', endsInDays: 2, paid: [{ daysAgo: 0, amount: 800, method: 'cash' }], promiseInDays: 6, by: 'staff-deepa' },
  { name: 'Sohail Ahmed', phone: '9959055440', branchId: 'b5', number: 309, plan: 'monthly', endsInDays: -20, paid: [{ daysAgo: 50, amount: 1600, method: 'upi' }], by: 'staff-kiran' },
  { name: 'Sneha Kulkarni', phone: '9959066550', branchId: 'b5', number: 276, plan: 'annual', endsInDays: 200, paid: [{ daysAgo: 165, amount: 15000, method: 'cash' }], by: 'staff-anil' },
];

function slug(name: string): string {
  return name.toLowerCase().replace(/[^a-z]+/g, '-');
}

const at = (date: string) => `${date}T09:00:00.000Z`;

/** Build every row with dates relative to `today`. Pure: same input, same rows. */
export function buildSeed(today: string) {
  const records: MemberRecord[] = [];
  const terms: Term[] = [];
  const payments: Payment[] = [];

  for (const spec of SPECS) {
    const id = `${spec.branchId}-${slug(spec.name)}`;
    const months = PLAN_MONTHS[spec.plan];
    const end = shiftDays(today, spec.endsInDays);
    const start = addMonths(end, -months);
    const fee = FEES[spec.plan];
    const paidNow = spec.paid.reduce((s, p) => s + p.amount, 0);

    let joinDate = start;
    if (spec.renewedDaysAgo !== undefined) {
      // The previous period ended where this one starts, and was paid in full.
      const prevStart = addMonths(start, -months);
      joinDate = prevStart;
      const prevId = `${id}-t0`;
      terms.push({ id: prevId, memberId: id, plan: spec.plan, start: prevStart, end: start, fee, cardGiven: true, promisedBy: null, createdBy: spec.by, createdOn: prevStart });
      payments.push({ id: `${id}-t0-p1`, memberId: id, termId: prevId, date: prevStart, amount: fee, method: 'cash', receiptNo: null, createdBy: spec.by, createdAt: at(prevStart), voidedAt: null, voidReason: null, voidedBy: null });
    }

    records.push({ id, branchId: spec.branchId, number: spec.number, name: spec.name, phone: spec.phone, joinDate, createdBy: spec.by, createdAt: at(joinDate) });
    const termId = `${id}-t1`;
    terms.push({
      id: termId,
      memberId: id,
      plan: spec.plan,
      start,
      end,
      fee,
      cardGiven: paidNow >= fee,
      promisedBy: paidNow < fee && spec.promiseInDays !== undefined ? shiftDays(today, spec.promiseInDays) : null,
      createdBy: spec.by,
      createdOn: spec.renewedDaysAgo !== undefined ? shiftDays(today, -spec.renewedDaysAgo) : start,
    });
    spec.paid.forEach((p, n) => {
      // Months differ in length, so "N days ago" can land before the plan began; clamp it.
      const date = laterOf(shiftDays(today, -p.daysAgo), start);
      payments.push({ id: `${termId}-p${n + 1}`, memberId: id, termId, date, amount: p.amount, method: p.method, receiptNo: null, createdBy: spec.by, createdAt: at(date), voidedAt: null, voidReason: null, voidedBy: null });
    });
  }

  // Receipt numbers per branch, oldest payment first, the way the desk would have issued them.
  for (const branch of BRANCHES) {
    const memberIds = new Set(records.filter((r) => r.branchId === branch.id).map((r) => r.id));
    const issued: string[] = [];
    payments
      .filter((p) => memberIds.has(p.memberId))
      .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
      .forEach((p) => {
        p.receiptNo = nextReceiptNo(branch.code, issued);
        issued.push(p.receiptNo);
      });
  }

  return { branches: BRANCHES, records, terms, payments };
}

export const TODAY = todayLocal();
const SEED = buildSeed(TODAY);
export const SEED_MEMBERS: Member[] = assemble(SEED.records, SEED.terms, SEED.payments);

export function branchName(branchId: string): string {
  return BRANCHES.find((b) => b.id === branchId)?.name ?? 'Branch';
}
