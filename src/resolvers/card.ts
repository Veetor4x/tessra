import Resolver from '@forge/resolver';
import { getCheck, saveCheck } from '../storage/checks';
import { addVerifiedBank, freezeSupplier, getSupplier } from '../storage/suppliers';
import { getSettings } from '../storage/settings';
import { appendAudit, listAudit } from '../storage/audit';
import { addInternalComment, addLabel, getUserNames, getUserTimeZone, removeLabel } from '../atlassian/jira';
import { allowedActions, applyAction, callScript, parseAction, WorkflowError } from '../card/workflow';
import { outcomeComment } from '../rules/comment';
import { shortReason } from '../rules/short';
import { money } from '../rules/facts';
import { HOLD_LABEL, runCheck, tryStep } from '../triggers/runCheck';
import { createPage } from '../atlassian/confluence';
import { proofBody, proofTitle } from '../proof/proofPack';
import type { Check, Supplier } from '../types';

// MUST 3: Tessra card resolvers. The issue key and the user always come from the
// Forge context, never from the browser. Separation of duties is enforced here.

const resolver = new Resolver();

interface Ctx {
  accountId?: string;
  siteUrl?: string;
  extension?: { issue?: { key?: string } };
}

function who(context: Ctx): { issueKey: string; me: string } {
  const issueKey = context.extension?.issue?.key;
  const me = context.accountId;
  if (!issueKey || !me) throw new WorkflowError('Open this from a Jira issue while logged in.');
  return { issueKey, me };
}

async function safe<T>(fn: () => Promise<T>): Promise<T | { error: string }> {
  try {
    return await fn();
  } catch (e) {
    if (!(e instanceof WorkflowError)) console.error(e);
    return { error: e instanceof WorkflowError ? e.message : `Something went wrong: ${(e as Error).message}` };
  }
}

const paymentAmount = (s: Supplier | undefined) =>
  s?.nextPaymentAmount != null ? money(s.nextPaymentAmount, s.currency) : null;

/**
 * `checked` tells "not checked yet" apart from "checked, no bank details" (clean).
 * Never show "nothing suspicious" for a request that was not checked.
 */
type Scan = 'checked' | 'clean' | 'not_checked';

/** Everything the card shows. Bank details are last 4 only. */
async function view(issueKey: string, me: string, check: Check | null, scan: Scan = check ? 'checked' : 'not_checked') {
  const settings = await getSettings();
  const supplier = check?.supplierId ? await getSupplier(check.supplierId) : undefined;
  const current = supplier?.bankHistory[supplier.bankHistory.length - 1];
  const ids = [check?.requesterId, check?.callerId, check?.approverId, me].filter((x): x is string => !!x);
  const audit = check ? await listAudit(issueKey, 20) : [];
  const names = await getUserNames([...ids, ...audit.map((a) => a.actorId).filter((a) => a !== 'tessra')]);
  return {
    issueKey,
    me,
    scan,
    watched: Boolean(settings.projectKey && issueKey.startsWith(`${settings.projectKey}-`)),
    demoMode: settings.demoMode,
    check,
    supplier: supplier
      ? {
          name: supplier.name,
          phoneOnFile: supplier.phoneOnFile,
          country: supplier.country,
          status: supplier.status,
          currentBank: current ? { last4: current.ibanLast4, country: current.country } : null,
          nextPayment: paymentAmount(supplier),
          nextPaymentDate: supplier.nextPaymentDate,
        }
      : null,
    allowed: check ? allowedActions(check, me, settings.demoMode) : null,
    shortReasons: check ? check.reasons.map(shortReason) : [], // card only; full text stays for proof pack + Rovo
    proofSpace: settings.confluenceSpaceKey,
    script: check ? callScript(check.supplierName ?? 'the supplier', supplier?.phoneOnFile ?? '', check.facts.newAccountLast4) : [],
    names,
    audit,
  };
}

resolver.define('getCard', async ({ context }) =>
  safe(async () => {
    const { issueKey, me } = who(context as Ctx);
    const existing = await getCheck(issueKey);
    if (existing) return view(issueKey, me, existing);
    // Not checked yet (trigger late or missed): in the watched project, check it now.
    const settings = await getSettings();
    if (!settings.projectKey || !issueKey.startsWith(`${settings.projectKey}-`)) {
      return view(issueKey, me, null, 'not_checked');
    }
    try {
      const check = await runCheck(issueKey);
      return view(issueKey, me, check, check ? 'checked' : 'clean');
    } catch (e) {
      console.error(`Tessra: auto-check of ${issueKey} failed`, e);
      return view(issueKey, me, null, 'not_checked');
    }
  }),
);

/** Manual check (trigger not run yet, or a request outside the watched project). */
resolver.define('checkNow', async ({ context }) =>
  safe(async () => {
    const { issueKey, me } = who(context as Ctx);
    const check = await runCheck(issueKey);
    return view(issueKey, me, check, check ? 'checked' : 'clean');
  }),
);

resolver.define('act', async ({ payload, context }) =>
  safe(async () => {
    const { issueKey, me } = who(context as Ctx);
    const action = parseAction((payload as { action?: unknown }).action);
    const check = await getCheck(issueKey);
    if (!check) throw new WorkflowError('This request has not been checked yet.');
    const settings = await getSettings();
    if (action.type === 'approve' && check.supplierId && (await getSupplier(check.supplierId))?.status === 'frozen') {
      throw new WorkflowError(`${check.supplierName ?? 'This supplier'} is frozen after a scam attempt. Don't approve any change.`);
    }
    const next = applyAction(check, action, me, settings.demoMode, new Date().toISOString());
    await saveCheck(next);

    const detail = action.type === 'call' ? `call: ${action.outcome}` : 'approved';
    await appendAudit(issueKey, me, action.type === 'call' ? 'call.recorded' : 'change.approved', detail);

    if (next.state === 'scam' || next.state === 'matched') {
      const supplier = next.supplierId ? await getSupplier(next.supplierId) : undefined;
      if (next.state === 'scam' && next.supplierId) {
        await freezeSupplier(next.supplierId);
        await appendAudit(issueKey, me, 'supplier.frozen', next.supplierName ?? next.supplierId);
      }
      if (next.state === 'matched' && next.supplierId && next.facts.newAccountLast4) {
        await addVerifiedBank(next.supplierId, next.facts.newAccountLast4, next.facts.newBankCountry ?? supplier?.country ?? '??', next.updatedAt.slice(0, 10));
      }
      const names = await getUserNames([next.callerId, next.approverId].filter((x): x is string => !!x));
      const text = outcomeComment(
        next.state,
        next.supplierName,
        paymentAmount(supplier),
        names[next.callerId ?? ''] ?? 'someone',
        next.approverId ? names[next.approverId] ?? 'someone' : null,
        next.calledAt,
        next.approvedAt,
        await getUserTimeZone(me),
      );
      await tryStep('outcome comment', () => addInternalComment(issueKey, text));
      await tryStep('labels', async () => {
        await removeLabel(issueKey, HOLD_LABEL);
        await addLabel(issueKey, next.state === 'scam' ? 'tessra-scam' : 'tessra-matched');
      });
    }
    return view(issueKey, me, next);
  }),
);

/** MUST 4: one click → Confluence page with the full record (masked). Only for resolved requests. */
resolver.define('createProofPack', async ({ context }) =>
  safe(async () => {
    const { issueKey, me } = who(context as Ctx);
    const check = await getCheck(issueKey);
    if (!check || (check.state !== 'matched' && check.state !== 'scam')) {
      throw new WorkflowError('The proof pack is ready once the request is matched or stopped as a scam.');
    }
    const settings = await getSettings();
    if (!settings.confluenceSpaceId) throw new WorkflowError('Pick a Confluence space for proof packs in Tessra setup first.');

    const supplier = check.supplierId ? (await getSupplier(check.supplierId)) ?? null : null;
    const audit = await listAudit(issueKey, 200);
    const ids = [check.requesterId, check.callerId, check.approverId, me, ...audit.map((a) => a.actorId)];
    const names = await getUserNames(ids.filter((x): x is string => !!x && x !== 'tessra'));
    const now = new Date().toISOString();
    const timeZone = await getUserTimeZone(me);
    const siteUrl = (context as Ctx).siteUrl;
    const url = await createPage(
      settings.confluenceSpaceId,
      proofTitle(check, now, timeZone),
      proofBody({
        check,
        supplier,
        audit,
        names,
        createdBy: names[me] ?? 'someone',
        issueUrl: siteUrl ? `${siteUrl}/browse/${issueKey}` : null,
        demoMode: settings.demoMode,
        now,
        timeZone,
      }),
    );
    const next = { ...check, proofPackUrl: url, updatedAt: now };
    await saveCheck(next);
    await appendAudit(issueKey, me, 'proof.created', url);
    await tryStep('proof comment', () => addInternalComment(issueKey, `Proof pack saved in Confluence: ${url}`));
    return view(issueKey, me, next);
  }),
);

export const cardResolver = resolver.getDefinitions();
