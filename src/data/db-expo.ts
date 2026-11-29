/**
 * The phone's database: one SQLite file, opened synchronously at start-up.
 * Web has its own twin (db-expo.web.ts) that returns null.
 */

import { openDatabaseSync } from 'expo-sqlite';

import type { Db, Param } from './db';

export function openAppDb(): Db | null {
  const d = openDatabaseSync('fitcore.db');
  return {
    exec: (sql) => d.execSync(sql),
    run: (sql, params: Param[] = []) => ({ changes: d.runSync(sql, params).changes }),
    all: <T,>(sql: string, params: Param[] = []) => d.getAllSync<T>(sql, params),
    get: <T,>(sql: string, params: Param[] = []) => d.getFirstSync<T>(sql, params),
    tx: (fn) => d.withTransactionSync(fn),
  };
}
