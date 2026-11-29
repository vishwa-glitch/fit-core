/**
 * Schema, migrations and every read/write the app makes. No React Native
 * imports: test/repo.test.ts runs this against node's sqlite with the same SQL.
 *
 * Money rules are enforced twice: in model.ts (with a readable message) and
 * here in the database (so a bug in the app still cannot store a bad row):
 * a period can never be paid past its fee, and payments are never deleted or
 * edited — only voided.
 */

import type { Db, Param } from './db';
import type { Branch, MemberRecord, Payment, Plan, Term } from './model';

export type StaffRow = { id: string; name: string; role: 'owner' | 'staff'; pinHash: string | null; pinSalt: string | null };
export type Gym = { id: string; name: string };

export type Snapshot = {
  gym: Gym | null;
  branches: Branch[];
  staff: StaffRow[];
  records: MemberRecord[];
  terms: Term[];
  payments: Payment[];
  settings: Record<string, string>;
};

const MIGRATIONS: { version: number; sql: string }[] = [
  {
    version: 1,
    sql: `
CREATE TABLE gym (id TEXT PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE branch (
  id TEXT PRIMARY KEY,
  gym_id TEXT NOT NULL REFERENCES gym(id),
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE
);
CREATE TABLE staff (
  id TEXT PRIMARY KEY,
  gym_id TEXT NOT NULL REFERENCES gym(id),
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'staff')),
  pin_hash TEXT,
  pin_salt TEXT
);
CREATE TABLE member (
  id TEXT PRIMARY KEY,
  branch_id TEXT NOT NULL REFERENCES branch(id),
  number INTEGER NOT NULL CHECK (number > 0),
  name TEXT NOT NULL CHECK (length(name) >= 2),
  phone TEXT NOT NULL CHECK (length(phone) = 10),
  join_date TEXT NOT NULL,
  created_by TEXT NOT NULL REFERENCES staff(id),
  created_at TEXT NOT NULL,
  UNIQUE (branch_id, number)
);
CREATE TABLE term (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES member(id),
  plan TEXT NOT NULL CHECK (plan IN ('monthly', '3-month', '6-month', 'annual')),
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL CHECK (end_date > start_date),
  fee INTEGER NOT NULL CHECK (fee > 0),
  card_given INTEGER NOT NULL DEFAULT 0 CHECK (card_given IN (0, 1)),
  promised_by TEXT,
  created_by TEXT NOT NULL REFERENCES staff(id),
  created_on TEXT NOT NULL
);
CREATE TABLE payment (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES member(id),
  term_id TEXT NOT NULL REFERENCES term(id),
  date TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  method TEXT NOT NULL CHECK (method IN ('cash', 'upi')),
  receipt_no TEXT UNIQUE,
  created_by TEXT NOT NULL REFERENCES staff(id),
  created_at TEXT NOT NULL,
  voided_at TEXT,
  void_reason TEXT,
  voided_by TEXT REFERENCES staff(id),
  CHECK ((voided_at IS NULL) = (void_reason IS NULL))
);
CREATE TABLE setting (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE INDEX term_member ON term(member_id);
CREATE INDEX payment_member ON payment(member_id);
CREATE INDEX payment_term ON payment(term_id);

CREATE TRIGGER payment_within_fee BEFORE INSERT ON payment
WHEN (SELECT COALESCE(SUM(amount), 0) FROM payment WHERE term_id = NEW.term_id AND voided_at IS NULL)
     + NEW.amount > (SELECT fee FROM term WHERE id = NEW.term_id)
BEGIN SELECT RAISE(ABORT, 'payment exceeds what this plan owes'); END;

CREATE TRIGGER payment_never_deleted BEFORE DELETE ON payment
BEGIN SELECT RAISE(ABORT, 'payments are voided, never deleted'); END;

CREATE TRIGGER payment_money_fixed BEFORE UPDATE OF amount, term_id, member_id, date, method ON payment
BEGIN SELECT RAISE(ABORT, 'a recorded payment cannot be edited; void it instead'); END;

CREATE TRIGGER payment_void_once BEFORE UPDATE OF voided_at ON payment
WHEN OLD.voided_at IS NOT NULL
BEGIN SELECT RAISE(ABORT, 'payment already voided'); END;
`,
  },
];

export const SCHEMA_VERSION = MIGRATIONS[MIGRATIONS.length - 1].version;

export function schemaVersion(db: Db): number {
  db.exec('CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
  const row = db.get<{ value: string }>("SELECT value FROM meta WHERE key = 'schema_version'");
  return row ? Number(row.value) : 0;
}

/** Bring the database up to the latest schema. Each step is all-or-nothing. */
export function migrate(db: Db): number {
  db.exec('PRAGMA foreign_keys = ON');
  let current = schemaVersion(db);
  for (const m of MIGRATIONS) {
    if (m.version <= current) continue;
    db.tx(() => {
      db.exec(m.sql);
      db.run("INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', ?)", [String(m.version)]);
    });
    current = m.version;
  }
  return current;
}

export function isEmpty(db: Db): boolean {
  return (db.get<{ n: number }>('SELECT COUNT(*) AS n FROM gym')?.n ?? 0) === 0;
}

// ---------- rows <-> records ----------

type MemberRow = { id: string; branch_id: string; number: number; name: string; phone: string; join_date: string; created_by: string; created_at: string };
type TermRow = { id: string; member_id: string; plan: Plan; start_date: string; end_date: string; fee: number; card_given: number; promised_by: string | null; created_by: string; created_on: string };
type PaymentRow = { id: string; member_id: string; term_id: string; date: string; amount: number; method: 'cash' | 'upi'; receipt_no: string | null; created_by: string; created_at: string; voided_at: string | null; void_reason: string | null; voided_by: string | null };

const toTerm = (r: TermRow): Term => ({
  id: r.id, memberId: r.member_id, plan: r.plan, start: r.start_date, end: r.end_date, fee: r.fee,
  cardGiven: r.card_given === 1, promisedBy: r.promised_by, createdBy: r.created_by, createdOn: r.created_on,
});
const toPayment = (r: PaymentRow): Payment => ({
  id: r.id, memberId: r.member_id, termId: r.term_id, date: r.date, amount: r.amount, method: r.method,
  receiptNo: r.receipt_no, createdBy: r.created_by, createdAt: r.created_at, voidedAt: r.voided_at,
  voidReason: r.void_reason, voidedBy: r.voided_by,
});
const toMember = (r: MemberRow): MemberRecord => ({
  id: r.id, branchId: r.branch_id, number: r.number, name: r.name, phone: r.phone, joinDate: r.join_date,
  createdBy: r.created_by, createdAt: r.created_at,
});

export function loadAll(db: Db): Snapshot {
  const settings: Record<string, string> = {};
  for (const s of db.all<{ key: string; value: string }>('SELECT key, value FROM setting')) settings[s.key] = s.value;
  return {
    gym: db.get<Gym>('SELECT id, name FROM gym LIMIT 1'),
    branches: db.all<Branch>('SELECT id, name, code FROM branch ORDER BY name'),
    staff: db
      .all<{ id: string; name: string; role: 'owner' | 'staff'; pin_hash: string | null; pin_salt: string | null }>(
        'SELECT id, name, role, pin_hash, pin_salt FROM staff ORDER BY role DESC, name',
      )
      .map((s) => ({ id: s.id, name: s.name, role: s.role, pinHash: s.pin_hash, pinSalt: s.pin_salt })),
    records: db.all<MemberRow>('SELECT * FROM member').map(toMember),
    terms: db.all<TermRow>('SELECT * FROM term').map(toTerm),
    payments: db.all<PaymentRow>('SELECT * FROM payment').map(toPayment),
    settings,
  };
}

// ---------- writes ----------

function insertMemberRow(db: Db, m: MemberRecord) {
  db.run(
    'INSERT INTO member (id, branch_id, number, name, phone, join_date, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [m.id, m.branchId, m.number, m.name, m.phone, m.joinDate, m.createdBy, m.createdAt],
  );
}

export function insertTerm(db: Db, t: Term) {
  db.run(
    'INSERT INTO term (id, member_id, plan, start_date, end_date, fee, card_given, promised_by, created_by, created_on) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [t.id, t.memberId, t.plan, t.start, t.end, t.fee, t.cardGiven ? 1 : 0, t.promisedBy, t.createdBy, t.createdOn],
  );
}

/** Only the two things that change after a period is created: the card and the promise. */
export function updateTerm(db: Db, t: Term) {
  db.run('UPDATE term SET card_given = ?, promised_by = ? WHERE id = ?', [t.cardGiven ? 1 : 0, t.promisedBy, t.id]);
}

function insertPaymentRow(db: Db, p: Payment): number {
  const params: Param[] = [p.id, p.memberId, p.termId, p.date, p.amount, p.method, p.receiptNo, p.createdBy, p.createdAt];
  // OR IGNORE on the id only: a second tap with the same payment id stores nothing.
  return db.run(
    'INSERT INTO payment (id, member_id, term_id, date, amount, method, receipt_no, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING',
    params,
  ).changes;
}

export function insertNewMember(db: Db, rows: { member: MemberRecord; term: Term; payment: Payment | null }) {
  db.tx(() => {
    insertMemberRow(db, rows.member);
    insertTerm(db, rows.term);
    if (rows.payment) insertPaymentRow(db, rows.payment);
  });
}

/** Store a payment and its period's new promise together. Returns false if this payment id was already stored. */
export function insertPayment(db: Db, payment: Payment, term: Term): boolean {
  let stored = false;
  db.tx(() => {
    stored = insertPaymentRow(db, payment) === 1;
    if (stored) updateTerm(db, term);
  });
  return stored;
}

export function markVoided(db: Db, p: Payment) {
  const { changes } = db.run(
    'UPDATE payment SET voided_at = ?, void_reason = ?, voided_by = ? WHERE id = ? AND voided_at IS NULL',
    [p.voidedAt, p.voidReason, p.voidedBy, p.id],
  );
  if (changes !== 1) throw new Error('payment not found or already voided');
}

export function setSetting(db: Db, key: string, value: string) {
  db.run('INSERT INTO setting (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', [key, value]);
}

/** First launch only: the gym, branches, staff and the sample members, in one transaction. */
export function seedDatabase(
  db: Db,
  data: { gym: Gym; branches: Branch[]; staff: { id: string; name: string; role: 'owner' | 'staff' }[]; records: MemberRecord[]; terms: Term[]; payments: Payment[] },
) {
  db.tx(() => {
    db.run('INSERT INTO gym (id, name) VALUES (?, ?)', [data.gym.id, data.gym.name]);
    for (const b of data.branches) db.run('INSERT INTO branch (id, gym_id, name, code) VALUES (?, ?, ?, ?)', [b.id, data.gym.id, b.name, b.code]);
    for (const s of data.staff) db.run('INSERT INTO staff (id, gym_id, name, role) VALUES (?, ?, ?, ?)', [s.id, data.gym.id, s.name, s.role]);
    for (const m of data.records) insertMemberRow(db, m);
    for (const t of data.terms) insertTerm(db, t);
    for (const p of data.payments) {
      insertPaymentRow(db, p);
      if (p.voidedAt) markVoided(db, p);
    }
  });
}
