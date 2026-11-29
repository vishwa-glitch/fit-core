/**
 * The app's single source of data. On the phone it is the SQLite file (opened,
 * migrated and seeded on first launch); on web it is the sample data in memory.
 * Screens read through useStore(); every change goes through an action here,
 * is written to the database first, and only then shown.
 */

import { randomUUID } from 'expo-crypto';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

import type { Db } from './db';
import { openAppDb } from './db-expo';
import {
  DEFAULT_ENDING_WITHIN,
  assemble,
  nextReceiptNo,
  todayLocal,
  type Ids,
  type Member,
  type MemberRecord,
  type Payment,
  type Term,
} from './model';
import { insertNewMember, insertPayment, insertTerm, isEmpty, loadAll, markVoided, migrate, seedDatabase, setSetting, updateTerm, type Snapshot } from './repo';
import { BRANCHES, DEFAULT_BRANCH_ID, GYM_NAME, STAFF, buildSeed } from './seed';
import { AppearanceContext, DEFAULT_APPEARANCE, type Appearance } from '@/theme';

const GYM = { id: 'gym-heartbeat', name: GYM_NAME };

/** Web preview only: `?appearance=light` lets the screenshot check see both looks. */
function previewSettings(): Record<string, string> {
  const search = (globalThis as { location?: { search?: string } }).location?.search ?? '';
  const a = new URLSearchParams(search).get('appearance');
  return a === 'light' || a === 'dark' || a === 'system' ? { appearance: a } : {};
}

function seedSnapshot(today: string): Snapshot {
  const s = buildSeed(today);
  return {
    gym: GYM,
    branches: BRANCHES,
    staff: STAFF.map((x) => ({ ...x, pinHash: null, pinSalt: null })),
    records: s.records,
    terms: s.terms,
    payments: s.payments,
    settings: previewSettings(),
  };
}

/** Open, migrate and (first launch only) seed. Falls back to memory if the database fails. */
function boot(): { db: Db | null; snapshot: Snapshot; error: string | null } {
  const today = todayLocal();
  try {
    const db = openAppDb();
    if (!db) return { db: null, snapshot: seedSnapshot(today), error: null };
    migrate(db);
    if (isEmpty(db)) {
      const s = seedSnapshot(today);
      seedDatabase(db, { gym: GYM, branches: s.branches, staff: STAFF, records: s.records, terms: s.terms, payments: s.payments });
    }
    return { db, snapshot: loadAll(db), error: null };
  } catch (e) {
    return { db: null, snapshot: seedSnapshot(today), error: e instanceof Error ? e.message : String(e) };
  }
}

const upsert = <T extends { id: string }>(rows: T[], row: T) => {
  const i = rows.findIndex((r) => r.id === row.id);
  return i < 0 ? [...rows, row] : rows.map((r, n) => (n === i ? row : r));
};

export type Store = {
  /** True when changes are kept on this phone; false on the web preview or after a database error. */
  persistent: boolean;
  dbError: string | null;
  today: string;
  gymName: string;
  branches: Snapshot['branches'];
  staff: Snapshot['staff'];
  /** The branch this phone belongs to. */
  branchId: string;
  /** Who is at the desk. Until the PIN login (plan step 9) this is the owner. */
  staffId: string;
  members: Member[];
  /** Every member's raw record, for numbering across branches. */
  records: MemberRecord[];
  allPayments: Payment[];
  appearance: Appearance;
  endingWithin: number;
  ids: Ids;
  setAppearance: (a: Appearance) => void;
  setEndingWithin: (days: number) => void;
  saveNewMember: (rows: { member: MemberRecord; term: Term; payment: Payment | null }) => void;
  savePayment: (payment: Payment, term: Term) => boolean;
  saveNewTerm: (term: Term) => void;
  saveTerm: (term: Term) => void;
  saveVoid: (payment: Payment) => void;
  staffName: (id: string) => string;
  /** Next receipt number for a branch, from every receipt on this phone. */
  nextReceipt: (branchId: string) => string;
};

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [booted] = useState(boot);
  const { db, error } = booted;
  const [snapshot, setSnapshot] = useState<Snapshot>(booted.snapshot);

  /** Write to the database (if any), then show what the database now holds. */
  const commit = useCallback(
    (write: (d: Db) => void, inMemory: (s: Snapshot) => Snapshot) => {
      if (db) {
        write(db);
        setSnapshot(loadAll(db));
      } else {
        setSnapshot(inMemory);
      }
    },
    [db],
  );

  const today = todayLocal();
  const appearance = (snapshot.settings.appearance as Appearance | undefined) ?? DEFAULT_APPEARANCE;
  const endingWithin = Number(snapshot.settings.endingWithin ?? DEFAULT_ENDING_WITHIN);
  const members = useMemo(() => assemble(snapshot.records, snapshot.terms, snapshot.payments), [snapshot]);
  const ids = useMemo<Ids>(() => ({ id: () => randomUUID(), now: () => new Date().toISOString() }), []);

  const store: Store = {
    persistent: db !== null,
    dbError: error,
    today,
    gymName: snapshot.gym?.name ?? GYM_NAME,
    branches: snapshot.branches,
    staff: snapshot.staff,
    branchId: DEFAULT_BRANCH_ID,
    staffId: 'owner',
    members,
    records: snapshot.records,
    allPayments: snapshot.payments,
    appearance,
    endingWithin,
    ids,
    setAppearance: (a) =>
      commit((d) => setSetting(d, 'appearance', a), (s) => ({ ...s, settings: { ...s.settings, appearance: a } })),
    setEndingWithin: (days) =>
      commit((d) => setSetting(d, 'endingWithin', String(days)), (s) => ({ ...s, settings: { ...s.settings, endingWithin: String(days) } })),
    saveNewMember: (rows) =>
      commit(
        (d) => insertNewMember(d, rows),
        (s) => ({
          ...s,
          records: [...s.records, rows.member],
          terms: [...s.terms, rows.term],
          payments: rows.payment ? [...s.payments, rows.payment] : s.payments,
        }),
      ),
    savePayment: (payment, term) => {
      if (db) {
        const stored = insertPayment(db, payment, term);
        setSnapshot(loadAll(db));
        return stored;
      }
      // Web preview: React applies the update later, so decide from what is on screen now.
      if (snapshot.payments.some((p) => p.id === payment.id)) return false;
      setSnapshot((s) => ({ ...s, payments: [...s.payments, payment], terms: upsert(s.terms, term) }));
      return true;
    },
    saveNewTerm: (term) => commit((d) => insertTerm(d, term), (s) => ({ ...s, terms: [...s.terms, term] })),
    saveTerm: (term) => commit((d) => updateTerm(d, term), (s) => ({ ...s, terms: upsert(s.terms, term) })),
    saveVoid: (payment) => commit((d) => markVoided(d, payment), (s) => ({ ...s, payments: upsert(s.payments, payment) })),
    staffName: (id) => snapshot.staff.find((x) => x.id === id)?.name ?? 'Staff',
    nextReceipt: (branchId) => {
      const code = snapshot.branches.find((b) => b.id === branchId)?.code ?? 'FC';
      return nextReceiptNo(code, snapshot.payments.map((p) => p.receiptNo));
    },
  };

  return (
    <StoreContext.Provider value={store}>
      <AppearanceContext.Provider value={appearance}>{children}</AppearanceContext.Provider>
    </StoreContext.Provider>
  );
}

export function useStore(): Store {
  const s = useContext(StoreContext);
  if (!s) throw new Error('useStore must be used inside <StoreProvider>');
  return s;
}

/** The members on this phone's branch. */
export function useBranchMembers(): Member[] {
  const { members, branchId } = useStore();
  return useMemo(() => members.filter((m) => m.branchId === branchId), [members, branchId]);
}

export function useBranchName(branchId?: string): string {
  const { branches, branchId: own } = useStore();
  return branches.find((b) => b.id === (branchId ?? own))?.name ?? 'Branch';
}
