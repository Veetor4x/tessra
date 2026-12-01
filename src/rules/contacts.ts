// Contacts rule: recently changed phone/email on file, or a new number in the request (pure, no I/O).
import type { RuleResult } from './engine';
import { daysBetween, type RuleInput } from './facts';

export const RECENT_CONTACT_DAYS = 14;
const digits = (s: string) => s.replace(/\D/g, '');

export function contactsRule({ facts, supplier, today }: RuleInput): RuleResult {
  const reasons: string[] = [];
  let verdict: RuleResult['verdict'] = 'green';

  if (supplier.contactChangedAt) {
    const days = daysBetween(supplier.contactChangedAt, today);
    if (days >= 0 && days < RECENT_CONTACT_DAYS) {
      verdict = 'red';
      reasons.push(
        `${supplier.name}'s phone or email on file changed ${days === 0 ? 'today' : `${days} day(s) ago`}. Don't trust the new number; check it first.`,
      );
    }
  }
  if (facts.newPhone && supplier.phoneOnFile && !digits(supplier.phoneOnFile).endsWith(digits(facts.newPhone).slice(-7))) {
    if (verdict === 'green') verdict = 'amber';
    reasons.push(`The request gives a different phone number. Only call the number on file.`);
  }
  return { verdict, reasons };
}
