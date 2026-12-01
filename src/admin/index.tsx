import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Box,
  Button,
  DynamicTable,
  FilePicker,
  Heading,
  Inline,
  Label,
  LoadingButton,
  Lozenge,
  RadioGroup,
  SectionMessage,
  Select,
  Stack,
  Text,
  Toggle,
  User,
  xcss,
} from '@forge/react';
import { call } from './call';
import type { AuditEntry, Settings } from '../types';
import { CSV_HEADER } from '../storage/supplierCsv';

// MUST 1: Tessra setup page (UI Kit).

interface ServiceDesk { id: string; projectKey: string; projectName: string }
interface RequestType { id: string; name: string }
interface Space { id: string; key: string; name: string; type: string }
interface SupplierRow { id: string; name: string; domain: string; country: string; bank: string; status: 'active' | 'frozen' }
interface Setup {
  settings: Settings;
  serviceDesks: ServiceDesk[];
  serviceDesksError: string | null;
  spaces: Space[];
  spacesError: string | null;
  suppliers: SupplierRow[];
  audit: AuditEntry[];
}
type Option = { label: string; value: string };
type Notice = { appearance: 'success' | 'error' | 'warning' | 'information'; text: string } | null;
type Result<T> = T | { error: string };

const isError = <T,>(r: Result<T>): r is { error: string } =>
  typeof r === 'object' && r !== null && 'error' in r;

const ANY_TYPE: Option = { label: 'Any request type', value: '' };
const section = xcss({ paddingBlock: 'space.200' });

const App = () => {
  const [setup, setSetup] = useState<Setup | null>(null);
  const [draft, setDraft] = useState<Settings | null>(null);
  const [requestTypes, setRequestTypes] = useState<RequestType[]>([]);
  const [notice, setNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState<'save' | 'demo' | 'csv' | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = async () => {
    const res = await call<Result<Setup>>('getSetup');
    if (isError(res)) return setLoadError(res.error);
    setSetup(res);
    setDraft(res.settings);
  };

  useEffect(() => {
    load();
  }, []);

  // Request types depend on the chosen project.
  const desk = setup?.serviceDesks.find((d) => d.projectKey === draft?.projectKey);
  useEffect(() => {
    setRequestTypes([]);
    if (!desk) return;
    call<Result<{ requestTypes: RequestType[] }>>('getRequestTypes', { serviceDeskId: desk.id }).then((res) => {
      if (isError(res)) setNotice({ appearance: 'error', text: `Could not load request types: ${res.error}` });
      else setRequestTypes(res.requestTypes);
    });
  }, [desk?.id]);

  if (loadError) {
    return <SectionMessage appearance="error" title="Tessra setup could not load"><Text>{loadError}</Text></SectionMessage>;
  }
  if (!setup || !draft) return <Text>Loading…</Text>;

  const update = (patch: Partial<Settings>) => {
    setNotice(null);
    setDraft({ ...draft, ...patch });
  };

  const save = async () => {
    setBusy('save');
    const res = await call<Result<{ settings: Settings }>>('saveSettings', { settings: draft });
    setBusy(null);
    if (isError(res)) return setNotice({ appearance: 'error', text: res.error });
    setNotice({ appearance: 'success', text: 'Saved. Tessra is watching.' });
    await load();
  };

  const loadDemo = async () => {
    setBusy('demo');
    const res = await call<Result<{ imported: number; requestKeys: string[]; requestError: string | null }>>('loadDemoData');
    setBusy(null);
    if (isError(res)) return setNotice({ appearance: 'error', text: res.error });
    const base = `Demo data loaded: ${res.imported} suppliers. Demo mode is on.`;
    if (res.requestError) {
      setNotice({ appearance: 'warning', text: `${base} But the demo requests could not be created: ${res.requestError}` });
    } else {
      setNotice({
        appearance: 'success',
        text: `${base} Created demo requests ${res.requestKeys.join(' and ')}. Both are already checked: open them to see the Tessra card.`,
      });
    }
    await load();
  };

  const importCsv = async (files: { data: string; name: string }[]) => {
    const file = files[0];
    if (!file) return;
    setBusy('csv');
    const res = await call<Result<{ imported: number; errors: string[] }>>('importSuppliers', { data: file.data });
    setBusy(null);
    if (isError(res)) return setNotice({ appearance: 'error', text: res.error });
    const problems = res.errors.length ? ` ${res.errors.length} problem(s): ${res.errors.join(' ')}` : '';
    setNotice({
      appearance: res.errors.length ? 'warning' : 'success',
      text: `Imported ${res.imported} supplier(s) from ${file.name}.${problems}`,
    });
    await load();
  };

  const projectOptions: Option[] = setup.serviceDesks.map((d) => ({
    label: `${d.projectName} (${d.projectKey})`,
    value: d.projectKey,
  }));
  const typeOptions: Option[] = [ANY_TYPE, ...requestTypes.map((t) => ({ label: t.name, value: t.id }))];
  const spaceOptions: Option[] = setup.spaces.map((s) => ({
    label: s.type === 'personal' ? `${s.name} (personal space)` : `${s.name} (${s.key})`,
    value: s.key,
  }));

  const ready = Boolean(setup.settings.projectKey && setup.settings.confluenceSpaceKey && setup.suppliers.length);

  return (
    <Stack space="space.200">
      <Text>two halves. one truth. then you pay.</Text>

      {setup.settings.demoMode && (
        <SectionMessage appearance="warning" title="demo mode is on">
          <Text>One person may play requester, caller and approver. Turn it off before real use.</Text>
        </SectionMessage>
      )}

      {notice && (
        <SectionMessage appearance={notice.appearance}>
          <Text>{notice.text}</Text>
        </SectionMessage>
      )}

      {/* Quick start */}
      <Box xcss={section}>
        <Stack space="space.100">
          <Heading as="h2">try it</Heading>
          <Text>
            {ready
              ? 'All set. New bank-detail requests in your project are checked.'
              : 'Two demo suppliers, two demo requests, demo mode on.'}
          </Text>
          <Inline>
            {setup.suppliers.length > 0 ? (
              <LoadingButton appearance="default" isLoading={busy === 'demo'} onClick={loadDemo}>
                Reload demo data
              </LoadingButton>
            ) : (
              <LoadingButton appearance="primary" isLoading={busy === 'demo'} onClick={loadDemo}>
                Load demo data
              </LoadingButton>
            )}
          </Inline>
        </Stack>
      </Box>

      {/* Where to watch */}
      <Box xcss={section}>
        <Stack space="space.150">
          <Heading as="h2">1. where to watch</Heading>
          {setup.serviceDesksError && <SectionMessage appearance="error" title="Projects unavailable"><Text>{setup.serviceDesksError}</Text></SectionMessage>}
          <Stack space="space.050">
            <Label labelFor="project">Jira Service Management project</Label>
            <Select
              id="project"
              placeholder={setup.serviceDesksError ? 'Could not load projects (see above)' : 'Pick the project where bank-change requests arrive'}
              options={projectOptions}
              value={projectOptions.find((o) => o.value === draft.projectKey) ?? null}
              onChange={(o: Option | null) => update({ projectKey: o?.value ?? null, requestTypeId: null })}
              isClearable
            />
          </Stack>
          <Stack space="space.050">
            <Label labelFor="requestType">Request type</Label>
            <Select
              id="requestType"
              isDisabled={!draft.projectKey}
              options={typeOptions}
              value={typeOptions.find((o) => o.value === (draft.requestTypeId ?? '')) ?? ANY_TYPE}
              onChange={(o: Option | null) => update({ requestTypeId: o?.value || null })}
            />
          </Stack>
        </Stack>
      </Box>

      {/* Proof packs */}
      <Box xcss={section}>
        <Stack space="space.150">
          <Heading as="h2">2. proof packs</Heading>
          {setup.spacesError && <SectionMessage appearance="error" title="Confluence spaces unavailable"><Text>{setup.spacesError}</Text></SectionMessage>}
          <Stack space="space.050">
            <Label labelFor="space">Confluence space</Label>
            <Select
              id="space"
              placeholder={setup.spacesError ? 'Could not load spaces (see above)' : 'Pick a space for proof pack pages'}
              options={spaceOptions}
              value={spaceOptions.find((o) => o.value === draft.confluenceSpaceKey) ?? null}
              onChange={(o: Option | null) => {
                const space = setup.spaces.find((s) => s.key === o?.value);
                update({ confluenceSpaceKey: space?.key ?? null, confluenceSpaceId: space?.id ?? null });
              }}
              isClearable
            />
          </Stack>
        </Stack>
      </Box>

      {/* Mode */}
      <Box xcss={section}>
        <Stack space="space.150">
          <Heading as="h2">3. strictness</Heading>
          <RadioGroup
            name="mode"
            value={draft.mode}
            options={[
              { name: 'mode', value: 'check', label: 'Check with me: flag the change and guide the callback' },
              { name: 'mode', value: 'lockdown', label: 'Lock it down: freeze the supplier until matched (coming soon)' },
            ]}
            onChange={(e) => update({ mode: e.target.value as Settings['mode'] })}
          />
          <Inline space="space.100" alignBlock="center">
            <Toggle
              id="demoMode"
              label="Demo mode"
              isChecked={draft.demoMode}
              onChange={(e) => update({ demoMode: Boolean(e.target.checked) })}
            />
            <Label labelFor="demoMode">Demo mode</Label>
          </Inline>
          <Text>One person may play every role. Cards show a demo tag.</Text>
          <Inline>
            <LoadingButton appearance="primary" isLoading={busy === 'save'} onClick={save}>
              Save settings
            </LoadingButton>
          </Inline>
        </Stack>
      </Box>

      {/* Suppliers */}
      <Box xcss={section}>
        <Stack space="space.150">
          <Heading as="h2">4. suppliers</Heading>
          <Text>Upload a CSV with this header row (only the last 4 of each account are kept):</Text>
          <Text>{CSV_HEADER}</Text>
          <FilePicker label="Suppliers CSV" description="Max 500 rows, 1 MB" onChange={importCsv} />
          {busy === 'csv' && <Text>Importing…</Text>}
          <DynamicTable
            caption={`${setup.suppliers.length} supplier(s)`}
            head={{
              cells: [
                { key: 'name', content: 'Name' },
                { key: 'domain', content: 'Email domain' },
                { key: 'country', content: 'Country' },
                { key: 'bank', content: 'Bank' },
                { key: 'status', content: 'Status' },
              ],
            }}
            rows={setup.suppliers.map((s) => ({
              key: s.id,
              cells: [
                { key: 'name', content: s.name },
                { key: 'domain', content: s.domain },
                { key: 'country', content: s.country },
                { key: 'bank', content: s.bank },
                {
                  key: 'status',
                  content: <Lozenge appearance={s.status === 'frozen' ? 'removed' : 'success'}>{s.status}</Lozenge>,
                },
              ],
            }))}
            rowsPerPage={10}
            emptyView={<Text>No suppliers yet. Upload a CSV or load demo data.</Text>}
          />
        </Stack>
      </Box>

      {/* Audit */}
      <Box xcss={section}>
        <Stack space="space.100">
          <Heading as="h2">recent changes</Heading>
          {setup.audit.length === 0 ? (
            <Text>No changes yet.</Text>
          ) : (
            setup.audit.map((a) => (
              <Inline key={a.at} space="space.100" alignBlock="center">
                <User accountId={a.actorId} />
                <Text>
                  {new Date(a.at).toLocaleString()} · {a.action} · {a.detail}
                </Text>
              </Inline>
            ))
          )}
          <Inline>
            <Button appearance="subtle" onClick={load}>Refresh</Button>
          </Inline>
        </Stack>
      </Box>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
