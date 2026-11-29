/**
 * The smallest database surface the app needs. expo-sqlite implements it on
 * the phone (db-expo.ts); node's built-in sqlite implements it in tests. Both
 * run the same SQL, so the tests exercise the real queries.
 */

export type Param = string | number | null;
export type Row = Record<string, unknown>;

export interface Db {
  exec(sql: string): void;
  run(sql: string, params?: Param[]): { changes: number };
  all<T = Row>(sql: string, params?: Param[]): T[];
  get<T = Row>(sql: string, params?: Param[]): T | null;
  /** All-or-nothing: if `fn` throws, nothing it wrote is kept. */
  tx(fn: () => void): void;
}
