import React, { useState } from 'react';
import ForgeReconciler, {
  Button,
  Code,
  DynamicTable,
  FilePicker,
  Heading,
  Inline,
  Lozenge,
  SectionMessage,
  Spinner,
  Stack,
  Text,
} from '@forge/react';
import { call } from '../admin/call';
import type { RunSummary } from './paymentRun';
import { PAYMENT_HEADER } from './paymentRun';

// NICE 2: payment-run check page (UI Kit). Style: docs/STYLE.md — short copy, one action, big tight numbers.

type Result<T> = T | { error: string };
const isError = <T,>(r: Result<T>): r is { error: string } => typeof r === 'object' && r !== null && 'error' in r;

const money = (amount: number, currency: string) => {
  try {
    return new Intl.NumberFormat('en', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
};

const App = () => {
  const [summary, setSummary] = useState<RunSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (payload: Record<string, unknown>) => {
    setBusy(true);
    setError(null);
    const res = await call<Result<RunSummary>>('runPayments', payload);
    setBusy(false);
    if (isError(res)) return setError(res.error);
    setSummary(res);
  };

  return (
    <Stack space="space.300">
      <Text>check the payment file before anyone pays.</Text>

      <Stack space="space.100">
        <FilePicker
          label="Payment file (CSV)"
          description={`Header: ${PAYMENT_HEADER}`}
          onChange={(files: { data: string }[]) => files[0] && run({ data: files[0].data })}
        />
        <Inline space="space.100" alignBlock="center">
          <Button appearance="default" isDisabled={busy} onClick={() => run({ demo: true })}>
            Try demo payments
          </Button>
          {busy && <Spinner size="small" label="checking" />}
        </Inline>
      </Stack>

      {error && (
        <SectionMessage appearance="error">
          <Text>{error}</Text>
        </SectionMessage>
      )}

      {summary && (
        <Stack space="space.200">
          <Heading as="h1">{summary.headline}</Heading>
          <Text>
            {summary.total} checked · {summary.total - summary.blocked} clear
          </Text>
          <DynamicTable
            head={{
              cells: [
                { key: 'status', content: 'status' },
                { key: 'supplier', content: 'supplier' },
                { key: 'account', content: 'account' },
                { key: 'amount', content: 'amount' },
                { key: 'why', content: 'why' },
              ],
            }}
            rows={[...summary.results]
              .sort((a, b) => (a.status === b.status ? a.row - b.row : a.status === 'blocked' ? -1 : 1))
              .map((r) => ({
                key: String(r.row),
                cells: [
                  {
                    key: 'status',
                    content: <Lozenge appearance={r.status === 'blocked' ? 'removed' : 'success'}>{r.status}</Lozenge>,
                  },
                  { key: 'supplier', content: r.supplierName },
                  { key: 'account', content: <Code>{`•••• ${r.last4}${r.country ? ` ${r.country}` : ''}`}</Code> },
                  { key: 'amount', content: money(r.amount, r.currency) },
                  { key: 'why', content: r.reason },
                ],
              }))}
            rowsPerPage={20}
          />
          {summary.errors.length > 0 && (
            <SectionMessage appearance="warning" title="rows skipped">
              <Text>{summary.errors.join(' ')}</Text>
            </SectionMessage>
          )}
        </Stack>
      )}
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
