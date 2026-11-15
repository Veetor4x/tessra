import { kvs } from '@forge/kvs';
import type { Check } from '../types';

// One check per request: `check:{issueKey}` (CLAUDE.md section 6).
const key = (issueKey: string) => `check:${issueKey}`;

export async function getCheck(issueKey: string): Promise<Check | undefined> {
  return kvs.get<Check>(key(issueKey));
}

export async function saveCheck(check: Check): Promise<void> {
  await kvs.set(key(check.issueKey), check);
}
