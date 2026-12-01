import { kvs, WhereConditions } from '@forge/kvs';
import type { Check } from '../types';

/** All checks for one supplier (for supplier history). Small data: we scan the `check:` prefix. */
export async function listChecksForSupplier(supplierId: string): Promise<Check[]> {
  const out: Check[] = [];
  let cursor: string | undefined;
  do {
    let q = kvs.query().where('key', WhereConditions.beginsWith('check:')).limit(100);
    if (cursor) q = q.cursor(cursor);
    const page = await q.getMany<Check>();
    out.push(...page.results.map((r) => r.value).filter((c) => c.supplierId === supplierId));
    cursor = page.nextCursor;
  } while (cursor);
  return out;
}

/** Every stored check (payment run needs the ones still on hold). */
export async function listAllChecks(): Promise<Check[]> {
  const out: Check[] = [];
  let cursor: string | undefined;
  do {
    let q = kvs.query().where('key', WhereConditions.beginsWith('check:')).limit(100);
    if (cursor) q = q.cursor(cursor);
    const page = await q.getMany<Check>();
    out.push(...page.results.map((r) => r.value));
    cursor = page.nextCursor;
  } while (cursor);
  return out;
}
