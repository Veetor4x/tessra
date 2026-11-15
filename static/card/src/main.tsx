import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { invoke, view } from '@forge/bridge';
import './styles.css';

// MUST 3: the Tessra card (functional first; motion comes in polish).

type Verdict = 'red' | 'amber' | 'green';
type State = 'held' | 'awaiting_approval' | 'matched' | 'scam';

interface CardView {
  issueKey: string;
  me: string;
  demoMode: boolean;
  check: null | {
    supplierName: string | null;
    verdict: Verdict;
    reasons: string[];
    state: State;
    requesterId: string | null;
    callerId: string | null;
    approverId: string | null;
    calledAt?: string | null;
    approvedAt?: string | null;
    facts: { newAccountLast4: string | null; newBankCountry: string | null; senderEmail: string | null };
  };
  supplier: null | {
    name: string;
    phoneOnFile: string;
    country: string;
    status: 'active' | 'frozen';
    currentBank: { last4: string; country: string } | null;
    nextPayment: string | null;
    nextPaymentDate: string | null;
  };
  allowed: null | { call: boolean; approve: boolean; why: string | null };
  script: string[];
  names: Record<string, string>;
  audit: { actorId: string; action: string; detail: string; at: string }[];
}
type Result<T> = T | { error: string };
const isError = <T,>(r: Result<T>): r is { error: string } => typeof r === 'object' && r !== null && 'error' in r;

const HEADLINE: Record<Verdict, string> = {
  red: "Hold the money: the halves don't match.",
  amber: 'Check first: one quick call before anyone pays.',
  green: 'Nothing suspicious found.',
};

let regions: Intl.DisplayNames | null = null;
function country(code: string | null | undefined): string {
  if (!code) return '';
  try {
    regions ??= new Intl.DisplayNames(['en'], { type: 'region' });
    return `${regions.of(code)} (${code})`;
  } catch {
    return code;
  }
}
const time = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString(undefined, { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' }) : '';

function App() {
  const [data, setData] = useState<CardView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmScam, setConfirmScam] = useState(false);

  const run = async (key: string, payload?: Record<string, unknown>) => {
    setBusy(true);
    setError(null);
    const res = (await invoke(key, payload as never)) as Result<CardView>;
    setBusy(false);
    setConfirmScam(false);
    if (isError(res)) setError(res.error);
    else setData(res);
  };

  useEffect(() => {
    view.theme.enable().catch(() => undefined); // follow Jira light/dark
    run('getCard');
  }, []);

  if (!data) {
    return <main className="card">{error ? <p className="error">{error}</p> : <p className="muted">Reading the request…</p>}</main>;
  }

  const { check, supplier, allowed, names } = data;
  const name = (id: string | null | undefined) => (id ? names[id] ?? 'someone' : 'someone');
  const supplierName = check?.supplierName ?? 'the supplier';

  return (
    <main className={`card ${check ? `v-${check.verdict} s-${check.state}` : ''}`}>
      <header className="head">
        <Logo state={check?.state} />
        <strong>Tessra</strong>
        {check && <span className={`pill pill-${pillTone(check.state, check.verdict)}`}>{stateLabel(check.state)}</span>}
      </header>

      {data.demoMode && (
        <p className="banner">Demo mode: one person may play requester, caller and approver.</p>
      )}
      {error && <p className="error" role="alert">{error}</p>}

      {!check && (
        <section>
          <p>Nothing suspicious today. All halves accounted for.</p>
          <p className="muted">New bank-detail requests are checked automatically within a few minutes.</p>
          <button className="btn" disabled={busy} onClick={() => run('checkNow')}>
            Check this request now
          </button>
        </section>
      )}

      {check && (
        <>
          {check.state === 'scam' && (
            <section className="outcome outcome-scam">
              <h2>Nice catch.{supplier?.nextPayment ? ` ${supplier.nextPayment} stays home.` : ''}</h2>
              <p>
                {supplierName} never asked for this. They are now <strong>frozen</strong>: don't pay or change any details.
                Report this request as fraud.
              </p>
            </section>
          )}
          {check.state === 'matched' && (
            <section className="outcome outcome-matched">
              <h2>Matched. Pay with confidence.</h2>
              <p>
                Called by {name(check.callerId)} {time(check.calledAt)} · Approved by {name(check.approverId)} {time(check.approvedAt)}
              </p>
            </section>
          )}

          <section className={`verdict verdict-${check.verdict}`}>
            <h2>{HEADLINE[check.verdict]}</h2>
            {check.reasons.length > 0 && (
              <ul>
                {check.reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            )}
          </section>

          <section className="bank">
            <div>
              <span className="label">New account</span>
              <span className="mono">•••• {check.facts.newAccountLast4 ?? '????'}</span>
              <span>{country(check.facts.newBankCountry)}</span>
            </div>
            {supplier?.currentBank && check.state !== 'matched' && (
              <div>
                <span className="label">On file</span>
                <span className="mono">•••• {supplier.currentBank.last4}</span>
                <span>{country(supplier.currentBank.country)}</span>
              </div>
            )}
            {supplier?.nextPayment && (
              <div>
                <span className="label">Next payment</span>
                <span>
                  {supplier.nextPayment}
                  {supplier.nextPaymentDate ? ` on ${supplier.nextPaymentDate}` : ''}
                </span>
              </div>
            )}
          </section>

          {check.state === 'held' && (
            <section className="step">
              <h3>Your move: call {supplierName}</h3>
              {supplier && (
                <p className="phone">
                  <span className="label">Number on file</span> <span className="mono">{supplier.phoneOnFile || 'none on file'}</span>
                </p>
              )}
              <ol className="script">
                {data.script.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ol>
              <h3>How did the call go?</h3>
              {allowed?.call ? (
                <div className="actions">
                  <button className="btn btn-good" disabled={busy} onClick={() => run('act', { action: { type: 'call', outcome: 'confirmed' } })}>
                    👍 They confirmed it
                  </button>
                  {!confirmScam ? (
                    <button className="btn btn-bad" disabled={busy} onClick={() => setConfirmScam(true)}>
                      👎 They never asked for this
                    </button>
                  ) : (
                    <span className="confirm">
                      Freeze {supplierName} and mark this as a scam?{' '}
                      <button className="btn btn-bad" disabled={busy} onClick={() => run('act', { action: { type: 'call', outcome: 'denied' } })}>
                        Yes, freeze
                      </button>{' '}
                      <button className="btn" onClick={() => setConfirmScam(false)}>
                        Cancel
                      </button>
                    </span>
                  )}
                </div>
              ) : (
                <p className="muted">{allowed?.why}</p>
              )}
            </section>
          )}

          {check.state === 'awaiting_approval' && (
            <section className="step">
              <h3>Almost there: one more pair of eyes.</h3>
              <p>
                {name(check.callerId)} called {supplierName} {time(check.calledAt)} and they confirmed the change.
              </p>
              {allowed?.approve ? (
                <button className="btn btn-good" disabled={busy} onClick={() => run('act', { action: { type: 'approve' } })}>
                  Approve the new bank details
                </button>
              ) : (
                <p className="muted">{allowed?.why}</p>
              )}
            </section>
          )}

          <details className="log">
            <summary>Activity ({data.audit.length})</summary>
            <ul>
              {data.audit.map((a) => (
                <li key={a.at + a.action}>
                  <span className="muted">{time(a.at)}</span> {a.actorId === 'tessra' ? 'Tessra' : name(a.actorId)}: {a.action}{' '}
                  <span className="muted">{a.detail}</span>
                </li>
              ))}
            </ul>
          </details>
        </>
      )}
    </main>
  );
}

function stateLabel(s: State) {
  return { held: 'On hold', awaiting_approval: 'Needs approval', matched: 'Matched', scam: 'Scam stopped' }[s];
}
function pillTone(s: State, v: Verdict) {
  if (s === 'matched') return 'green';
  if (s === 'scam') return 'red';
  return v === 'red' ? 'red' : 'amber';
}

/** The token in two halves: together when matched, apart otherwise. */
function Logo({ state }: { state?: State }) {
  const apart = state !== 'matched';
  return (
    <svg className={`logo ${apart ? 'apart' : ''}`} viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path className="half-left" d="M11 3H6a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h5l-2-4 2-3-2-4 2-3-1-4z" />
      <path className="half-right" d="M13 3h5a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-5l2-4-2-3 2-4-2-3 1-4z" />
    </svg>
  );
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
