// MUST 2 (Catch + Check): a new request in the watched project → rules → verdict,
// stored check, label `tessra-hold` and an internal comment.
import { getSettings } from '../storage/settings';
import { getCheck, saveCheck } from '../storage/checks';
import { listSuppliers } from '../storage/suppliers';
import { appendAudit } from '../storage/audit';
import { addInternalComment, addLabel, getIssue } from '../atlassian/jira';
import { getRequestTypeId } from '../atlassian/servicedesk';
import { checkRequest, isBankChange } from '../rules/engine';
import { matchSupplier, parseRequest } from '../rules/parse';
import { holdComment } from '../rules/comment';
import type { Check, Settings } from '../types';

export const HOLD_LABEL = 'tessra-hold';
export const APP_ACTOR = 'tessra'; // audit actor for automatic steps

interface IssueCreatedEvent {
  issue?: { key?: string; fields?: { project?: { key?: string } } };
}

/** Pure: is this request in the project (and request type) Tessra watches? */
export function isWatched(settings: Settings, projectKey: string | undefined, requestTypeId: string | null): boolean {
  if (!settings.projectKey || projectKey !== settings.projectKey) return false;
  return !settings.requestTypeId || requestTypeId === settings.requestTypeId;
}

/** Run a side step; log failures instead of losing the stored check. */
async function tryStep(what: string, fn: () => Promise<void>): Promise<void> {
  try {
    await fn();
  } catch (e) {
    console.error(`Tessra: ${what} failed`, e);
  }
}

export async function onRequestCreated(event: IssueCreatedEvent): Promise<void> {
  const issueKey = event.issue?.key;
  if (!issueKey) return;

  const settings = await getSettings();
  const eventProject = event.issue?.fields?.project?.key ?? issueKey.split('-')[0];
  if (!isWatched({ ...settings, requestTypeId: null }, eventProject, null)) return; // cheap check first
  const requestTypeId = settings.requestTypeId ? await getRequestTypeId(issueKey) : null;
  if (!isWatched(settings, eventProject, requestTypeId)) return;
  if (await getCheck(issueKey)) return; // events can be delivered twice

  const issue = await getIssue(issueKey);
  const facts = parseRequest(`${issue.summary}\n${issue.description}`, issue.reporterEmail);
  if (!isBankChange(facts)) {
    console.log(`Tessra: ${issueKey} has no bank details, skipped`);
    return;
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
    createdAt: now,
    updatedAt: now,
  };
  await saveCheck(check);
  await appendAudit(issueKey, APP_ACTOR, 'check.created', `${verdict}: ${reasons.join(' | ')}`);
  console.log(`Tessra: ${issueKey} → ${verdict}`);

  await tryStep('label', () => addLabel(issueKey, HOLD_LABEL));
  await tryStep('comment', () => addInternalComment(issueKey, holdComment(verdict, reasons, check.supplierName)));
}
