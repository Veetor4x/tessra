# Tessra: Tasks

Source of truth: `CLAUDE.md`. Legend: `[x]` done · `[~]` in progress · `[ ]` to do.

## Status
- **Today:** Dec 1. All 5 MUSTs built (Rovo pending a chat test on the demo site) + NICE 1. Ahead of plan (MVP checkpoint is Dec 5).
- **Sites:** dev `tessra-dev.atlassian.net` (no Rovo Chat). Demo `one-atlas-kepb.atlassian.net` (from `forge site provision`: Jira, JSM, Confluence, Rovo; expires 2027-03-01). Both have the development build installed (Jira + Confluence).
- **Next MVP checkpoint:** Dec 5 (full demo path works end to end)
- **Behind schedule?** No.

## Build plan (section 8)
### Nov 15: Phase 0 + skeleton
- [x] Node 22 + Forge CLI installed (cloud session)
- [x] `forge whoami` works (new token)
- [x] Developer site: tessra-dev.atlassian.net (JSM space FHD, Confluence space FIN)
- [x] Repo + CLAUDE.md + docs/TASKS.md
- [x] Forge module names + scopes verified against the docs (see `docs/FORGE-NOTES.md`)
- [x] Forge skeleton (TypeScript, section 7 structure)
- [x] `forge register` (developer space "Tessra") + `forge deploy -e development` + installed in Jira and Confluence

### Nov 16–19: setup page + suppliers
- [x] Setup page (`jira:adminPage`, UI Kit): JSM project + request type, Confluence space, mode, Demo mode toggle, settings audit log (verified in the browser Nov 15)
- [x] Supplier storage (KVS) — frozen suppliers stay frozen on re-import
- [x] CSV import (UI Kit FilePicker; keeps only last 4 of account; per-row errors; tests)
- [x] "Load demo data" seed (Northwind + Brightline; turns Demo mode on; auto-picks project/space if the site has only one)

### Nov 20–24: rules + trigger
- [x] Rules engine (pure TS) + Vitest tests: domain, iban, timing, contacts, frequency, engine, plus `parse.ts` (From/Reply-To, IBAN/account/SWIFT/phone, supplier match) — 77 tests
- [x] Trigger on issue created (chosen project + request type) — verified on FHD-1 (~2 min)
- [~] Verdict 🔴/🟡/🟢 + max 3 reasons stored; label `tessra-hold`; short **internal** comment (JSM REST comments are public by default) — verified; comment hidden from the customer. Label is set but JSM's issue view only shows fields in the request type's layout, so the card shows the hold state itself
- [x] "Load demo data" also creates the two demo requests (Northwind scam + Brightline legit) via the JSM API (asUser, new scope `write:servicedesk-request`) and checked immediately
- [ ] Contact-change requests (new phone/email only, no bank details) are not caught yet; decide: catch them too, or keep scope to bank changes

### Nov 25–Dec 1: Tessra card
- [x] Issue panel (Custom UI React): verdict, reasons, masked bank details (last 4), next payment, hold state pill (the card shows the hold since JSM layouts may hide labels) — verified on the site
- [x] Callback step + number on file + call script + outcome buttons ("never asked" asks to confirm first)
- [x] Second approver + separation of duties (server-side, pure + tested; Demo mode bypass; frozen suppliers can't be approved)
- [x] Scam → supplier Frozen + win message + label `tessra-scam`; cleared → 🟢 Matched (who/when), new bank added to supplier history, label `tessra-matched`; internal outcome comments
- [x] Audit log on every action (shown under "Activity" on the card)
- [x] "Check this request now" button when no check exists yet (trigger delay, or request outside the watched project)
- **Cut rule:** if the card isn't working by Dec 1, drop all motion except the halves click and skip NICE 3–6.

### Dec 2–5: proof pack
- [x] One-click Confluence proof pack page ("Get the proof pack" on matched/scam cards; v2 `POST /wiki/api/v2/pages` asUser; scope `write:page:confluence` replaces unused `write:confluence-content`; summary + reasons + full audit trail; masked + HTML-escaped; link saved on the check + internal comment) — site click-through pending
- [ ] **MVP CHECKPOINT Dec 5**

### Dec 6–8: Rovo
- [x] `rovo:agent` Tessra + actions `get-risk-report`, `get-supplier-history`, `explain-flag` (read-only, masked; user from `context.principal`; access via Jira bulk permission check, fails closed; issue key defaults to the viewed request) — Rovo chat test pending
- [x] `rovo:skill` bank-change verification playbook (steps, status meanings, never-list, tool docs)
- [x] "Ask Tessra why" (2 sentences): card button opens Rovo chat with the Tessra agent (always shown; falls back to manual instructions if Rovo can't open); `explain-flag` returns a ready deterministic 2-sentence answer
- [x] `rovo:mcp` (NICE 1): same 3 actions as tools (external MCP clients need a site/org admin to enable them)

### Dec 9–11: polish + NICE
- [x] "Proof print" restyle (docs/STYLE.md): card (palette, lowercase sans headlines, mono reasons/labels, square, one blue primary, details collapsed, local short times, dark mode), pixel token with red seam (drifts apart on hold, snaps together with overshoot on matched, reduced-motion safe), setup page copy/steps, proof pack mono timestamps
- [x] Card tweaks: short one-line reasons on the card (full sentences stay in proof pack + Rovo), 2x pixel token, no outer box (only the verdict keeps its 1px ink border)
- [x] DEV tag on the panel: only on development installs; production (link) installs don't show it
- [ ] Dark mode: blue #2B3BFF on ink is low contrast for the headline accent and link; decide whether to lighten blue in dark mode only
- [ ] Setup page polish:
  - [x] "Tessra setup" heading appears twice at the top (page title + our Heading)
  - [x] Demo mode toggle: show "Demo mode" label right next to the toggle
  - [x] "Load demo data" → "Reload demo data" (secondary button) once loaded
  - [x] Auto-pick Confluence space: prefer a non-personal space
- [x] Hold comment: drop the "Tessra:" prefix (the author name already says tessra)
- [x] Payment-run check (NICE 2): `jira:globalPage` "Tessra payment run" (Apps menu, finance users); upload CSV or "Try demo payments"; blocks frozen / unknown supplier, never-verified account, change still on hold; headline "N payments blocked · $X protected"; access = can see watched project; audit entry per run; 5 tests — site click-through pending
- [ ] Queue page + "Protected this quarter" counter (NICE 3)
- [ ] Lock it down mode (NICE 4)
- [ ] Parse forwarded emails (NICE 5)

### Dec 12–22
- [~] Dec 1: fresh-site test on the demo site via `forge install` (CLI). Setup + demo flow on that site pending.
- [x] Dec 1: production deploy (v2.0.0, Runs on Atlassian eligible)
- [x] Sharing enabled in the developer console; install link saved in docs/SUBMISSION.md
- [x] Production + install link ✅: Jira and Confluence installed via the link on `tesssra-dev.atlassian.net` (Jira failed once, retry worked; judge note added)
- [ ] Run the full demo on tesssra-dev (setup, demo data, both flows, proof pack, payment run)
- [ ] Dec 13–14: feature freeze, README + setup instructions
- [ ] Dec 15–20: bug fixes only
- [ ] Dec 21: submit (Dec 22 = buffer)

## MVP features (section 3)
### MUST
1. [x] Setup page
2. [x] Catch + Check (trigger + rules engine)
3. [x] Tessra card — verified on the site (FHD-2 scam, FHD-3 matched); layout reworked; motion in polish
4. [~] Audit log + Proof pack — built and deployed; site click-through pending
5. [~] Rovo agent + actions + skill — deployed; Rovo chat test pending

### NICE (in order, only after MUST)
1. [x] `rovo:mcp`
2. [x] Payment-run check
3. [ ] Queue/project page + counter
4. [ ] Lock it down mode
5. [ ] Parse forwarded emails
6. [x] Marketing landing page: `/landing` (Next.js 15 + Tailwind 4, static), deployed on Vercel; README rewritten

### CUT
Payroll guard, supplier secure link, monthly report, JSM Assets, Teamwork Graph, Marketplace, ERP connectors, dismissal-based tuning, Forge LLMs.

## Open bugs
- [ ] (a) "open the proof pack" doesn't open on mobile Safari (router.open from the issue panel). Fallback link exists only after a 5 s timeout; check what Safari does with the bridge call.
- [ ] (b) Full-page Rovo on home.atlassian.com may resolve a different site than the one the user came from (Rovo context / cloudId). Demo: use Rovo from the Jira issue, not full page.
- [ ] (c) After "Reload demo data", older requests lose their checks; Rovo then says it can't find the check. It should say "this request's check was reset" (keep a tombstone per issue key, or let reload keep old checks).
- [x] Before the repo goes public: delete `video/clips/` (raw recordings); keep only the final video.

## Fixed bugs
- Dec 1: Rovo actions refused every request ("can't find FHD-1"). Logs: `Permission check returned 403`. Cause: Jira's bulk permission check (and user permission search) needs Administer Jira to check ANOTHER user, and the Forge app user isn't admin. Fix: read the issue/project as the invoking user (`asUser`), so Jira applies their own permissions; 403/404 → refuse; missing consent → "open the Tessra panel, click Allow access". 6 new tests.
- Dec 1: Tessra listed twice in Rovo: the second entry is the `rovo:mcp` server (also named "Tessra"). Renamed to "Tessra tools (MCP)".
- Nov 15: "Open the proof pack" and "Ask Tessra why" did nothing on click. Likely causes: a plain `<a target=_blank>` in the sandboxed Custom UI iframe, and `rovo.open` never resolving (so no catch ran). Now: links via `router.open`, both bridge calls time out after 5 s, every outcome shows text on the card ("Opening…" then success or a red error), proof pack URL shown as selectable text. Tested locally with hanging bridge calls.
- Nov 15: "Ask Tessra why" never showed on the card. It was gated on `rovo.isEnabled()`, a call answered by the Jira page (no server logs), which returned false or failed in the JSM issue view although Rovo is on. Now the button always shows on checked requests; if `rovo.open` fails, the card shows the manual Chat path. `isEnabled()` result is logged to the browser console for diagnosis.
- Nov 15: Trigger skipped requests created by Load demo data (FHD-2, FHD-3: no trigger logs; only manual checks). Cause: trigger `filter.ignoreSelf: true` drops events caused by the app, and demo requests are created through the app. Fix: `ignoreSelf: false` (no loop: only "created" events, Tessra never creates issues there) + demo requests are checked right after creation.
- Nov 15: Card said "Nothing suspicious today" on requests that were never checked. Now: auto-check when the card opens in the watched project; "Not checked yet" + button otherwise; "Nothing suspicious" only after a real check found no bank details.
- Nov 15: Card was a fixed-height box with inner scrolling (`viewportSize: medium`). Removed so the panel grows with content. New layout: badge + headline + ONE next action on top; reasons / call script / account details / activity collapsible; resolved requests collapse the original check.
- Nov 15: Confluence space dropdown empty. Cause: `type=global` filter; new spaces are `knowledge_base` / `collaboration` / `personal`. Now lists all current spaces (paged), personal last; empty or failed lookups show an error box.

## Mocked
- Card actions are open to anyone who can see the issue panel (agents). Not limited to a "finance" group yet.
- Setup page "Lock it down" mode is saved but behaves like "Check with me" (stub until NICE 4).
- Card, trigger, Rovo actions: skeleton stubs only (return placeholder data).

## Risks (section 13)
- Jira install via the link failed once on a fresh site, then worked on retry (no app logs; Atlassian-side). Judge note says to retry.
- Rovo Chat not available on tessra-dev (site from go.atlassian.com/cloud-dev): use the demo site for Rovo tests and the video. Judges' sites may lack Rovo Chat too, so the core must keep working without it (it does).
- Labels: JSM request-type layouts may hide the Labels field, so judges may not see `tessra-hold` on the issue. Use JQL `labels = tessra-hold` or rely on the card.
- Trigger events can take up to ~3 minutes to arrive; demo script must allow for it (or the card can offer "Check now").
- Demo request issues not created yet (part of Catch + Check / demo seed follow-up).
- Rovo not enabled on judges' sites → core works without it.
- Eligibility (Nigeria) → confirm by email with Devpost/Atlassian.
- Install link fails on a fresh site → Dec 12 second-site test.
- Scope creep → cut rule above.
- Preview modules (`rovo:skill`, `rovo:mcp`) change → low risk; re-check docs before Dec 6.
