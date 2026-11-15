import Resolver from '@forge/resolver';
import { getSettings, saveSettings } from '../storage/settings';
import { describeChanges, InputError, parseSettingsInput } from '../storage/settingsInput';
import { listSuppliers, saveSuppliers } from '../storage/suppliers';
import { parseSuppliersCsv } from '../storage/supplierCsv';
import { appendAudit, listAudit } from '../storage/audit';
import { listRequestTypes, listServiceDesks } from '../atlassian/servicedesk';
import { listSpaces } from '../atlassian/confluence';
import { demoSuppliers } from '../demo/seed';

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
      if (spaces.items.length === 1) {
        settings.confluenceSpaceKey = spaces.items[0].key;
        settings.confluenceSpaceId = spaces.items[0].id;
      }
    }
    await saveSettings(settings);
    await appendAudit('settings', actor(context), 'demo.loaded', `${suppliers.length} demo suppliers; demo mode on`);
    return { settings, imported: suppliers.length };
  }),
);

export const adminResolver = resolver.getDefinitions();
