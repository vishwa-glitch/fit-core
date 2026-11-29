/**
 * Seed data for milestone 1.
 *
 * Everything here is invented except the shape: the notebook has name, join
 * date, expiry date, amount and amount left (fitcore/HANDOFF.md section 4).
 * The gym's real fee is still unknown (section 13), so the fees below are
 * plausible placeholders, not quoted numbers.
 *
 * Dates are relative to "today" so the demo never goes stale. Two branches are
 * seeded, not one: the owner screen shows an across-branches roll-up.
 */

import type { Branch, Member, Payment, Plan } from './model';
import { PLAN_MONTHS, addMonths, shiftDays, todayLocal } from './model';

export const FEES: Record<Plan, number> = {
  monthly: 1600,
  '3-month': 4500,
  '6-month': 8500,
};

export const BRANCHES: Branch[] = [
  { id: 'b3', name: 'Branch 3' },
  { id: 'b5', name: 'Branch 5' },
];

/** The gym's name as staff and members say it. Text only: FitCore is the brand (decision 14). */
export const GYM_NAME = 'Heartbeat';

export const DEFAULT_BRANCH_ID = 'b3';

type Spec = {
  name: string;
  phone: string;
  branchId: string;
  plan: Plan;
  /** Days from today until the plan runs out. Negative means it already did. */
  expiryInDays: number;
  /** Payments already collected for this plan, with how long ago each was taken. */
  collected: { daysAgo: number; amount: number }[];
};

const SPECS: Spec[] = [
  // Branch 3
  {
    name: 'Ravi Kumar',
    phone: '9849012345',
    branchId: 'b3',
    plan: 'monthly',
    expiryInDays: 6,
    collected: [{ daysAgo: 24, amount: 800 }],
  },
  {
    name: 'Meera Joshi',
    phone: '9849012301',
    branchId: 'b3',
    plan: 'monthly',
    expiryInDays: -1,
    collected: [],
  },
  {
    name: 'Suresh Reddy',
    phone: '9849022110',
    branchId: 'b3',
    plan: '3-month',
    expiryInDays: 40,
    collected: [{ daysAgo: 2, amount: 2000 }],
  },
  {
    name: 'Lakshmi Devi',
    phone: '9849033220',
    branchId: 'b3',
    plan: 'monthly',
    expiryInDays: 3,
    collected: [{ daysAgo: 0, amount: 1000 }],
  },
  {
    name: 'Anjali Rao',
    phone: '9849044330',
    branchId: 'b3',
    plan: 'monthly',
    expiryInDays: 12,
    collected: [{ daysAgo: 0, amount: 1600 }],
  },
  {
    name: 'Imran Khan',
    phone: '9849055440',
    branchId: 'b3',
    plan: '6-month',
    expiryInDays: 120,
    collected: [{ daysAgo: 1, amount: 8500 }],
  },
  {
    name: 'Vikram Singh',
    phone: '9849066550',
    branchId: 'b3',
    plan: 'monthly',
    expiryInDays: -8,
    collected: [{ daysAgo: 5, amount: 1600 }],
  },
  {
    name: 'Priya Nair',
    phone: '9849077660',
    branchId: 'b3',
    plan: 'monthly',
    expiryInDays: 0,
    collected: [{ daysAgo: 0, amount: 1600 }],
  },
  {
    name: 'Ramesh Babu',
    phone: '9849088770',
    branchId: 'b3',
    plan: '3-month',
    expiryInDays: 75,
    collected: [{ daysAgo: 14, amount: 4500 }],
  },
  {
    name: 'Neha Gupta',
    phone: '9849099880',
    branchId: 'b3',
    plan: 'monthly',
    expiryInDays: 19,
    collected: [{ daysAgo: 11, amount: 1600 }],
  },
  // Branch 5
  {
    name: 'Kavita Sharma',
    phone: '9959012345',
    branchId: 'b5',
    plan: 'monthly',
    expiryInDays: 14,
    collected: [{ daysAgo: 16, amount: 1600 }],
  },
  {
    name: 'Arjun Das',
    phone: '9959012301',
    branchId: 'b5',
    plan: 'monthly',
    expiryInDays: -3,
    collected: [],
  },
  {
    name: 'Fatima Begum',
    phone: '9959022110',
    branchId: 'b5',
    plan: '3-month',
    expiryInDays: 55,
    collected: [{ daysAgo: 4, amount: 3000 }],
  },
  {
    name: 'Naveen Kumar',
    phone: '9959033220',
    branchId: 'b5',
    plan: '6-month',
    expiryInDays: 150,
    collected: [{ daysAgo: 20, amount: 8500 }],
  },
  {
    name: 'Divya Menon',
    phone: '9959044330',
    branchId: 'b5',
    plan: 'monthly',
    expiryInDays: 2,
    collected: [{ daysAgo: 0, amount: 800 }],
  },
  {
    name: 'Sohail Ahmed',
    phone: '9959055440',
    branchId: 'b5',
    plan: 'monthly',
    expiryInDays: -20,
    collected: [{ daysAgo: 22, amount: 1600 }],
  },
];

function slug(name: string): string {
  return name.toLowerCase().replace(/[^a-z]+/g, '-');
}

function toMember(spec: Spec, index: number, today: string): Member {
  const id = `${spec.branchId}-${slug(spec.name)}`;
  const expiryDate = shiftDays(today, spec.expiryInDays);
  const joinDate = addMonths(expiryDate, -PLAN_MONTHS[spec.plan]);
  const payments: Payment[] = spec.collected.map((row, n) => ({
    id: `${id}-p${n + 1}`,
    date: shiftDays(today, -row.daysAgo),
    amount: row.amount,
  }));

  return {
    id,
    name: spec.name,
    phone: spec.phone,
    branchId: spec.branchId,
    plan: spec.plan,
    joinDate,
    expiryDate,
    fee: FEES[spec.plan],
    payments,
  };
}

/** Build the seed set with every date relative to `today`. */
export function buildSeed(today: string): Member[] {
  return SPECS.map((spec, index) => toMember(spec, index, today));
}

export const TODAY = todayLocal();
export const SEED_MEMBERS = buildSeed(TODAY);

export function branchName(branchId: string): string {
  return BRANCHES.find((b) => b.id === branchId)?.name ?? 'Branch';
}

