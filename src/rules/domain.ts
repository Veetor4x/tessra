// Domain rule: sender / reply-to vs the supplier's known email domain (pure, no I/O).
import type { RuleResult } from './engine';
import { domainOf, type RuleInput } from './facts';

/** Damerau-Levenshtein (optimal string alignment) distance. */
export function editDistance(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

/** Undo common look-alike tricks: 0→o, 1/i→l, rn→m, vv→w, and drop dashes. */
const skeleton = (s: string) =>
  s.toLowerCase().replace(/rn/g, 'm').replace(/vv/g, 'w').replace(/0/g, 'o').replace(/[1i]/g, 'l').replace(/-/g, '');

const nameLabel = (domain: string) => domain.split('.')[0];

/** Same company domain or a subdomain of it. */
export const sameDomain = (d: string, known: string) => d === known || d.endsWith(`.${known}`);

/** Close to the real domain but not it: typos, swapped letters, homoglyphs, other TLD. */
export function isLookalike(d: string, known: string): boolean {
  if (sameDomain(d, known)) return false;
  if (editDistance(d, known) <= 2) return true;
  if (skeleton(d) === skeleton(known)) return true;
  const a = nameLabel(d);
  const b = nameLabel(known);
  return b.length >= 5 && (skeleton(a) === skeleton(b) || editDistance(a, b) <= 2);
}

export function domainRule({ facts, supplier }: RuleInput): RuleResult {
  const known = supplier.domain.toLowerCase();
  const sender = domainOf(facts.senderEmail);
  const replyTo = domainOf(facts.replyToEmail);
  const reasons: string[] = [];
  let verdict: RuleResult['verdict'] = 'green';

  if (sender && !sameDomain(sender, known)) {
    if (isLookalike(sender, known)) {
      verdict = 'red';
      reasons.push(`Sent from ${sender}, which looks like ${known} but isn't.`);
    } else {
      verdict = 'amber';
      reasons.push(`Sent from ${sender}, not ${supplier.name}'s usual domain (${known}).`);
    }
  }
  if (replyTo && !sameDomain(replyTo, known) && replyTo !== sender) {
    verdict = 'red';
    reasons.push(`Replies go to ${replyTo}, not to ${known}.`);
  }
  return { verdict, reasons };
}
