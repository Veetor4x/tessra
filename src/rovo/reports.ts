// Read-only reports for Rovo (pure, unit-tested). Same data the card shows; bank details last 4 only.
// Every string goes through a final masking pass before it leaves Tessra.
import type { Check, Supplier } from '../types';
import { countryName, money } from '../rules/facts';
import { maskAccounts } from '../rules/parse';

export const ISSUE_KEY_RE = /^[A-Z][A-Z0-9_]{0,49}-\d{1,9}$/;

/** Mask every string in a JSON-like value. */
export function maskDeep<T>(value: T): T {
  if (typeof value === 'string') return maskAccounts(value) as T;
  if (Array.isArray(value)) return value.map(maskDeep) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, maskDeep(v)])) as T;
  }
  return value;
}

const VERDICT = {
  red: "Red: hold the money, the halves don't match",
  amber: 'Amber: check first with one quick call',
  green: 'Green: nothing suspicious found',
};
const STATE = {
  held: 'On hold: waiting for a callback to the number on file',
  awaiting_approval: 'Callback confirmed: waiting for a second approver',
  matched: 'Matched: verified by callback and approved. Safe to pay',
  scam: 'Scam stopped: the supplier never asked for this change. Supplier frozen',
};

export function nextStep(check: Check, supplier: Supplier | null): string {
  const who = check.supplierName ?? 'the supplier';
  const phone = supplier?.phoneOnFile ? ` on ${supplier.phoneOnFile}` : '';
  switch (check.state) {
    case 'held':
      return `Call ${who}${phone} (the number already on file, never one from the request) and ask if they really changed their bank details.`;
    case 'awaiting_approval':
      return 'A second person (not the requester or the caller) reviews and approves the change in the Tessra panel.';
    case 'matched':
      return 'Nothing left to do: the new bank details are verified.';
    case 'scam':
      return `Don't pay or change anything for ${who}. Report this request as fraud.`;
  }
}

const account = (last4: string | null, country: string | null) =>
  last4 ? `•••• ${last4}${country ? ` (${countryName(country)})` : ''}` : 'not found in the request';

/** Exactly 2 short sentences: what looks wrong, then the next safe step. */
export function twoSentenceWhy(check: Check, supplier: Supplier | null): string {
  const first = check.reasons[0]?.replace(/\.$/, '');
  const what =
    check.state === 'scam'
      ? `${check.supplierName ?? 'The supplier'} said they never asked for this bank change, so it was a scam attempt`
      : check.state === 'matched'
        ? `The new bank details were confirmed by a callback to the number on file and approved by a second person`
        : first
          ? `Tessra flagged ${check.issueKey} because: ${first.charAt(0).toLowerCase()}${first.slice(1)}`
          : `Tessra flagged ${check.issueKey} because the bank details changed`;
  return `${what}. ${nextStep(check, supplier)}`;
}

export function riskReport(check: Check, supplier: Supplier | null, names: Record<string, string>) {
  const current = supplier?.bankHistory.filter((b) => b.ibanLast4 !== check.facts.newAccountLast4).slice(-1)[0];
  const name = (id: string | null) => (id ? names[id] ?? 'someone' : null);
  return maskDeep({
    issueKey: check.issueKey,
    supplier: check.supplierName ?? 'Not matched to a known supplier',
    verdict: VERDICT[check.verdict],
    reasons: check.reasons,
    status: STATE[check.state],
    newAccount: account(check.facts.newAccountLast4, check.facts.newBankCountry),
    accountOnFile: current ? account(current.ibanLast4, current.country) : 'none on file',
    nextPayment:
      supplier?.nextPaymentAmount != null
        ? `${money(supplier.nextPaymentAmount, supplier.currency)}${supplier.nextPaymentDate ? ` on ${supplier.nextPaymentDate}` : ''}`
        : 'unknown',
    sentFrom: check.facts.senderEmail ?? 'unknown',
    replyTo: check.facts.replyToEmail ?? 'none',
    calledBy: name(check.callerId),
    approvedBy: name(check.approverId),
    proofPack: check.proofPackUrl ?? null,
    nextStep: nextStep(check, supplier),
    whyInTwoSentences: twoSentenceWhy(check, supplier),
  });
}

export function supplierHistory(supplier: Supplier, checks: Check[]) {
  return maskDeep({
    name: supplier.name,
    status: supplier.status === 'frozen' ? 'Frozen after a scam attempt: do not pay or change details' : 'Active',
    basedIn: countryName(supplier.country),
    emailDomain: supplier.domain,
    phoneOnFile: supplier.phoneOnFile || 'none',
    contactDetailsChanged: supplier.contactChangedAt ?? 'never (since import)',
    bankHistory: supplier.bankHistory.map((b) => ({ account: `•••• ${b.ibanLast4}`, country: countryName(b.country), since: b.since })),
    nextPayment:
      supplier.nextPaymentAmount != null ? `${money(supplier.nextPaymentAmount, supplier.currency)} on ${supplier.nextPaymentDate ?? '-'}` : 'unknown',
    bankChangeRequests: checks
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 10)
      .map((c) => ({ issueKey: c.issueKey, date: c.createdAt.slice(0, 10), verdict: VERDICT[c.verdict], status: STATE[c.state] })),
  });
}

export function explainFacts(check: Check, supplier: Supplier | null) {
  return maskDeep({
    issueKey: check.issueKey,
    verdict: VERDICT[check.verdict],
    status: STATE[check.state],
    reasons: check.reasons,
    answer: twoSentenceWhy(check, supplier),
    guidance: 'Reply with the answer above in at most 2 sentences. Never show more than the last 4 characters of an account.',
  });
}

/** Find a supplier by name: exact (case-insensitive), then "contains" either way. */
export function findSupplier(query: string, suppliers: Supplier[]): Supplier | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  return (
    suppliers.find((s) => s.name.toLowerCase() === q || s.id === q) ??
    suppliers.find((s) => s.name.toLowerCase().includes(q) || q.includes(s.name.toLowerCase())) ??
    null
  );
}
