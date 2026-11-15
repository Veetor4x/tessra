import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { invoke, rovo, router, view } from '@forge/bridge';
import './styles.css';

// MUST 3: the Tessra card (functional first; motion comes in polish).

type Verdict = 'red' | 'amber' | 'green';
type State = 'held' | 'awaiting_approval' | 'matched' | 'scam';

interface CardView {
  issueKey: string;
  me: string;
  scan: 'checked' | 'clean' | 'not_checked';
  watched: boolean;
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
    proofPackUrl?: string | null;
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
  proofSpace: string | null;
  script: string[];
  names: Record<string, string>;
  audit: { actorId: string; action: string; detail: string; at: string }[];
}
type Result<T> = T | { error: string };
const isError = <T,>(r: Result<T>): r is { error: string } => typeof r === 'object' && r !== null && 'error' in r;
type Tone = 'red' | 'amber' | 'green' | 'neutral';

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

/** Runs a bridge call with a timeout: some host calls never resolve instead of failing. */
function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error(`no response after ${ms / 1000}s`)), ms)),
  ]);
}

function App() {
  const [data, setData] = useState<CardView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmScam, setConfirmScam] = useState(false);
  const [rovoHint, setRovoHint] = useState<string | null>(null);
  // Status for "open" buttons: what is happening, or why it failed (always visible).
  const [linkNote, setLinkNote] = useState<{ tone: 'info' | 'error'; text: string } | null>(null);

  /** Open a URL from the sandboxed iframe via the Forge router. Never fails silently. */
  const openUrl = async (url: string, what: string) => {
    setLinkNote({ tone: 'info', text: `Opening ${what}…` });
    try {
      await withTimeout(router.open(url), 5000);
      setLinkNote(null);
    } catch (e) {
      console.error(`Tessra: router.open failed for ${what}`, e);
      setLinkNote({
        tone: 'error',
        text: `Could not open ${what} (${(e as Error).message}). Copy the link above into a new tab.`,
      });
    }
  };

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
    // Diagnostic only: isEnabled() proved unreliable in the JSM issue view, so the button
    // no longer depends on it. Check the browser console for what the host answers.
    rovo
      .isEnabled()
      .then((v) => console.info('Tessra: rovo.isEnabled() →', v))
      .catch((e) => console.info('Tessra: rovo.isEnabled() failed', e));
    run('getCard');
  }, []);

  if (!data) {
    return (
      <main className="card">
        {error ? <p className="error">{error}</p> : <p className="muted">Reading the request… Checking the bank details…</p>}
      </main>
    );
  }

  const { check, supplier, allowed, names } = data;
  const name = (id: string | null | undefined) => (id ? names[id] ?? 'someone' : 'someone');
  const supplierName = check?.supplierName ?? 'the supplier';
  const resolved = check?.state === 'matched' || check?.state === 'scam';
  const act = (action: Record<string, unknown>) => run('act', { action });

  // ---- The top: badge + headline + ONE next action ----
  let tone: Tone = 'neutral';
  let badge = 'Not checked';
  let headline = 'Not checked yet.';
  let sub: React.ReactNode = data.watched
    ? "Tessra hasn't checked this request. Check it before anyone pays."
    : "This request isn't in the project Tessra watches. If it changes bank details, check it here.";
  let action: React.ReactNode = (
    <button className="btn btn-primary" disabled={busy} onClick={() => run('checkNow')}>
      Check this request now
    </button>
  );

  if (data.scan === 'clean') {
    tone = 'green';
    badge = 'Checked';
    headline = 'Nothing suspicious. All halves accounted for.';
    sub = 'Tessra found no bank details to verify in this request.';
    action = null;
  } else if (check) {
    badge = stateLabel(check.state);
    if (check.state === 'held') {
      tone = check.verdict === 'red' ? 'red' : 'amber';
      headline = HEADLINE[check.verdict];
      if (allowed?.call) {
        sub = (
          <>
            Call {supplierName} on <span className="mono nowrap">{supplier?.phoneOnFile || 'the number on file'}</span> (number on
            file, not one from the request). How did the call go?
          </>
        );
        action = !confirmScam ? (
          <div className="actions">
            <button className="btn btn-good" disabled={busy} onClick={() => act({ type: 'call', outcome: 'confirmed' })}>
              👍 They confirmed it
            </button>
            <button className="btn btn-bad" disabled={busy} onClick={() => setConfirmScam(true)}>
              👎 They never asked for this
            </button>
          </div>
        ) : (
          <div className="actions">
            <span>Freeze {supplierName} and mark this as a scam?</span>
            <button className="btn btn-bad" disabled={busy} onClick={() => act({ type: 'call', outcome: 'denied' })}>
              Yes, freeze
            </button>
            <button className="btn" onClick={() => setConfirmScam(false)}>
              Cancel
            </button>
          </div>
        );
      } else {
        sub = allowed?.why ?? '';
        action = null;
      }
    } else if (check.state === 'awaiting_approval') {
      tone = 'amber';
      headline = 'Almost there: one more pair of eyes.';
      sub = `${name(check.callerId)} called ${supplierName} ${time(check.calledAt)} and they confirmed the change.`;
      action = allowed?.approve ? (
        <button className="btn btn-good" disabled={busy} onClick={() => act({ type: 'approve' })}>
          Approve the new bank details
        </button>
      ) : (
        <p className="muted">{allowed?.why}</p>
      );
    } else if (check.state === 'matched') {
      tone = 'green';
      headline = 'Matched. Pay with confidence.';
      sub = `Called by ${name(check.callerId)} ${time(check.calledAt)} · Approved by ${name(check.approverId)} ${time(check.approvedAt)}`;
      action = null;
    } else {
      tone = 'red';
      headline = `Nice catch.${supplier?.nextPayment ? ` ${supplier.nextPayment} stays home.` : ''}`;
      sub = `${supplierName} never asked for this and is now frozen. Don't pay or change any details. Report this request as fraud.`;
      action = null;
    }
  }

  if (check && resolved) {
    const url = check.proofPackUrl;
    action = url ? (
      <div className="stack">
        <button className="btn btn-primary" onClick={() => openUrl(url, 'the proof pack')}>
          Open the proof pack
        </button>
        <p className="small muted">
          Link: <span className="selectable">{url}</span>
        </p>
      </div>
    ) : data.proofSpace ? (
      <button className="btn btn-primary" disabled={busy} onClick={() => run('createProofPack')}>
        Get the proof pack
      </button>
    ) : (
      <p className="muted">Pick a Confluence space in Tessra setup to get a proof pack.</p>
    );
  }

  return (
    <main className="card">
      <header className="head">
        <Logo state={check?.state} />
        <strong>Tessra</strong>
        {data.demoMode && <span className="demo">Demo mode</span>}
        <span className={`pill pill-${tone}`}>{badge}</span>
      </header>

      <section className={`hero hero-${tone}`} aria-live="polite">
        <h2>{headline}</h2>
        {sub && <p>{sub}</p>}
        {action}
        {linkNote && (
          <p className={linkNote.tone === 'error' ? 'error' : 'muted small'} role={linkNote.tone === 'error' ? 'alert' : undefined}>
            {linkNote.text}
          </p>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </section>

      {check && (
        <div className="ask">
          <button
            className="btn btn-link"
            onClick={async () => {
              setRovoHint('Opening Rovo chat…');
              try {
                await withTimeout(
                  rovo.open({
                    type: 'forge',
                    agentKey: 'tessra-agent',
                    agentName: 'Tessra',
                    prompt: `Why was ${data.issueKey} flagged? Answer in 2 short sentences.`,
                  }),
                  5000,
                );
                setRovoHint(null);
              } catch (e) {
                // Rovo is optional: off on this site, or not reachable from this panel. Show the manual path.
                console.error('Tessra: rovo.open failed', e);
                setRovoHint(
                  `Rovo chat did not open (${(e as Error).message}). Open Chat in the top bar, pick the Tessra agent, and ask "Why was ${data.issueKey} flagged?"`,
                );
              }
            }}
          >
            ✨ Ask Tessra why
          </button>
          {rovoHint && (
            <p className={rovoHint.startsWith('Opening') ? 'muted small' : 'error small'} role="status">
              {rovoHint}
            </p>
          )}
        </div>
      )}

      {check && (
        <div className="more">
          <details open={!resolved}>
            <summary>
              {resolved ? `Original check (${check.reasons.length} reason${check.reasons.length === 1 ? '' : 's'})` : `Why Tessra flagged it (${check.reasons.length})`}
            </summary>
            <ul>
              {check.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </details>

          {check.state === 'held' && data.script.length > 0 && (
            <details>
              <summary>Call script ({data.script.length} steps)</summary>
              <ol>
                {data.script.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ol>
            </details>
          )}

          <details>
            <summary>Account details (masked)</summary>
            <dl className="facts">
              <dt>New account</dt>
              <dd>
                <span className="mono">•••• {check.facts.newAccountLast4 ?? '????'}</span> {country(check.facts.newBankCountry)}
              </dd>
              {supplier?.currentBank && !resolved && (
                <>
                  <dt>On file</dt>
                  <dd>
                    <span className="mono">•••• {supplier.currentBank.last4}</span> {country(supplier.currentBank.country)}
                  </dd>
                </>
              )}
              {supplier?.nextPayment && (
                <>
                  <dt>Next payment</dt>
                  <dd>
                    {supplier.nextPayment}
                    {supplier.nextPaymentDate ? ` on ${supplier.nextPaymentDate}` : ''}
                  </dd>
                </>
              )}
              {check.facts.senderEmail && (
                <>
                  <dt>Sent from</dt>
                  <dd>{check.facts.senderEmail}</dd>
                </>
              )}
            </dl>
          </details>

          <details>
            <summary>Activity ({data.audit.length})</summary>
            <ul className="log">
              {data.audit.map((a) => (
                <li key={a.at + a.action}>
                  <span className="muted">{time(a.at)}</span> {a.actorId === 'tessra' ? 'Tessra' : name(a.actorId)}: {a.action}{' '}
                  <span className="muted">{a.detail}</span>
                </li>
              ))}
            </ul>
          </details>
        </div>
      )}
    </main>
  );
}

function stateLabel(s: State) {
  return { held: 'On hold', awaiting_approval: 'Needs approval', matched: 'Matched', scam: 'Scam stopped' }[s];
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
