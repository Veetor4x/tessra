// Rules engine: pure TS, no I/O. Real rules are built Nov 20-24.
import type { Verdict } from '../types';

export interface RuleResult {
  verdict: Verdict;
  reasons: string[]; // max 3, plain English
}

const RANK: Record<Verdict, number> = { green: 0, amber: 1, red: 2 };

/** Combine rule outputs: worst verdict wins, keep at most 3 reasons. */
export function combine(results: RuleResult[]): RuleResult {
  let verdict: Verdict = 'green';
  const reasons: string[] = [];
  for (const r of results) {
    if (RANK[r.verdict] > RANK[verdict]) verdict = r.verdict;
    reasons.push(...r.reasons);
  }
  return { verdict, reasons: reasons.slice(0, 3) };
}
