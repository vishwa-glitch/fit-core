// The on-phone database (plan step 6), run against real SQLite with the app's own SQL.
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';

import { assemble, balance, newMember, recordPayment, voidPayment } from '../src/data/model.ts';
import { SCHEMA_VERSION, insertNewMember, insertPayment, isEmpty, loadAll, markVoided, migrate, schemaVersion, seedDatabase, setSetting } from '../src/data/repo.ts';
import { BRANCHES, STAFF, buildSeed } from '../src/data/seed.ts';
import { openNodeDb } from './db-node.ts';

const TODAY = '2026-11-30';
const GYM = { id: 'gym-1', name: 'Heartbeat' };

function fresh(path?: string) {
  const db = openNodeDb(path);
  migrate(db);
  if (isEmpty(db)) {
    const s = buildSeed(TODAY);
    seedDatabase(db, { gym: GYM, branches: BRANCHES, staff: STAFF, records: s.records, terms: s.terms, payments: s.payments });
  }
  return db;
}

let n = 0;
const ids = { id: () => `t-${++n}`, now: () => `${TODAY}T11:00:00.000Z` };
const members = (db: ReturnType<typeof fresh>) => {
  const s = loadAll(db);
  return assemble(s.records, s.terms, s.payments);
};
const find = (db: ReturnType<typeof fresh>, name: string) => {
  const m = members(db).find((x) => x.name === name);
  if (!m) throw new Error(name);
  return m;
};

describe('schema', () => {
  test('migrates to the latest version, and a second run changes nothing', () => {
    const db = openNodeDb();
    assert.equal(migrate(db), SCHEMA_VERSION);
    assert.equal(migrate(db), SCHEMA_VERSION);
    assert.equal(schemaVersion(db), SCHEMA_VERSION);
  });
  test('the seeded database reads back exactly what the seed built', () => {
    const db = fresh();
    const s = buildSeed(TODAY);
    const want = assemble(s.records, s.terms, s.payments).sort((a, b) => a.id.localeCompare(b.id));
    const got = members(db).sort((a, b) => a.id.localeCompare(b.id));
    assert.deepEqual(got, want);
  });
});

describe('saving', () => {
  test('a new member survives closing and reopening the database (app restart)', () => {
    const path = join(mkdtempSync(join(tmpdir(), 'fitcore-')), 'fitcore.db');
    const db1 = fresh(path);
    const rows = newMember({ branchId: 'b3', number: 999, name: 'New Person', phone: '9000000001', start: TODAY, plan: 'monthly', fee: 1600, amount: 800, method: 'upi', by: 'staff-anil', today: TODAY }, ids);
    insertNewMember(db1, rows);
    db1.close();
    const db2 = fresh(path);
    const m = find(db2, 'New Person');
    assert.equal(balance(m), 800);
    assert.equal(m.createdBy, 'staff-anil');
    assert.equal(m.term.promisedBy, '2026-12-07');
    db2.close();
  });
  test('the same payment id twice stores one row (double tap)', () => {
    const db = fresh();
    const r = recordPayment(find(db, 'Ravi Kumar'), { id: 'pay-same', amount: 300, method: 'cash', date: TODAY, receiptNo: 'B3-9001', by: 'staff-anil', today: TODAY }, ids);
    assert.equal(insertPayment(db, r.payment, r.term), true);
    assert.equal(insertPayment(db, r.payment, r.term), false);
    assert.equal(find(db, 'Ravi Kumar').payments.filter((p) => p.id === 'pay-same').length, 1);
    assert.equal(balance(find(db, 'Ravi Kumar')), 500);
  });
  test('a duplicate ID No. in the same branch is refused and nothing is half-saved', () => {
    const db = fresh();
    const before = members(db).length;
    const rows = newMember({ branchId: 'b3', number: 471, name: 'Clash Person', phone: '9000000002', start: TODAY, plan: 'monthly', fee: 1600, amount: 1600, by: 'staff-anil', today: TODAY }, ids);
    assert.throws(() => insertNewMember(db, rows));
    assert.equal(members(db).length, before);
    assert.equal(loadAll(db).terms.some((t) => t.id === rows.term.id), false);
  });
  test('settings are saved and overwritten', () => {
    const db = fresh();
    setSetting(db, 'appearance', 'dark');
    setSetting(db, 'appearance', 'light');
    assert.equal(loadAll(db).settings.appearance, 'light');
  });
});

describe('the database guards money even if the app has a bug', () => {
  test('a payment past the fee is refused, and the promise update rolls back with it', () => {
    const db = fresh();
    const m = find(db, 'Ravi Kumar');
    const bad = { id: 'pay-over', memberId: m.id, termId: m.term.id, date: TODAY, amount: 900, method: 'cash' as const, receiptNo: null, createdBy: 'staff-anil', createdAt: ids.now(), voidedAt: null, voidReason: null, voidedBy: null };
    assert.throws(() => insertPayment(db, bad, { ...m.term, promisedBy: '2099-01-01' }), /exceeds/);
    assert.equal(find(db, 'Ravi Kumar').term.promisedBy, m.term.promisedBy);
  });
  test('payments cannot be deleted or have their amount changed', () => {
    const db = fresh();
    const p = find(db, 'Ravi Kumar').payments[0];
    assert.throws(() => db.run('DELETE FROM payment WHERE id = ?', [p.id]), /never deleted/);
    assert.throws(() => db.run('UPDATE payment SET amount = 1 WHERE id = ?', [p.id]), /cannot be edited/);
  });
  test('a void is stored once, keeps the row, and restores the balance', () => {
    const db = fresh();
    const m = find(db, 'Anjali Rao');
    assert.equal(balance(m), 0);
    const v = voidPayment(m.payments[0], { reason: 'recorded on wrong member', by: 'staff-anil' }, ids);
    markVoided(db, v);
    assert.equal(balance(find(db, 'Anjali Rao')), 1600);
    assert.equal(find(db, 'Anjali Rao').payments.length, 1);
    assert.throws(() => markVoided(db, v));
  });
});
