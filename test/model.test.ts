// Rules for money, dates and status (plan step 5). Run: npm test
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  RuleError,
  addMonths,
  assemble,
  attention,
  balance,
  cardDue,
  dayDiff,
  endingSoon,
  giveCard,
  isIsoDate,
  newMember,
  nextMemberNumber,
  nextReceiptNo,
  owingTerm,
  paid,
  promisedBy,
  recordPayment,
  renew,
  rollup,
  rs,
  status,
  termBalance,
  voidPayment,
  type Member,
  type MemberRecord,
  type Payment,
  type Term,
} from '../src/data/model.ts';

const TODAY = '2026-11-30';

function idsFrom(prefix = 'x') {
  let n = 0;
  return { id: () => `${prefix}${++n}`, now: () => `${TODAY}T10:00:00.000Z` };
}

/** A tiny in-memory "store": add rows, read members back the way screens do. */
function store() {
  const members: MemberRecord[] = [];
  const terms: Term[] = [];
  const payments: Payment[] = [];
  const ids = idsFrom();
  return {
    ids,
    members,
    terms,
    payments,
    join(over: Partial<Parameters<typeof newMember>[0]> = {}) {
      const r = newMember(
        {
          branchId: 'b3',
          number: 481,
          name: 'Test Member',
          phone: '98490 12345',
          start: TODAY,
          plan: 'monthly',
          fee: 1600,
          amount: 0,
          by: 'staff-1',
          today: TODAY,
          ...over,
        },
        ids,
      );
      members.push(r.member);
      terms.push(r.term);
      if (r.payment) payments.push(r.payment);
      return r.member.id;
    },
    get(id: string): Member {
      const m = assemble(members, terms, payments).find((x) => x.id === id);
      if (!m) throw new Error(`member ${id} missing`);
      return m;
    },
    putTerm(t: Term) {
      const i = terms.findIndex((x) => x.id === t.id);
      if (i >= 0) terms[i] = t;
      else terms.push(t);
    },
    putPayment(p: Payment) {
      const i = payments.findIndex((x) => x.id === p.id);
      if (i >= 0) payments[i] = p;
      else payments.push(p);
    },
    all: () => assemble(members, terms, payments),
  };
}

describe('dates', () => {
  test('month end clamps: 31 Jan + 1 month = 28 Feb (decision 20)', () => {
    assert.equal(addMonths('2027-01-31', 1), '2027-02-28');
  });
  test('leap year: 31 Jan 2028 + 1 month = 29 Feb', () => {
    assert.equal(addMonths('2028-01-31', 1), '2028-02-29');
  });
  test('31 Mar + 1 month = 30 Apr; December rolls the year', () => {
    assert.equal(addMonths('2026-03-31', 1), '2026-04-30');
    assert.equal(addMonths('2026-12-15', 1), '2027-01-15');
  });
  test('1, 3, 6 and 12 months from 1 Sep 2026 (the card: joined 01 09 26, annual)', () => {
    assert.equal(addMonths('2026-09-01', 1), '2026-10-01');
    assert.equal(addMonths('2026-09-01', 3), '2026-12-01');
    assert.equal(addMonths('2026-09-01', 6), '2027-03-01');
    assert.equal(addMonths('2026-09-01', 12), '2027-09-01');
  });
  test('annual from 29 Feb 2028 clamps to 28 Feb 2029', () => {
    assert.equal(addMonths('2028-02-29', 12), '2029-02-28');
  });
  test('isIsoDate rejects impossible dates', () => {
    assert.equal(isIsoDate('2026-02-28'), true);
    assert.equal(isIsoDate('2026-02-30'), false);
    assert.equal(isIsoDate('30-11-2026'), false);
  });
  test('rupees use Indian grouping and the rupee sign', () => {
    assert.equal(rs(1600), '₹1,600');
    assert.equal(rs(100000), '₹1,00,000');
    assert.equal(rs(0), '₹0');
  });
});

describe('joining', () => {
  test('paid in full: nothing owed, no promise, card due', () => {
    const s = store();
    const m = s.get(s.join({ amount: 1600, method: 'upi' }));
    assert.equal(balance(m), 0);
    assert.equal(promisedBy(m), null);
    assert.equal(cardDue(m), true);
    assert.equal(m.expiryDate, '2026-12-30');
  });
  test('half paid: balance is the other half, promise defaults to a week out', () => {
    const s = store();
    const m = s.get(s.join({ amount: 800 }));
    assert.equal(balance(m), 800);
    assert.equal(paid(m), 800);
    assert.equal(promisedBy(m), '2026-12-07');
    assert.equal(cardDue(m), false);
  });
  test('nothing paid: owes the fee, no promise recorded', () => {
    const s = store();
    const m = s.get(s.join());
    assert.equal(balance(m), 1600);
    assert.equal(promisedBy(m), null);
  });
  test('bad input is refused with a reason', () => {
    const s = store();
    assert.throws(() => s.join({ name: ' ' }), RuleError);
    assert.throws(() => s.join({ phone: '12345' }), RuleError);
    assert.throws(() => s.join({ amount: 2000 }), RuleError);
    assert.throws(() => s.join({ number: 0 }), RuleError);
  });
  test('phone is stored as 10 digits; name is tidied', () => {
    const s = store();
    const m = s.get(s.join({ phone: '98490-12345', name: '  Ravi   Kumar ' }));
    assert.equal(m.phone, '9849012345');
    assert.equal(m.name, 'Ravi Kumar');
  });
});

describe('renewing (decision 13)', () => {
  test('10 days early keeps the 10 days: new period starts at the old end', () => {
    const s = store();
    const id = s.join({ start: '2026-11-10', amount: 1600 });
    const before = s.get(id);
    assert.equal(before.expiryDate, '2026-12-10');
    s.putTerm(renew(before, { plan: 'monthly', fee: 1600, by: 'staff-1', today: TODAY }, s.ids));
    const after = s.get(id);
    assert.equal(after.term.start, '2026-12-10');
    assert.equal(after.expiryDate, '2027-01-10');
    assert.equal(dayDiff(TODAY, before.expiryDate), 10);
  });
  test('45 days after the end: today + term, never a date in the past', () => {
    const s = store();
    const id = s.join({ start: '2026-09-16', amount: 1600 });
    assert.equal(s.get(id).expiryDate, '2026-10-16');
    s.putTerm(renew(s.get(id), { plan: 'monthly', fee: 1600, by: 'staff-1', today: TODAY }, s.ids));
    const m = s.get(id);
    assert.equal(m.term.start, TODAY);
    assert.equal(m.expiryDate, '2026-12-30');
  });
  test('a renewal owes its own fee: old payments do not count against it', () => {
    const s = store();
    const id = s.join({ amount: 1600 });
    s.putTerm(renew(s.get(id), { plan: '3-month', fee: 4500, by: 'staff-1', today: TODAY }, s.ids));
    const m = s.get(id);
    assert.equal(balance(m), 4500);
    assert.equal(paid(m), 0);
    assert.equal(m.plan, '3-month');
  });
});

describe('payments', () => {
  test('a half payment leaves the right balance and sets a promise', () => {
    const s = store();
    const id = s.join({ plan: '3-month', fee: 4500 });
    const r = recordPayment(
      s.get(id),
      { id: 'pay-1', amount: 2000, method: 'cash', date: TODAY, receiptNo: 'B3-0001', by: 'staff-1', today: TODAY },
      s.ids,
    );
    s.putPayment(r.payment);
    s.putTerm(r.term);
    const m = s.get(id);
    assert.equal(balance(m), 2500);
    assert.equal(promisedBy(m), '2026-12-07');
  });
  test('paying the rest clears the promise and makes the card due', () => {
    const s = store();
    const id = s.join({ amount: 800 });
    const r = recordPayment(
      s.get(id),
      { id: 'pay-2', amount: 800, method: 'upi', date: TODAY, receiptNo: null, by: 'staff-1', today: TODAY },
      s.ids,
    );
    s.putPayment(r.payment);
    s.putTerm(r.term);
    const m = s.get(id);
    assert.equal(balance(m), 0);
    assert.equal(promisedBy(m), null);
    assert.equal(cardDue(m), true);
    s.putTerm(giveCard(m.term));
    assert.equal(cardDue(s.get(id)), false);
  });
  test('more than is owed is refused', () => {
    const s = store();
    const id = s.join({ amount: 800 });
    assert.throws(
      () =>
        recordPayment(
          s.get(id),
          { id: 'p', amount: 900, method: 'cash', date: TODAY, receiptNo: null, by: 'staff-1', today: TODAY },
          s.ids,
        ),
      RuleError,
    );
  });
  test('nothing owed: a payment is refused', () => {
    const s = store();
    const id = s.join({ amount: 1600 });
    assert.equal(owingTerm(s.get(id)), null);
    assert.throws(
      () =>
        recordPayment(
          s.get(id),
          { id: 'p', amount: 100, method: 'cash', date: TODAY, receiptNo: null, by: 'staff-1', today: TODAY },
          s.ids,
        ),
      RuleError,
    );
  });
  test('old dues are paid off before the new period', () => {
    const s = store();
    const id = s.join({ amount: 1000 });
    s.putTerm(renew(s.get(id), { plan: 'monthly', fee: 1600, by: 'staff-1', today: TODAY }, s.ids));
    const m = s.get(id);
    assert.equal(balance(m), 600 + 1600);
    const target = owingTerm(m);
    assert.equal(target?.id, m.terms[0].id);
    const r = recordPayment(
      m,
      { id: 'p', amount: 600, method: 'cash', date: TODAY, receiptNo: null, by: 'staff-1', today: TODAY },
      s.ids,
    );
    assert.equal(r.payment.termId, m.terms[0].id);
  });
  test('a void restores the balance, needs a reason, and cannot happen twice', () => {
    const s = store();
    const id = s.join({ amount: 1600 });
    const p = s.payments[0];
    assert.throws(() => voidPayment(p, { reason: '', by: 'staff-1' }, s.ids), RuleError);
    const v = voidPayment(p, { reason: 'typed 1600, was 600', by: 'staff-1' }, s.ids);
    s.putPayment(v);
    const m = s.get(id);
    assert.equal(balance(m), 1600);
    assert.equal(m.payments.length, 1, 'the voided row stays in the history');
    assert.throws(() => voidPayment(v, { reason: 'again', by: 'staff-1' }, s.ids), RuleError);
  });
});

describe('Today lists', () => {
  test('paid in full and ending in 3 days: only in "ending", not owing or ended', () => {
    const s = store();
    const id = s.join({ start: '2026-11-03', amount: 1600 });
    const lists = attention(s.all(), TODAY);
    assert.deepEqual(lists.ending.map((m) => m.id), [id]);
    assert.equal(lists.owing.length, 0);
    assert.equal(lists.ended.length, 0);
    assert.equal(status(s.get(id), TODAY), 'ending');
  });
  test('ended and still owing: in both lists, status says ended', () => {
    const s = store();
    const id = s.join({ start: '2026-10-01', amount: 800 });
    const lists = attention(s.all(), TODAY);
    assert.ok(lists.ended.some((m) => m.id === id));
    assert.ok(lists.owing.some((m) => m.id === id));
    assert.equal(status(s.get(id), TODAY), 'expired');
  });
  test('the "ending soon" window follows the setting, not a fixed 7', () => {
    const s = store();
    const id = s.join({ start: '2026-11-05', amount: 1600 });
    const m = s.get(id);
    assert.equal(m.expiryDate, '2026-12-05');
    assert.equal(endingSoon(m, TODAY, 7), true);
    assert.equal(endingSoon(m, TODAY, 3), false);
  });
  test('ends today still counts as running', () => {
    const s = store();
    const m = s.get(s.join({ start: '2026-10-30', amount: 1600 }));
    assert.equal(m.expiryDate, TODAY);
    assert.equal(status(m, TODAY), 'ending');
  });
  test('owing list: broken promises first, then the nearest promise', () => {
    const s = store();
    const late = s.join({ number: 1, amount: 800, promisedBy: '2026-11-25' });
    const soon = s.join({ number: 2, amount: 800, promisedBy: '2026-12-02' });
    const later = s.join({ number: 3, amount: 800, promisedBy: '2026-12-20' });
    const order = attention(s.all(), TODAY).owing.map((m) => m.id);
    assert.deepEqual(order, [late, soon, later]);
  });
});

describe('roll-ups', () => {
  test('today and month totals skip voided payments and split cash from UPI', () => {
    const s = store();
    s.join({ number: 1, amount: 1600, method: 'upi' });
    s.join({ number: 2, amount: 800, method: 'cash' });
    s.join({ number: 3, amount: 500, method: 'cash' });
    s.putPayment(voidPayment(s.payments[2], { reason: 'wrong member', by: 'staff-1' }, s.ids));
    const r = rollup(s.all(), TODAY);
    assert.equal(r.collectedToday, 2400);
    assert.equal(r.collectedTodayCount, 2);
    assert.equal(r.upiToday, 1600);
    assert.equal(r.cashToday, 800);
    assert.equal(r.collectedMonth, 2400);
    assert.equal(r.outstanding, 800 + 1600);
    assert.equal(r.owingCount, 2);
  });
  test('new members and renewals this month', () => {
    const s = store();
    const old = s.join({ number: 1, start: '2026-10-05', amount: 1600 });
    s.join({ number: 2, amount: 1600 });
    s.putTerm(renew(s.get(old), { plan: 'monthly', fee: 1600, by: 'staff-1', today: TODAY }, s.ids));
    const r = rollup(s.all(), TODAY);
    assert.equal(r.newThisMonth, 1);
    assert.equal(r.renewalsThisMonth, 1);
  });
  test('per-period balances add up to the outstanding total', () => {
    const s = store();
    const id = s.join({ amount: 1000 });
    s.putTerm(renew(s.get(id), { plan: 'monthly', fee: 1600, by: 'staff-1', today: TODAY }, s.ids));
    const m = s.get(id);
    const sum = m.terms.reduce((n, t) => n + termBalance(m, t), 0);
    assert.equal(sum, rollup([m], TODAY).outstanding);
  });
});

describe('numbering and assembly', () => {
  test('next ID No. is one more than the branch highest', () => {
    assert.equal(nextMemberNumber([{ branchId: 'b3', number: 481 }, { branchId: 'b3', number: 482 }, { branchId: 'b5', number: 900 }], 'b3'), 483);
    assert.equal(nextMemberNumber([], 'b3'), 1);
  });
  test('receipt numbers count up per branch code', () => {
    assert.equal(nextReceiptNo('B3', []), 'B3-0001');
    assert.equal(nextReceiptNo('B3', ['B3-0009', 'B5-0040', null]), 'B3-0010');
  });
  test('the current period is the one that ends last; a member with no period is left out', () => {
    const s = store();
    const id = s.join({ amount: 1600 });
    s.putTerm(renew(s.get(id), { plan: '6-month', fee: 8500, by: 'staff-1', today: TODAY }, s.ids));
    assert.equal(s.get(id).plan, '6-month');
    s.members.push({ ...s.members[0], id: 'orphan', number: 999 });
    assert.equal(s.all().some((m) => m.id === 'orphan'), false);
  });
});
