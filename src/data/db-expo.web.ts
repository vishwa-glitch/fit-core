/**
 * Web build: no SQLite. The web build is a preview (the phone is the product,
 * decision 8 + 2026-11-30 demo change), so it runs on the sample data in
 * memory and Settings says changes are not kept.
 */

import type { Db } from './db';

export function openAppDb(): Db | null {
  return null;
}
