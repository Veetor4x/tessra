// Runs Tessra's check on one request: parse → match supplier → rules → store + label + internal comment.
// Used by the trigger and by the card's "Check this request now" button.
import { getCheck, saveCheck } from '../storage/checks';
import { listSuppliers } from '../storage/suppliers';
import { appendAudit } from '../storage/audit';
import { addInternalComment, addLabel, getIssue } from '../atlassian/jira';
import { checkRequest, isBankChange } from '../rules/engine';
import { matchSupplier, parseRequest } from '../rules/parse';
import { holdComment } from '../rules/comment';
import type { Check } from '../types';

export const HOLD_LABEL = 'tessra-hold';
export const APP_ACTOR = 'tessra'; // audit actor for automatic steps

/** Run a side step; log failures instead of losing the stored check. */
export async function tryStep(what: string, fn: () => Promise<void>): Promise<void> {
  try {
    await fn();
  } catch (e) {
    console.error(`Tessra: ${what} failed`, e);
  }
}

/** Returns the stored check, or null if the request has no bank details. Never re-checks. */
export async function runCheck(issueKey: string): Promise<Check | null> {
  const existing = await getCheck(issueKey);
  if (existing) return existing; // events can be delivered twice

  const issue = await getIssue(issueKey);
  const facts = parseRequest(`${issue.summary}\n${issue.description}`, issue.reporterEmail);
  if (!isBankChange(facts)) {
    console.log(`Tessra: ${issueKey} has no bank details, skipped`);
    return null;
  }

  const supplier = matchSupplier(facts, await listSuppliers());
  const now = new Date().toISOString();
  const { verdict, reasons } = checkRequest(facts, supplier, now.slice(0, 10));
  const check: Check = {
    issueKey,
    supplierId: supplier?.id ?? null,
    supplierName: supplier?.name ?? null,
    facts: {
      senderEmail: facts.senderEmail,
      replyToEmail: facts.replyToEmail,
      newAccountLast4: facts.newAccountLast4,
      newBankCountry: facts.newBankCountry,
      newPhone: facts.newPhone,
    },
    verdict,
    reasons,
    state: 'held',
    requesterId: issue.reporterId,
    callerId: null,
    approverId: null,
    calledAt: null,
    approvedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  await saveCheck(check);
  await appendAudit(issueKey, APP_ACTOR, 'check.created', `${verdict}: ${reasons.join(' | ')}`);
  console.log(`Tessra: ${issueKey} → ${verdict}`);

  await tryStep('label', () => addLabel(issueKey, HOLD_LABEL));
  await tryStep('comment', () => addInternalComment(issueKey, holdComment(verdict, reasons, check.supplierName)));
  return check;
}
