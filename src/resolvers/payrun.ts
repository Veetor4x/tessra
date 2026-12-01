import Resolver from '@forge/resolver';
import { getSettings } from '../storage/settings';
import { listSuppliers } from '../storage/suppliers';
import { listAllChecks } from '../storage/checksList';
import { appendAudit } from '../storage/audit';
import { userCanSee } from '../atlassian/jira';
import { checkPayments, demoPaymentCsv, parsePayments, summarize } from '../payrun/paymentRun';

// NICE 2: payment-run check. Read-only except one audit entry per run.
// Only people who can see the watched project (the finance team) may run it.

const resolver = new Resolver();
const MAX_BYTES = 1_000_000;

async function guard(): Promise<string | null> {
  const { projectKey } = await getSettings();
  if (!projectKey) return 'Tessra is not set up yet. An admin picks the project on the Tessra setup page.';
  const access = await userCanSee({ projectKey });
  if (access === 'needs_consent') return 'Click "Allow access" above, then try again.';
  return access === 'yes' ? null : `You need access to project ${projectKey} to run payment checks.`;
}

resolver.define('runPayments', async ({ payload, context }) => {
  try {
    const denied = await guard();
    if (denied) return { error: denied };
    const { data, demo } = (payload ?? {}) as { data?: unknown; demo?: unknown };
    let text: string;
    if (demo === true) text = demoPaymentCsv();
    else {
      if (typeof data !== 'string' || !data) return { error: 'No file received.' };
      if (data.length > MAX_BYTES * 1.4) return { error: 'The file is too big (max 1 MB).' };
      text = data.startsWith('data:') ? Buffer.from(data.slice(data.indexOf(',') + 1), 'base64').toString('utf8') : data;
    }
    const { rows, errors } = parsePayments(text);
    const [suppliers, checks] = await Promise.all([listSuppliers(), listAllChecks()]);
    const summary = summarize(checkPayments(rows, suppliers, checks), errors.slice(0, 20));
    await appendAudit('payments', (context as { accountId?: string }).accountId ?? 'unknown', 'payments.checked', summary.headline);
    return summary;
  } catch (e) {
    console.error('payment run failed', e);
    return { error: `Something went wrong: ${(e as Error).message}` };
  }
});

export const payrunResolver = resolver.getDefinitions();
