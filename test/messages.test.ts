// WhatsApp links open with exactly the text we built (plan step 7 check, started early).
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { reminderText, waLink, waNumber } from '../src/data/messages.ts';
import { assemble } from '../src/data/model.ts';
import { buildSeed } from '../src/data/seed.ts';

const TODAY = '2026-11-30';
const seed = buildSeed(TODAY);
const members = assemble(seed.records, seed.terms, seed.payments);
const byName = (n: string) => {
  const m = members.find((x) => x.name === n);
  if (!m) throw new Error(n);
  return m;
};

test('10-digit numbers get the India code; 12-digit 91 numbers are kept', () => {
  assert.equal(waNumber('98490 12345'), '919849012345');
  assert.equal(waNumber('+91 98490 12345'), '919849012345');
});

test('the link decodes back to the exact message', () => {
  const m = byName('Ravi Kumar');
  const text = reminderText(m, 'Heartbeat · Branch 3', TODAY);
  const url = new URL(waLink(m.phone, text));
  assert.equal(url.host, 'wa.me');
  assert.equal(url.pathname, '/919849012345');
  assert.equal(url.searchParams.get('text'), text);
});

test('ended member is asked to renew, and told about money still due', () => {
  const t = reminderText(byName('Meera Joshi'), 'Heartbeat', TODAY);
  assert.match(t, /^Hi Meera, your Monthly plan at Heartbeat ended on /);
  assert.match(t, /₹1,600 is also still due\./);
});

test('owing member is told the amount; settled member ending soon is asked to renew', () => {
  assert.match(reminderText(byName('Suresh Reddy'), 'Heartbeat', TODAY), /₹2,500 is still due/);
  assert.match(reminderText(byName('Priya Nair'), 'Heartbeat', TODAY), /ends today\. Reply here or visit the desk to renew\.$/);
});

// ---------- receipt text (decision 26a) ----------
import { receiptText } from '../src/data/messages.ts';
import { recordPayment } from '../src/data/model.ts';

function payAndRead(name: string, amount: number) {
  const m = byName(name);
  const ids = { id: () => 'r1', now: () => `${TODAY}T12:00:00.000Z` };
  const r = recordPayment(m, { id: 'pay-r', amount, method: 'upi', date: TODAY, receiptNo: 'B3-0042', by: 'staff-anil', today: TODAY }, ids);
  const after = assemble(seed.records, seed.terms.map((t) => (t.id === r.term.id ? r.term : t)), [...seed.payments, r.payment]).find((x) => x.id === m.id);
  if (!after) throw new Error('lost member');
  return receiptText({ gym: 'Heartbeat', branch: 'Branch 3', member: after, payment: r.payment, term: r.term, staffName: 'Anil' });
}

test('receipt, paid in full: card fields, zero balance, show-at-desk line', () => {
  const t = payAndRead('Ravi Kumar', 800);
  assert.match(t, /^\*HEARTBEAT · Branch 3\*\n_Membership receipt_/);
  assert.match(t, /ID No\.\s+471/);
  assert.match(t, /Name\s+Ravi Kumar/);
  assert.match(t, /Paid\s+₹800 · UPI · 30 Nov/);
  assert.match(t, /Balance\s+₹0/);
  assert.match(t, /Paid in full\* — show this message at the desk\./);
  assert.match(t, /Receipt B3-0042 · by Anil$/);
});

test('receipt, part paid: the balance, the promise, and the card is held', () => {
  const t = payAndRead('Suresh Reddy', 500);
  assert.match(t, /Balance\s+₹2,000/);
  assert.match(t, /₹2,000 still due\* by 5 Dec\. Your card is handed over once it is paid\./);
});

test('the monospace block is closed, so WhatsApp formats it', () => {
  const t = payAndRead('Ravi Kumar', 800);
  assert.equal((t.match(/```/g) ?? []).length, 2);
});

test('an old receipt keeps the balance it had, even after a later payment', () => {
  const m = byName('Suresh Reddy'); // ₹4,500 plan, ₹2,000 paid 2 days ago
  const first = m.payments[0];
  const later = { ...first, id: 'later', amount: 2500, createdAt: `${TODAY}T18:00:00.000Z`, receiptNo: 'B3-0099' };
  const after = assemble(seed.records, seed.terms, [...seed.payments, later]).find((x) => x.id === m.id);
  if (!after) throw new Error('lost');
  const t = receiptText({ gym: 'Heartbeat', branch: 'Branch 3', member: after, payment: first, term: after.term, staffName: 'Kiran' });
  assert.match(t, /Balance\s+₹2,500/);
  const t2 = receiptText({ gym: 'Heartbeat', branch: 'Branch 3', member: after, payment: later, term: after.term, staffName: 'Kiran' });
  assert.match(t2, /Balance\s+₹0/);
});
