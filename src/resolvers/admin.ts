import Resolver from '@forge/resolver';
import { getSettings, saveSettings } from '../storage/settings';
import { describeChanges, InputError, parseSettingsInput } from '../storage/settingsInput';
import { listSuppliers, saveSuppliers } from '../storage/suppliers';
import { parseSuppliersCsv } from '../storage/supplierCsv';
import { appendAudit, listAudit } from '../storage/audit';
import { createRequest, listRequestTypes, listServiceDesks } from '../atlassian/servicedesk';
import { listSpaces } from '../atlassian/confluence';
import { demoRequests, demoSuppliers } from '../demo/seed';
import { runCheck, tryStep } from '../triggers/runCheck';

// MUST 1: setup page resolvers. jira:adminPage is only shown to Jira admins.
// Every change is written to the audit log under scope "settings".

const resolver = new Resolver();
const MAX_CSV_BYTES = 1_000_000;

type Ctx = { accountId?: string };
const actor = (context: Ctx) => context.accountId ?? 'unknown';

/** Turns errors into a message the page can show, instead of a raw 500. */
async function safe<T>(fn: () => Promise<T>): Promise<T | { error: string }> {
  try {
    return await fn();
  } catch (e) {
    console.error(e);
    return { error: e instanceof InputError ? e.message : `Something went wrong: ${(e as Error).message}` };
  }
}

/** Optional lookups: the page still works if JSM or Confluence is missing on the site. */
async function orEmpty<T>(fn: () => Promise<T[]>, label: string): Promise<{ items: T[]; error: string | null }> {
  try {
    return { items: await fn(), error: null };
  } catch (e) {
    console.error(`Could not load ${label}`, e);
    return { items: [], error: `Could not load ${label}: ${(e as Error).message}` };
  }
}

function supplierSummary(s: Awaited<ReturnType<typeof listSuppliers>>[number]) {
  const bank = s.bankHistory[s.bankHistory.length - 1];
  return {
    id: s.id,
    name: s.name,
    domain: s.domain,
    country: s.country,
    bank: bank ? `•••• ${bank.ibanLast4} (${bank.country})` : '-',
    status: s.status,
  };
}

resolver.define('getSetup', async () =>
  safe(async () => {
    const [settings, desks, spaces, suppliers, audit] = await Promise.all([
      getSettings(),
      orEmpty(listServiceDesks, 'Jira Service Management projects'),
      orEmpty(listSpaces, 'Confluence spaces'),
      listSuppliers(),
      listAudit('settings', 10),
    ]);
    return {
      settings,
      serviceDesks: desks.items,
      serviceDesksError:
        desks.error ?? (desks.items.length ? null : 'No Jira Service Management projects found that you can see.'),
      spaces: spaces.items,
      spacesError: spaces.error ?? (spaces.items.length ? null : 'No Confluence spaces found that you can see.'),
      suppliers: suppliers.map(supplierSummary),
      audit,
    };
  }),
);

resolver.define('getRequestTypes', async ({ payload }) =>
  safe(async () => {
    const id = (payload as { serviceDeskId?: unknown }).serviceDeskId;
    if (typeof id !== 'string' || !/^\d{1,20}$/.test(id)) throw new InputError('Invalid project.');
    return { requestTypes: await listRequestTypes(id) };
  }),
);

resolver.define('saveSettings', async ({ payload, context }) =>
  safe(async () => {
    const next = parseSettingsInput((payload as { settings?: unknown }).settings);
    const before = await getSettings();
    await saveSettings(next);
    await appendAudit('settings', actor(context), 'settings.saved', describeChanges(before, next));
    return { settings: next };
  }),
);

resolver.define('importSuppliers', async ({ payload, context }) =>
  safe(async () => {
    const { data } = payload as { data?: unknown };
    if (typeof data !== 'string' || !data) throw new InputError('No file received.');
    if (data.length > MAX_CSV_BYTES * 1.4) throw new InputError('The file is too big (max 1 MB).');
    // The UI Kit file picker sends a data URL (base64). Plain text also works.
    const text = data.startsWith('data:')
      ? Buffer.from(data.slice(data.indexOf(',') + 1), 'base64').toString('utf8')
      : data;
    const today = new Date().toISOString().slice(0, 10);
    const { suppliers, errors } = parseSuppliersCsv(text, today);
    if (suppliers.length) {
      await saveSuppliers(suppliers);
      await appendAudit('settings', actor(context), 'suppliers.imported', `${suppliers.length} supplier(s) from CSV`);
    }
    return { imported: suppliers.length, errors: errors.slice(0, 20) };
  }),
);

/**
 * Creates the demo requests in the watched project. Uses the chosen request type, or else the
 * first request type that accepts a summary + description.
 */
async function createDemoRequests(projectKey: string | null, requestTypeId: string | null): Promise<string[]> {
  if (!projectKey) throw new Error('Pick a Jira Service Management project first, then load demo data again.');
  const desk = (await listServiceDesks()).find((d) => d.projectKey === projectKey);
  if (!desk) throw new Error(`Project ${projectKey} is not a Jira Service Management project you can see.`);
  const typeIds = requestTypeId ? [requestTypeId] : (await listRequestTypes(desk.id)).map((t) => t.id).slice(0, 5);
  const [first, ...rest] = demoRequests();

  let lastError: unknown = new Error('This project has no request types.');
  for (const typeId of typeIds) {
    try {
      const keys = [await createRequest(desk.id, typeId, first.summary, first.description)];
      for (const r of rest) keys.push(await createRequest(desk.id, typeId, r.summary, r.description));
      return keys;
    } catch (e) {
      lastError = e; // e.g. this request type has no description field: try the next one
    }
  }
  throw lastError;
}

resolver.define('loadDemoData', async ({ context }) =>
  safe(async () => {
    const suppliers = demoSuppliers(new Date());
    await saveSuppliers(suppliers);
    // Demo mode turns on with demo data, so one person can play every role.
    // On a fresh site with only one JSM project / Confluence space, pick them too.
    const settings = { ...(await getSettings()), demoMode: true };
    if (!settings.projectKey) {
      const desks = await orEmpty(listServiceDesks, 'projects');
      if (desks.items.length === 1) settings.projectKey = desks.items[0].projectKey;
    }
    if (!settings.confluenceSpaceKey) {
      const spaces = await orEmpty(listSpaces, 'spaces');
      // Prefer the only team space; personal spaces are a last resort.
      const team = spaces.items.filter((sp) => sp.type !== 'personal');
      const pick = team.length === 1 ? team[0] : team.length === 0 && spaces.items.length === 1 ? spaces.items[0] : null;
      if (pick) {
        settings.confluenceSpaceKey = pick.key;
        settings.confluenceSpaceId = pick.id;
      }
    }
    await saveSettings(settings);

    // Create the two demo requests so the trigger checks them (takes up to ~3 min).
    let requestKeys: string[] = [];
    let requestError: string | null = null;
    try {
      requestKeys = await createDemoRequests(settings.projectKey, settings.requestTypeId);
      // Check them now instead of waiting for the trigger (which may take minutes).
      // runCheck is idempotent, so the trigger arriving later changes nothing.
      for (const key of requestKeys) {
        await tryStep(`check ${key}`, async () => {
          await runCheck(key);
        });
      }
    } catch (e) {
      console.error('Demo requests failed', e);
      requestError = (e as Error).message;
    }
    const made = requestKeys.length ? `; requests ${requestKeys.join(', ')}` : '';
    await appendAudit('settings', actor(context), 'demo.loaded', `${suppliers.length} demo suppliers; demo mode on${made}`);
    return { settings, imported: suppliers.length, requestKeys, requestError };
  }),
);

export const adminResolver = resolver.getDefinitions();
