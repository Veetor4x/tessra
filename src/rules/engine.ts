// Rules engine: pure TS, no I/O. Runs every rule and combines them into one verdict.
import type { Supplier, Verdict } from '../types';
import type { RequestFacts } from './facts';
import { bankRule } from './iban';
import { domainRule } from './domain';
import { timingRule } from './timing';
import { contactsRule } from './contacts';
import { frequencyRule } from './frequency';

export interface RuleResult {
  verdict: Verdict;
  reasons: string[]; // plain English
}

export const MAX_REASONS = 3;
const RANK: Record<Verdict, number> = { green: 0, amber: 1, red: 2 };

/** Worst verdict wins. Reasons from the most serious rules come first; keep at most 3. */
export function combine(results: RuleResult[]): RuleResult {
  let verdict: Verdict = 'green';
  for (const r of results) if (RANK[r.verdict] > RANK[verdict]) verdict = r.verdict;
  const reasons = [...results]
    .sort((a, b) => RANK[b.verdict] - RANK[a.verdict]) // stable: keeps rule order within a level
    .flatMap((r) => r.reasons);
  return { verdict, reasons: [...new Set(reasons)].slice(0, MAX_REASONS) };
}

/** Does the request change bank details at all? */
export const isBankChange = (f: RequestFacts) => Boolean(f.newAccountLast4 || f.newBankCountry);

/**
 * Check one request against one supplier (or none found).
 * Any bank change is at least amber: it always needs a callback to the number on file.
 */
export function checkRequest(facts: RequestFacts, supplier: Supplier | null, today: string): RuleResult {
  if (!supplier) {
    return {
      verdict: 'amber',
      reasons: ["Couldn't match this request to a known supplier. Find out who really sent it before changing anything."],
    };
  }
  if (supplier.status === 'frozen') {
    return {
      verdict: 'red',
      reasons: [`${supplier.name} is frozen after a scam attempt. Don't change anything or pay until it's cleared.`],
    };
  }
  const input = { facts, supplier, today };
  const results = [domainRule, bankRule, timingRule, contactsRule, frequencyRule].map((rule) => rule(input));
  if (isBankChange(facts)) {
    const last4 = facts.newAccountLast4 ? ` ending ${facts.newAccountLast4}` : '';
    results.push({ verdict: 'amber', reasons: [`New bank account${last4}. Call ${supplier.name} on the number on file to confirm.`] });
  }
  return combine(results);
}
