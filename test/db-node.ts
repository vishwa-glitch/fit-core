// node:sqlite behind the app's Db interface, so tests run the app's real SQL.
import { DatabaseSync } from 'node:sqlite';

import type { Db, Param } from '../src/data/db.ts';

export function openNodeDb(path = ':memory:'): Db & { close(): void } {
  const d = new DatabaseSync(path);
  return {
    exec: (sql) => d.exec(sql),
    run: (sql, params: Param[] = []) => ({ changes: Number(d.prepare(sql).run(...params).changes) }),
    all: <T,>(sql: string, params: Param[] = []) => d.prepare(sql).all(...params) as T[],
    get: <T,>(sql: string, params: Param[] = []) => (d.prepare(sql).get(...params) as T | undefined) ?? null,
    tx(fn) {
      d.exec('BEGIN');
      try {
        fn();
        d.exec('COMMIT');
      } catch (e) {
        d.exec('ROLLBACK');
        throw e;
      }
    },
    close: () => d.close(),
  };
}
