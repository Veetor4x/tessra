// MUST 5: Rovo actions. Read-only, masked, and the same data the card shows.
// Inputs come from the model, so they are validated and never used for authorization:
// access is checked by reading the issue/project AS the invoking user (Jira's own permissions).
import { getCheck } from '../storage/checks';
import { getSupplier, listSuppliers } from '../storage/suppliers';
import { getSettings } from '../storage/settings';
import { listChecksForSupplier } from '../storage/checksList';
import { getUserNames, userCanSee, type Access } from '../atlassian/jira';
import { explainFacts, findSupplier, ISSUE_KEY_RE, riskReport, supplierHistory } from './reports';

interface ActionPayload {
  issueKey?: unknown;
  supplierName?: unknown;
  context?: { jira?: { issueKey?: unknown } };
}
interface ActionContext {
  principal?: { accountId?: string };
}

const refuse = (message: string) => ({ ok: false, message });

const CONSENT =
  'Tessra needs your permission first: open the Tessra panel on any request, click "Allow access", then ask again.';

function denied(access: Access, what: string) {
  return refuse(access === 'needs_consent' ? CONSENT : what);
}

/** Issue key from the input, else the issue the user is looking at. */
function issueKeyFrom(payload: ActionPayload): string | null {
  const raw = payload.issueKey ?? payload.context?.jira?.issueKey;
  const key = typeof raw === 'string' ? raw.trim().toUpperCase() : '';
  return ISSUE_KEY_RE.test(key) ? key : null;
}

async function loadCheck(payload: ActionPayload, context: ActionContext) {
  const issueKey = issueKeyFrom(payload);
  if (!issueKey) return { error: refuse('Tell me which request, for example FHD-2.') };
  if (!context?.principal?.accountId) return { error: refuse('Tessra could not tell who is asking.') };
  const access = await userCanSee({ issueKey });
  if (access !== 'yes') return { error: denied(access, `I can't find ${issueKey}, or you don't have access to it.`) };
  const check = await getCheck(issueKey);
  if (!check) {
    return {
      error: refuse(`Tessra has not checked ${issueKey}. It may have no bank details, or the check has not run yet. Open the Tessra panel on the request to check it.`),
    };
  }
  const supplier = check.supplierId ? (await getSupplier(check.supplierId)) ?? null : null;
  return { check, supplier };
}

export async function getRiskReport(payload: ActionPayload, context: ActionContext) {
  try {
    const r = await loadCheck(payload, context);
    if ('error' in r) return r.error;
    const ids = [r.check.callerId, r.check.approverId].filter((x): x is string => !!x);
    return { ok: true, ...riskReport(r.check, r.supplier, await getUserNames(ids)) };
  } catch (e) {
    console.error('get-risk-report failed', e);
    return refuse('Tessra could not load this report right now. Try again in a moment.');
  }
}

export async function explainFlag(payload: ActionPayload, context: ActionContext) {
  try {
    const r = await loadCheck(payload, context);
    if ('error' in r) return r.error;
    return { ok: true, ...explainFacts(r.check, r.supplier) };
  } catch (e) {
    console.error('explain-flag failed', e);
    return refuse('Tessra could not load this explanation right now. Try again in a moment.');
  }
}

export async function getSupplierHistory(payload: ActionPayload, context: ActionContext) {
  try {
    const name = typeof payload.supplierName === 'string' ? payload.supplierName.slice(0, 120) : '';
    if (!name.trim()) return refuse('Tell me the supplier name, for example Northwind Supplies.');
    // Supplier data belongs to the finance team: only people who can see the watched project.
    const { projectKey } = await getSettings();
    if (!projectKey) return refuse('Tessra is not set up yet: pick a project on the Tessra setup page.');
    if (!context?.principal?.accountId) return refuse('Tessra could not tell who is asking.');
    const access = await userCanSee({ projectKey });
    if (access !== 'yes') return denied(access, "You don't have access to Tessra's supplier records.");
    const supplier = findSupplier(name, await listSuppliers());
    if (!supplier) return refuse(`Tessra has no supplier called "${name}".`);
    return { ok: true, ...supplierHistory(supplier, await listChecksForSupplier(supplier.id)) };
  } catch (e) {
    console.error('get-supplier-history failed', e);
    return refuse('Tessra could not load this supplier right now. Try again in a moment.');
  }
}
