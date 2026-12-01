import { Token } from '@/components/Token';
import { Ticker } from '@/components/Ticker';
import { Reveal } from '@/components/Reveal';

const REPO = 'https://github.com/Veetor4x/tessra';
const INSTALL = `${REPO}#install`;
const DEMO = 'https://youtu.be/uxofXO8wTX0';
const IC3 = 'https://www.ic3.gov/AnnualReport/Reports/2025_IC3Report.pdf';
const PRIVACY = 'https://gist.github.com/Veetor4x/aae0f6819a285a266e60d9b7dfecdc80';

const STEPS = [
  ['catch', 'A bank-change request lands in Jira Service Management. Tessra picks it up.'],
  ['check', 'Look-alike domain, new bank country, pressure words, timing. Max 3 reasons.'],
  ['call', 'Call the number already on file. Never a number from the email.'],
  ['approve', 'A second person approves — never the requester or the caller.'],
  ['prove', 'One click: a proof pack in Confluence with the full audit trail.'],
];

export default function Page() {
  return (
    <main>
      {/* Hero */}
      <section className="dash-grid border-b border-ink">
        <div className="mx-auto max-w-5xl px-6 pt-6 pb-20">
          <nav className="flex items-center justify-between font-mono text-xs">
            <span className="headline font-sans text-lg">tessra</span>
            <a href={REPO} className="underline underline-offset-2 hover:text-blue">github</a>
          </nav>

          <div className="mt-16 grid items-center gap-12 md:grid-cols-[auto_1fr]">
            <div className="justify-self-center">
              <Token size={220} />
            </div>
            <div>
              <h1 className="headline text-5xl leading-[1.02] md:text-7xl">
                <Reveal text="forward the email." />
                <br />
                <Reveal text="keep the money." delay={350} className="text-blue" />
              </h1>
              <p className="mt-6 max-w-md text-lg text-muted">
                Tessra catches supplier bank-detail changes in Jira Service Management and makes sure someone calls
                before anyone pays.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href={INSTALL} className="border border-blue bg-blue px-5 py-3 font-medium text-white hover:bg-[#1f2ee0]">
                  install for jira
                </a>
                <a href={DEMO} target="_blank" rel="noopener noreferrer" className="border border-ink px-5 py-3 font-medium hover:bg-ink hover:text-paper">
                  watch the demo
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Evidence band */}
      <section className="dot-grid bg-ink text-paper">
        <div className="mx-auto grid max-w-5xl gap-10 px-6 py-16 md:grid-cols-2">
          <div>
            <p className="headline normal-case text-6xl md:text-7xl">
              <Ticker to={3.05} />
            </p>
            <p className="mt-3 font-mono text-xs text-grid">
              lost to business email compromise in 2025 ·{' '}
              <a href={IC3} className="underline underline-offset-2 hover:text-paper">FBI IC3</a>
            </p>
            <p className="mt-6 max-w-sm text-paper/80">
              The supplier is real. The invoice is real. Only the bank account changes.
            </p>
          </div>
          <div className="grid gap-4 font-mono text-sm">
            <div className="border border-paper/40 p-4">
              <p className="text-xs text-grid">— evidence</p>
              <p className="mt-2">
                from: accounts@northwind-supp<mark className="bg-red px-0.5 text-paper">iles</mark>.example
              </p>
              <p className="text-grid">on file: accounts@northwind-supplies.example</p>
            </div>
            <blockquote className="border-l-2 border-red pl-4 leading-relaxed">
              “our bank has changed. please pay the next invoice to our new account{' '}
              <s className="decoration-red decoration-2">today</s>. keep this between us.”
            </blockquote>
            <p className="text-xs text-grid">tessra: hold the money. the halves don&apos;t match.</p>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-b border-ink">
        <div className="mx-auto max-w-5xl px-6 py-16">
          <h2 className="headline text-3xl">how it works</h2>
          <ol className="mt-8 grid gap-px border border-ink bg-ink md:grid-cols-5">
            {STEPS.map(([title, body], i) => (
              <li key={title} className="bg-paper p-5">
                <p className="font-mono text-xs text-muted">0{i + 1}</p>
                <p className="headline mt-2 text-xl">{title}</p>
                <p className="mt-2 text-sm text-muted">{body}</p>
              </li>
            ))}
          </ol>
          <p className="mt-6 font-mono text-xs text-muted">
            confirm a scam → the supplier is frozen · the payment-run check blocks frozen and unverified accounts · account numbers masked to the last 4 digits
          </p>
        </div>
      </section>

      {/* Built on */}
      <section className="border-b border-ink">
        <div className="mx-auto grid max-w-5xl gap-8 px-6 py-16 md:grid-cols-2">
          <h2 className="headline text-3xl">built on forge + rovo</h2>
          <ul className="grid gap-2 font-mono text-sm">
            <li>— runs on atlassian: data never leaves atlassian, no tracking</li>
            <li>— jira service management, jira, confluence</li>
            <li>— a rovo agent that explains any flag, read-only</li>
            <li>— works fully without rovo. rules decide; rovo explains</li>
          </ul>
        </div>
      </section>

      <footer className="mx-auto flex max-w-5xl flex-wrap justify-between gap-4 px-6 py-8 font-mono text-xs text-muted">
        <span>tessra · two halves. one truth. then you pay.</span>
        <span className="flex gap-4">
          <a href={REPO} className="underline underline-offset-2">github</a>
          <a href={PRIVACY} className="underline underline-offset-2">privacy</a>
          <span>MIT</span>
        </span>
      </footer>
    </main>
  );
}
