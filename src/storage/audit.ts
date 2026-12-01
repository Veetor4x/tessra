import { kvs, WhereConditions } from '@forge/kvs';
import type { AuditEntry } from '../types';

// Append-only audit log: `audit:{scope}:{timestamp}-{random}` (CLAUDE.md section 6).
// scope = an issue key (e.g. FIN-12) or "settings" for setup-page changes.

export async function appendAudit(scope: string, actorId: string, action: string, detail: string): Promise<void> {
  const at = new Date().toISOString();
  const entry: AuditEntry = { actorId, action, detail, at };
  await kvs.set(`audit:${scope}:${at}-${Math.random().toString(36).slice(2, 8)}`, entry);
}

/** Newest first. */
export async function listAudit(scope: string, limit = 50): Promise<AuditEntry[]> {
  const out: AuditEntry[] = [];
  let cursor: string | undefined;
  do {
    let q = kvs.query().where('key', WhereConditions.beginsWith(`audit:${scope}:`)).limit(100);
    if (cursor) q = q.cursor(cursor);
    const page = await q.getMany<AuditEntry>();
    out.push(...page.results.map((r) => r.value));
    cursor = page.nextCursor;
  } while (cursor);
  return out.sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
}
