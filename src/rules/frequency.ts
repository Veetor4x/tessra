// Frequency rule: suppliers rarely change banks (pure, no I/O).
import type { RuleResult } from './engine';
import { daysBetween, type RuleInput } from './facts';

export const RECENT_CHANGE_DAYS = 180;

export function frequencyRule({ facts, supplier, today }: RuleInput): RuleResult {
  const history = supplier.bankHistory;
  const current = history[history.length - 1];
  if (!current || !facts.newAccountLast4 || facts.newAccountLast4 === current.ibanLast4) {
    return { verdict: 'green', reasons: [] };
  }
  const days = daysBetween(current.since, today);
  if (days >= 0 && days < RECENT_CHANGE_DAYS) {
    return { verdict: 'red', reasons: [`Bank details already changed ${days} day(s) ago. Suppliers rarely change twice so fast.`] };
  }
  if (history.length === 1 && days >= 365) {
    return {
      verdict: 'amber',
      reasons: [`${supplier.name} has used the same bank since ${current.since.slice(0, 4)} and never changed it.`],
    };
  }
  return { verdict: 'green', reasons: [] };
}
