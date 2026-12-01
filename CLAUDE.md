# TESSRA — Claude Code Project Brief (Atlassian Codegeist 2026)

> Paste this whole file as the first message in Claude Code, or save it as `CLAUDE.md` in the project root.
> First instruction: "Save this as CLAUDE.md, create docs/TASKS.md from sections 3 and 8. Help me connect the Atlassian Forge MCP server, do Phase 0, then build the Forge skeleton and deploy it. After that, start the first MUST feature (setup page)."
> Every later session: "Read CLAUDE.md and docs/TASKS.md, give me status, then build the next item."

## 0. How to work with me
- Solo builder (GitHub: Veetor4x), intermediate. Explain simply, keep code readable, no over-engineering. Simplicity is the top rule for both product and code.
- Global by default: any currency, IBAN/SWIFT/routing numbers, international phone formats, plain easy-to-translate English. No local references.
- Keep explanations short. Speed matters. Prefer working & simple over clever & broken.
- If something is mocked, say so clearly and log it in docs/TASKS.md under "Mocked".
- Track progress against the build plan (section 8) in docs/TASKS.md. Warn me if I'm behind and suggest what to cut.
- When I paste an error: explain the cause in one or two lines, then give the fix.
- VERIFY every Forge module name, manifest property, scope and API against current official docs before using it (use the Atlassian Forge MCP server: https://developer.atlassian.com/platform/forge/ai-development-toolkit/forge-mcp/). Don't guess.
- Atlassian is on Preview for `rovo:skill` and `rovo:mcp` (both deployable to production). `rovo:mcp` tools = existing `action` modules listed in its `tools` array; max one `rovo:mcp` module per app.

## 1. Project
- Name: Tessra (from the Latin *tessera hospitalis*: two parties broke a token in half; matching halves later proved identity).
- One-line pitch: Tessra stops vendor bank-detail-change fraud inside Jira Service Management: it catches the change, checks it, and forces a callback to the trusted number and a second approver before anyone pays.
- Tagline: "Two halves. One truth. Then you pay."
- Promise: "Forward the email. We do the rest."
- Category: Business Teams (finance). Bonus target: Best Agents (rovo:agent / rovo:skill / action). MCP is a cheap extra.

## 2. Hackathon rules that affect the build
- Atlassian Forge app integrating JSM + Jira + Confluence + Rovo.
- New project (nothing published before Oct 27, 2026). Repo `tessra`, public at submission.
- Deadline: Dec 22, 2026, 12:00 PM PT (20:00 UTC). Target submit Dec 21.
- Must install on a JUDGE'S OWN SITE via a Forge distribution/install link and work when a judge tests it ALONE. No hardcoded single demo path.
- Judges may not have Rovo enabled → core product must work fully without Rovo.
- Runs on Atlassian: NO egress. No external APIs, no CDN fonts/scripts; data stays in the site.
- DO NOT use Forge LLMs API or Forge containers (billed to the developer). Rovo = AI layer only (customer's site pays Rovo credits).
- Do not depend on Teamwork Graph, JSM Assets, or Marketplace listing.
- Don't rely on the judge's JSM workflow statuses: Tessra keeps its OWN hold state in storage + label + comment.
- Video: under 5 min, no copyrighted music/trademarks. Everything in English.

## 3. MVP features

### MUST (demo-critical)
1. **Setup page** (`jira:adminPage`, UI Kit): pick JSM project + request type; pick Confluence space for proof packs; import suppliers CSV; mode (Check with me / Lock it down — Lock it down may be a stub until NICE); "Load demo data" button; "Demo mode" toggle (one user may play requester/caller/approver, with a visible banner; auto-on when demo data is loaded).
2. **Catch + Check**: trigger on issue created in the chosen project/request type → rules engine → verdict 🔴/🟡/🟢 + max 3 plain reasons → store the check, add label `tessra-hold`, add a short comment. Rules (pure TS, unit-tested, no I/O):
   - Sender domain vs supplier's known domain (lookalike / typo distance, reply-to mismatch).
   - New bank country (IBAN prefix / SWIFT chars 5–6) vs supplier country; new bank vs history.
   - Timing: close to the next payment run; urgency/secrecy words ("urgent", "confidential", "today", "keep this between us").
   - Supplier phone/email on file changed recently (e.g. < 14 days) → "don't trust the new number".
   - Frequency: supplier rarely changes banks.
3. **Tessra card** (`jira:issuePanel`, Custom UI React): verdict + reasons; masked bank details (last 4 only); "Call [Supplier] on the trusted number" + short call script; outcome buttons "They confirmed" / "They never asked for this"; second approver step; separation of duties (requester ≠ caller ≠ approver, unless Demo mode); scam → supplier marked Frozen + win message; cleared → 🟢 Matched with who/when. Motion: halves slide together/apart, live checking lines, card flip. Respect `prefers-reduced-motion`.
4. **Audit log + Proof pack**: every action logged (who, what, when). One click creates a Confluence page with the full record.
5. **Rovo**: `rovo:agent` "Tessra" + actions `get-risk-report`, `get-supplier-history`, `explain-flag` (read-only, reuse resolvers) + one `rovo:skill` "bank-change verification playbook" (SKILL.md). "Ask Tessra why" = 2-sentence plain explanation.

### NICE (in this order, only after MUST is done)
1. `rovo:mcp` exposing the same 3 actions as tools.
2. Payment-run check: upload payment CSV → flag any account never verified or any Frozen supplier.
3. Queue/project page: list of held changes + "Protected this quarter" counter.
4. Lock it down mode fully working (auto-freeze until matched).
5. Parse forwarded emails (From:/Reply-To: lines from the description).
6. Marketing landing page (separate, Vercel) — optional.

### CUT
Payroll guard, supplier secure link (needs egress), monthly report, JSM Assets, Teamwork Graph, Marketplace, ERP connectors, dismissal-based tuning, Forge LLMs.

### Problems Tessra creates → built-in fixes
| Problem | Fix |
|---|---|
| Real suppliers paid late | Low risk needs one quick call; clear next step on the card |
| Alert fatigue | Only watches bank/contact changes; every flag shows reasons |
| Scammer changes the phone number first | Phone/email changes are protected; warn on recently added numbers |
| Inside jobs | Separation of duties enforced server-side; settings changes logged |
| Bank details exposed | Mask to last 4; finance-only actions; data stays on Atlassian |
| Bypass via accounting system | Payment-run check (NICE), ERP connectors (roadmap) |
| AI unavailable / costs | Rules decide; Rovo only explains on request |

## 4. Tech stack
- Atlassian Forge, Node 22 runtime, TypeScript.
- Custom UI (React + Vite) for the card only; UI Kit for the setup page.
- `@forge/kvs` for storage (no Forge SQL), `@forge/resolver`, `@forge/bridge`, `@forge/api` (`requestJira`, `requestConfluence`).
- Vitest for rules engine tests.
- Fonts/assets bundled locally (no CDN).

## 5. Architecture
```
JSM portal / email channel / demo seed
        │ request created
        ▼
[trigger: issue created] ──► rules engine (pure TS) ──► verdict + 3 reasons
        │                                                   │
        ▼                                                   ▼
 label + comment on request                Forge KVS: settings · suppliers · checks · audit
                                                            ▲
[jira:issuePanel — Custom UI card] ◄──── resolvers ─────────┘
   callback → outcome → approver → freeze / clear ──► Confluence REST: proof pack page
[jira:adminPage — UI Kit]: setup · CSV import · demo data · modes
[rovo:agent + actions + rovo:skill] ──► same resolvers (read-only)
[rovo:mcp] ──► same actions as tools (NICE)
```

## 6. Data model (KVS keys, keep simple)
- `settings` → { projectKey, requestTypeId, confluenceSpaceKey, mode, demoMode }
- `supplier:{id}` → { name, domain, country, phoneOnFile, emailOnFile, contactChangedAt, bankHistory[{ ibanLast4, country, since }], nextPaymentDate, nextPaymentAmount, currency, status: active | frozen }
- `check:{issueKey}` → { supplierId, verdict, reasons[], state: held | awaiting_approval | matched | scam, requesterId, callerId, approverId, timestamps }
- `audit:{issueKey}:{ts}` → { actorId, action, detail }
- Demo data: Northwind Supplies (scam case, USD 48,500) + one legit supplier change; people Alex, Jordan, Priya, Sam. Use only obviously fake / documented example IBANs.

## 7. File structure
```
tessra/
  CLAUDE.md                (this brief)
  manifest.yml
  package.json  tsconfig.json  vitest.config.ts  .gitignore
  docs/TASKS.md            (checklist + "Mocked" + risks)
  docs/SUBMISSION.md       (Devpost text, filled later)
  src/
    index.ts               (exports all handlers)
    triggers/onRequestCreated.ts
    resolvers/card.ts  resolvers/admin.ts
    rules/ domain.ts iban.ts timing.ts contacts.ts frequency.ts engine.ts  (+ *.test.ts each)
    storage/ settings.ts suppliers.ts checks.ts audit.ts
    atlassian/ jira.ts servicedesk.ts confluence.ts
    rovo/actions.ts
    demo/seed.ts
    admin/index.tsx        (UI Kit)
  static/card/             (Vite React app for the issue panel)
  skills/bank-change-verification/SKILL.md
  prompts/tessra-agent.md
```

## 8. Build order (full build starts Nov 15; part-time until Dec 5, full-time after)
- **Nov 15 (today):** Phase 0 — Forge CLI (`npm i -g @forge/cli`, Node 22), `forge login` (I run it myself), `forge site provision` dev site, hello-world deploy, repo + CLAUDE.md + docs/TASKS.md, Forge MCP server. Then Forge skeleton + manifest deployed.
- **Nov 16–19:** setup page, supplier storage, CSV import, demo-data seed. (Watch the Nov 17 build session.)
- **Nov 20–24:** rules engine + tests, trigger, verdict, label + comment.
- **Nov 25–Dec 1:** Tessra card (states, callback, approver, Demo mode, masking, audit log).
- **Dec 2–5:** proof pack → Confluence. **MVP CHECKPOINT Dec 5:** full demo path works end to end.
- **Dec 6–8:** Rovo agent + actions + skill, then `rovo:mcp`.
- **Dec 9–11:** motion + copy polish; payment-run check; queue page + counter; Lock it down mode.
- **Dec 12:** install test on a SECOND fresh dev site via the install link; fix bugs.
- **Dec 13–14:** feature freeze → README + setup instructions.
- **Dec 15–20:** bug fixes only (submission work happens in Claude chat).
- **Dec 21:** submit. Dec 22 is buffer only.
- **Cut rule:** if the card isn't working by Dec 1, drop all motion except the halves click and skip NICE items 3–6.
- **Git:** new public repo `tessra`; branch per feature, PR to main, main always deployable. Secrets never committed.

## 9. Environment variables / config (names only, never real values)
- No app secrets needed (no external APIs).
- Forge CLI auth (my terminal or CI only, never in the repo): `FORGE_EMAIL`, `FORGE_API_TOKEN`.
- `.gitignore` must include `.env*`, `node_modules`, `dist`, `static/card/build`.

## 10. Security rules
- Dev/test sites and test data only. Fake suppliers, fake documented example IBANs.
- NEVER ask for, print or commit private keys, API tokens, passwords or seed phrases. I type `forge login` myself.
- Mask bank details to last 4 everywhere (UI, comments, Confluence, Rovo output).
- Use `asUser` where possible; finance-only actions; separation of duties enforced server-side (not just in the UI); rule/setting changes logged.
- Validate all resolver inputs; never trust client-sent user IDs (use `context.accountId`).

## 11. Brand, UX and copy
- Playful but sophisticated and professional. Plain words, light wit, never jokes about losing money.
- Visual: token split in two that clicks together when verified. Logo = two halves. Clean Atlassian-native styling, warm paper background, ink-dark text, one accent per state (red / amber / green).
- Motion (subtle, fast): checking lines tick off ("Reading the request…", "Comparing with past emails…", "Checking the new bank…"); halves slide together with a soft click on Matched, drift apart on mismatch; card flips after the callback; approver signature draws in.
- Copy:
  - 🔴 "Hold the money: the halves don't match." + 3 reasons + "Your move: Call [Supplier] (number on file) · Freeze payments · Report as scam"
  - "How did the call go? 👍 They confirmed it · 👎 They never asked for this"
  - 🟡 "Almost there: one more pair of eyes. Jordan, can you take a look?"
  - 🟢 "Matched. Pay with confidence. Called by Alex 10:42 · Approved by Jordan 11:05 · Get the proof pack"
  - Win: "Nice catch. $48,500 stays home."
  - Empty: "Nothing suspicious today. All halves accounted for."
  - Rovo button: "Ask Tessra why"

## 12. "Done" criteria for the demo
- Fresh JSM site → install via link → open setup → "Load demo data" works with no other setup.
- Northwind scam request → 🔴 with 3 clear reasons → callback → "They never asked for this" → supplier Frozen → "Nice catch. $48,500 stays home."
- Legit change → 🟡 → callback confirmed → second approver (or Demo mode) → 🟢 Matched → proof pack page in Confluence.
- Separation of duties blocks self-approval when Demo mode is off.
- All rules engine tests pass. No egress. No Forge LLMs/containers.
- With Rovo: "Ask Tessra why" returns a 2-sentence explanation. Without Rovo: everything else still works.

## 13. Risk list (keep updated in docs/TASKS.md)
- Rovo not enabled on judges' sites → core works without it.
- Eligibility (Nigeria) → confirm by email with Devpost/Atlassian.
- Install link fails on a fresh site → Dec 12 second-site test.
- Scope creep → cut rule in section 8.
- Preview modules (`rovo:skill`, `rovo:mcp`) change → low risk; re-check docs before Dec 6.

## 14. When to hand back to Claude chat
- After the MVP checkpoint passes (target Dec 5) for "Judge mode" + video planning, or by Dec 14 at the latest for the submission package.
- Bring back: repo link, install link, finished features, what's mocked, 3–5 screenshots, open problems.
