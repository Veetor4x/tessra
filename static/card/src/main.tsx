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
  shortReasons?: string[];
  proofSpace: string | null;
  script: string[];
  names: Record<string, string>;
  audit: { actorId: string; action: string; detail: string; at: string }[];
}
type Result<T> = T | { error: string };
const isError = <T,>(r: Result<T>): r is { error: string } => typeof r === 'object' && r !== null && 'error' in r;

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
/** Viewer's local time, short: "10:42" today, "1 dec 10:42" otherwise. */
const time = (iso?: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  const hm = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: false });
  if (d.toDateString() === new Date().toDateString()) return hm;
  return `${d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }).toLowerCase()} ${hm}`;
};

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
    setLinkNote({ tone: 'info', text: `opening ${what}…` });
    try {
      await withTimeout(router.open(url), 5000);
      setLinkNote(null);
    } catch (e) {
      console.error(`Tessra: router.open failed for ${what}`, e);
      setLinkNote({
        tone: 'error',
        text: `could not open ${what} (${(e as Error).message}). copy the link below into a new tab.`,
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
        {error ? <p className="error">{error}</p> : <p className="note">reading the request… checking the bank details…</p>}
      </main>
    );
  }

  const { check, supplier, allowed, names } = data;
  const name = (id: string | null | undefined) => (id ? names[id] ?? 'someone' : 'someone');
  const supplierName = check?.supplierName ?? 'the supplier';
  const resolved = check?.state === 'matched' || check?.state === 'scam';
  const act = (action: Record<string, unknown>) => run('act', { action });

  // ---- The top: token + badge, headline, reasons, ONE primary action (style: docs/STYLE.md) ----
  type Badge = { label: string; tone: 'red' | 'blue' | 'green' | 'ink' };
  let badge: Badge = { label: 'not checked', tone: 'ink' };
  let head: [string, string] = ['not checked yet.', ' check before anyone pays.'];
  let sub: React.ReactNode = data.watched ? null : 'outside the watched project. check it here if it changes bank details.';
  let primary: React.ReactNode = (
    <button className="btn primary" disabled={busy} onClick={() => run('checkNow')}>
      {busy ? 'checking…' : 'check this request now'}
    </button>
  );
  let secondary: React.ReactNode = null;
  let showReasons = false;

  if (busy && !check) badge = { label: 'checking', tone: 'blue' };
  if (data.scan === 'clean') {
    badge = { label: 'checked', tone: 'green' };
    head = ['nothing suspicious.', ' all halves accounted for.'];
    sub = 'no bank details in this request.';
    primary = null;
  } else if (check) {
    if (check.state === 'held') {
      badge = { label: 'on hold', tone: 'red' };
      head = check.verdict === 'red' ? ['hold the money.', " the halves don't match."] : ['check first.', ' one quick call before anyone pays.'];
      showReasons = true;
      if (allowed?.call && !confirmScam) {
        sub = (
          <>
            call {supplierName} on <span className="nowrap">{supplier?.phoneOnFile || 'the number on file'}</span> · number on file
          </>
        );
        primary = (
          <button className="btn primary" disabled={busy} onClick={() => act({ type: 'call', outcome: 'confirmed' })}>
            they confirmed it
          </button>
        );
        secondary = (
          <button className="btn" disabled={busy} onClick={() => setConfirmScam(true)}>
            they never asked
          </button>
        );
      } else if (allowed?.call && confirmScam) {
        sub = `freeze ${supplierName} and mark this as a scam?`;
        primary = (
          <button className="btn primary" disabled={busy} onClick={() => act({ type: 'call', outcome: 'denied' })}>
            yes, freeze supplier
          </button>
        );
        secondary = (
          <button className="btn" onClick={() => setConfirmScam(false)}>
            cancel
          </button>
        );
      } else {
        sub = allowed?.why ?? null;
        primary = null;
      }
    } else if (check.state === 'awaiting_approval') {
      badge = { label: 'needs approval', tone: 'blue' };
      head = ['almost there.', ' one more pair of eyes.'];
      showReasons = true;
      sub = `${name(check.callerId)} called ${supplierName} · ${time(check.calledAt)} · confirmed`;
      primary = allowed?.approve ? (
        <button className="btn primary" disabled={busy} onClick={() => act({ type: 'approve' })}>
          approve new bank details
        </button>
      ) : null;
      if (!allowed?.approve && allowed?.why) sub = allowed.why;
    } else if (check.state === 'matched') {
      badge = { label: 'matched', tone: 'green' };
      head = ['matched.', ' pay with confidence.'];
      sub = `called by ${name(check.callerId)} ${time(check.calledAt)} · approved by ${name(check.approverId)} ${time(check.approvedAt)}`;
    } else {
      badge = { label: 'scam stopped', tone: 'red' };
      head = ['nice catch.', supplier?.nextPayment ? ` ${supplier.nextPayment} stays home.` : ' the money stays home.'];
      sub = `${supplierName} never asked. supplier frozen. don't pay; report as fraud.`;
    }
  }

  if (check && resolved) {
    const url = check.proofPackUrl;
    primary = url ? (
      <button className="btn primary" onClick={() => openUrl(url, 'the proof pack')}>
        open the proof pack
      </button>
    ) : data.proofSpace ? (
      <button className="btn primary" disabled={busy} onClick={() => run('createProofPack')}>
        {busy ? 'saving…' : 'get the proof pack'}
      </button>
    ) : null;
    if (!url && !data.proofSpace) sub = 'pick a confluence space in tessra setup to get a proof pack.';
  }

  const askTessra = async () => {
    setRovoHint('opening rovo chat…');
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
      setRovoHint(`rovo chat did not open (${(e as Error).message}). open chat in the top bar, pick tessra, ask "why was ${data.issueKey} flagged?"`);
    }
  };

  return (
    <main className="card">
      <header className="top">
        <Token state={check?.state} />
        <span className="wordmark">tessra</span>
        {data.demoMode && <span className="tag">demo mode</span>}
        <span className={`badge badge-${badge.tone}`}>{badge.label}</span>
      </header>

      <section className="hero" aria-live="polite">
        <h2 className="headline">
          {head[0]}
          <span className="accent">{head[1]}</span>
        </h2>
        {showReasons && check && check.reasons.length > 0 && (
          <ul className="reasons">
            {(data.shortReasons?.length ? data.shortReasons : check.reasons).slice(0, 3).map((r) => (
              <li key={r}>— {r}</li>
            ))}
          </ul>
        )}
        {sub && <p className="sub">{sub}</p>}
        {(primary || secondary) && (
          <div className="actions">
            {primary}
            {secondary}
          </div>
        )}
        {linkNote && <p className={linkNote.tone === 'error' ? 'error' : 'note'}>{linkNote.text}</p>}
        {check?.proofPackUrl && resolved && linkNote?.tone === 'error' && (
          <p className="note">
            link: <span className="selectable">{check.proofPackUrl}</span>
          </p>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {check && (
          <p className="note">
            <button className="link" onClick={askTessra}>
              ask tessra why →
            </button>
          </p>
        )}
        {rovoHint && <p className={rovoHint.startsWith('opening') ? 'note' : 'error'}>{rovoHint}</p>}
      </section>

      {check && (
        <div className="more">
          {resolved && (
            <details>
              <summary>original check</summary>
              <ul className="reasons">
                {(data.shortReasons?.length ? data.shortReasons : check.reasons).map((r) => (
                  <li key={r}>— {r}</li>
                ))}
              </ul>
            </details>
          )}

          {check.state === 'held' && data.script.length > 0 && (
            <details>
              <summary>call script</summary>
              <ol className="script">
                {data.script.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ol>
            </details>
          )}

          <details>
            <summary>account</summary>
            <dl className="facts">
              <dt>new</dt>
              <dd>
                •••• {check.facts.newAccountLast4 ?? '????'} {country(check.facts.newBankCountry)}
              </dd>
              {supplier?.currentBank && !resolved && (
                <>
                  <dt>on file</dt>
                  <dd>
                    •••• {supplier.currentBank.last4} {country(supplier.currentBank.country)}
                  </dd>
                </>
              )}
              {supplier?.nextPayment && (
                <>
                  <dt>next payment</dt>
                  <dd>
                    {supplier.nextPayment}
                    {supplier.nextPaymentDate ? ` · ${supplier.nextPaymentDate}` : ''}
                  </dd>
                </>
              )}
              {check.facts.senderEmail && (
                <>
                  <dt>sent from</dt>
                  <dd>{check.facts.senderEmail}</dd>
                </>
              )}
            </dl>
          </details>

          <details>
            <summary>activity</summary>
            <ul className="log">
              {[...data.audit]
                .sort((a, b) => a.at.localeCompare(b.at))
                .map((a) => (
                  <li key={a.at + a.action}>
                    {time(a.at)} {a.actorId === 'tessra' ? 'tessra' : name(a.actorId).toLowerCase()} — {ACTION[a.action] ?? a.action}
                  </li>
                ))}
            </ul>
          </details>
        </div>
      )}
    </main>
  );
}

const ACTION: Record<string, string> = {
  'check.created': 'checked the request',
  'call.recorded': 'recorded the call',
  'change.approved': 'approved the change',
  'supplier.frozen': 'froze the supplier',
  'proof.created': 'saved the proof pack',
};

/**
 * Pixel token: two halves with a red seam. Apart (drifting) until matched, then they snap
 * together with a small overshoot. CSS handles motion and prefers-reduced-motion.
 */
const SEAM = [4, 3, 4, 5, 4, 3, 4, 5, 4]; // seam column per row (9×9 grid)
const CORNERS = new Set(['0,0', '8,0', '0,8', '8,8']);
function Token({ state }: { state?: State }) {
  const left: string[] = [];
  const right: string[] = [];
  const seam: string[] = [];
  SEAM.forEach((sx, y) => {
    for (let x = 0; x < 9; x++) {
      if (CORNERS.has(`${x},${y}`)) continue;
      const cell = `M${x} ${y}h1v1h-1z`;
      if (x < sx) left.push(cell);
      else if (x > sx) right.push(cell);
      else seam.push(cell);
    }
  });
  const mode = state === 'matched' ? 'together' : state ? 'apart' : 'rest';
  return (
    <svg className={`token ${mode}`} viewBox="-1 0 11 9" width="60" height="48" aria-hidden="true" shapeRendering="crispEdges">
      <path className="half left" d={left.join('')} />
      <path className="seam" d={seam.join('')} />
      <path className="half right" d={right.join('')} />
    </svg>
  );
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
