// The short comment Tessra posts on a held request (pure, unit-tested). Masked details only.
import type { Verdict } from '../types';
import { localTimeWithUtc } from './time';

const HEADLINE: Record<Verdict, string> = {
  red: "🔴 Hold the money: the halves don't match.",
  amber: '🟡 Check first: one quick call before anyone pays.',
  green: '🟢 Nothing suspicious found.',
};

export function holdComment(verdict: Verdict, reasons: string[], supplierName: string | null): string {
  const who = supplierName ?? 'the supplier';
  return [
    HEADLINE[verdict],
    ...reasons.map((r) => `- ${r}`),
    '',
    `Your move: call ${who} on the number on file (not one from this request). Open the Tessra panel on this request to record the call.`,
  ].join('\n');
}


/** Internal comment after the outcome. Names are display names. */
export function outcomeComment(
  state: 'scam' | 'matched',
  supplierName: string | null,
  amount: string | null,
  caller: string,
  approver: string | null,
  calledAt?: string | null,
  approvedAt?: string | null,
  timeZone?: string | null, // the acting user's zone; UTC is always shown too
): string {
  const time = (iso?: string | null) => (iso ? localTimeWithUtc(iso, timeZone) : '');
  const who = supplierName ?? 'The supplier';
  if (state === 'scam') {
    return [
      `Nice catch.${amount ? ` ${amount} stays home.` : ''}`,
      `${who} said they never asked for this change (called by ${caller} ${time(calledAt)}).`,
      `${who} is now frozen in Tessra. Don't pay or change any details. Report this request as fraud.`,
    ].join('\n');
  }
  return [
    `Matched. Pay with confidence.`,
    `Called by ${caller} ${time(calledAt)} · Approved by ${approver ?? 'unknown'} ${time(approvedAt)}`,
  ].join('\n');
}
