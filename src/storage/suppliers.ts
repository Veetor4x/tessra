import { kvs, WhereConditions } from '@forge/kvs';
import type { Supplier } from '../types';

// Suppliers live under `supplier:{id}` (CLAUDE.md section 6).
const PREFIX = 'supplier:';

export async function getSupplier(id: string): Promise<Supplier | undefined> {
  return kvs.get<Supplier>(PREFIX + id);
}

export async function listSuppliers(): Promise<Supplier[]> {
  const out: Supplier[] = [];
  let cursor: string | undefined;
  do {
    let q = kvs.query().where('key', WhereConditions.beginsWith(PREFIX)).limit(100);
    if (cursor) q = q.cursor(cursor);
    const page = await q.getMany<Supplier>();
    out.push(...page.results.map((r) => r.value));
    cursor = page.nextCursor;
  } while (cursor);
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Saves suppliers (insert or replace). A frozen supplier stays frozen:
 * re-importing a CSV must never quietly unfreeze a supplier caught in a scam.
 */
export async function saveSuppliers(suppliers: Supplier[]): Promise<void> {
  for (let i = 0; i < suppliers.length; i += 20) {
    const chunk = suppliers.slice(i, i + 20);
    const existing = await Promise.all(chunk.map((s) => getSupplier(s.id)));
    const items = chunk.map((s, j) => ({
      key: PREFIX + s.id,
      value: existing[j]?.status === 'frozen' ? { ...s, status: 'frozen' as const } : s,
    }));
    const res = await kvs.batchSet(items);
    if (res.failedKeys?.length) {
      throw new Error(`Could not save ${res.failedKeys.length} supplier(s).`);
    }
  }
}

export async function freezeSupplier(id: string): Promise<Supplier | undefined> {
  const s = await getSupplier(id);
  if (!s) return undefined;
  const frozen = { ...s, status: 'frozen' as const };
  await kvs.set(PREFIX + id, frozen);
  return frozen;
}

/** After a matched check: the verified account becomes the supplier's current bank. */
export async function addVerifiedBank(id: string, ibanLast4: string, country: string, since: string): Promise<void> {
  const s = await getSupplier(id);
  if (!s) return;
  await kvs.set(PREFIX + id, { ...s, bankHistory: [...s.bankHistory, { ibanLast4, country, since }] });
}
