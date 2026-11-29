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
