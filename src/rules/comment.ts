// The short comment Tessra posts on a held request (pure, unit-tested). Masked details only.
import type { Verdict } from '../types';

const HEADLINE: Record<Verdict, string> = {
  red: "🔴 Hold the money: the halves don't match.",
  amber: '🟡 Check first: one quick call before anyone pays.',
  green: '🟢 Nothing suspicious found.',
};

export function holdComment(verdict: Verdict, reasons: string[], supplierName: string | null): string {
  const who = supplierName ?? 'the supplier';
  return [
    `Tessra: ${HEADLINE[verdict]}`,
    ...reasons.map((r) => `- ${r}`),
    '',
    `Your move: call ${who} on the number on file (not one from this request). Open the Tessra panel on this request to record the call.`,
  ].join('\n');
}
