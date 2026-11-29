// The sample data must obey the same rules as real data (plan step 5).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { assemble, attention, balance, cardDue, termBalance } from '../src/data/model.ts';
import { buildSeed } from '../src/data/seed.ts';

for (const today of ['2026-11-30', '2027-01-31', '2028-02-29']) {
  const seed = buildSeed(today);
  const members = assemble(seed.records, seed.terms, seed.payments);

  test(`${today}: every member has a plan, and nobody is dropped`, () => {
    assert.equal(members.length, seed.records.length);
  });
  test(`${today}: no payment is dated before its plan started or after today`, () => {
    const termById = new Map(seed.terms.map((t) => [t.id, t]));
    for (const p of seed.payments) {
      const t = termById.get(p.termId);
      if (!t) throw new Error(`payment ${p.id} has no plan`);
      assert.ok(p.date >= t.start, `${p.id} paid ${p.date} before plan start ${t.start}`);
      assert.ok(p.date <= today, `${p.id} is in the future`);
    }
  });
  test(`${today}: no plan is overpaid; promises only where money is owed`, () => {
    for (const m of members) {
      for (const t of m.terms) {
        const paidOnTerm = m.payments.filter((p) => p.termId === t.id).reduce((s, p) => s + p.amount, 0);
        assert.ok(paidOnTerm <= t.fee, `${m.name} overpaid`);
        if (t.promisedBy) assert.ok(termBalance(m, t) > 0, `${m.name} has a promise but owes nothing`);
        if (t.cardGiven) assert.equal(termBalance(m, t), 0, `${m.name} got a card while owing`);
      }
    }
  });
  test(`${today}: ID numbers and receipt numbers are unique per branch`, () => {
    for (const b of seed.branches) {
      const nums = seed.records.filter((r) => r.branchId === b.id).map((r) => r.number);
      assert.equal(new Set(nums).size, nums.length);
    }
    const receipts = seed.payments.map((p) => p.receiptNo);
    assert.equal(new Set(receipts).size, receipts.length);
  });
  test(`${today}: the demo cases are all present (DEMO-SCRIPT pre-flight)`, () => {
    const lists = attention(members, today);
    assert.ok(lists.ended.length >= 2, 'two overdue');
    assert.ok(lists.ending.length >= 1, 'one ending this week');
    assert.ok(members.some((m) => balance(m) > 0 && m.payments.length > 0), 'a part payment');
    for (const plan of ['3-month', '6-month', 'annual'] as const) assert.ok(members.some((m) => m.plan === plan), plan);
    assert.ok(members.some((m) => m.terms.length > 1), 'a renewal');
    assert.equal(members.some(cardDue), false, 'seed has no card left un-given');
  });
}
