// Timing rule: close to the next payment, and pressure / secrecy words (pure, no I/O).
import type { RuleResult } from './engine';
import { daysBetween, money, type RuleInput } from './facts';

export const SOON_DAYS = 7;
const SECRECY = ['confidential', 'keep this between us', "don't tell", 'do not tell', "don't call", 'do not call', 'cannot take calls', "can't take calls", 'discreet'];
const URGENCY = ['urgent', 'urgently', 'asap', 'as soon as possible', 'immediately', 'today', 'right away', 'before the payment run'];

/** Whole-word / phrase matches, in list order, deduplicated. */
export function findWords(text: string, words: string[]): string[] {
  const t = ` ${text.toLowerCase().replace(/[’]/g, "'").replace(/\s+/g, ' ')} `;
  return words.filter((w) => new RegExp(`[^a-z']${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^a-z']`).test(t));
}

export function timingRule({ facts, supplier, today }: RuleInput): RuleResult {
  const reasons: string[] = [];
  let verdict: RuleResult['verdict'] = 'green';

  const secrecy = findWords(facts.text, SECRECY);
  const urgency = findWords(facts.text, URGENCY);
  if (secrecy.length) {
    verdict = 'red';
    reasons.push(`Asks for secrecy: ${secrecy.slice(0, 2).map((w) => `"${w}"`).join(', ')}.`);
  } else if (urgency.length) {
    verdict = 'amber';
    reasons.push(`Uses pressure words: ${urgency.slice(0, 3).map((w) => `"${w}"`).join(', ')}.`);
  }

  if (supplier.nextPaymentDate) {
    const days = daysBetween(today, supplier.nextPaymentDate);
    if (days >= 0 && days <= SOON_DAYS) {
      if (verdict === 'green') verdict = 'amber';
      const when = days === 0 ? 'on the day of' : days === 1 ? '1 day before' : `${days} days before`;
      const amount = supplier.nextPaymentAmount != null ? ` the ${money(supplier.nextPaymentAmount, supplier.currency)}` : ' the next';
      reasons.push(`Arrived ${when}${amount} payment.`);
    }
  }
  return { verdict, reasons };
}
