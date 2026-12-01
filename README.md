# tessra

**Two halves. One truth. Then you pay.**

Tessra stops supplier bank-detail-change fraud inside Jira Service Management. Built on Atlassian Forge with Rovo for Codegeist 2026.

▶ **[Watch the 2-minute demo](https://youtu.be/uxofXO8wTX0)**

## The problem
Business email compromise cost **$3.05B in 2025** ([FBI IC3 2025 Internet Crime Report](https://www.ic3.gov/AnnualReport/Reports/2025_IC3Report.pdf)). The classic move: an email that looks like it comes from a real supplier asks finance to pay the next invoice to a new bank account. The supplier is real. The invoice is real. Only the account changes, and the money goes to the scammer.

## What it does
- **Catch:** a new request in your finance service project is picked up automatically.
- **Check:** rules flag look-alike domains, new bank countries, pressure words, timing and recent contact changes. Verdict 🔴 / 🟡 / 🟢 with at most 3 reasons.
- **Call:** the card gives the number already on file and a short call script. Never a number from the request.
- **Approve:** a second person approves, never the requester or the caller (enforced on the server).
- **Prove:** one click saves a proof pack page in Confluence with the full audit trail.

Confirm a scam and the supplier is frozen. The **payment-run check** blocks any payment to a frozen supplier, an unknown supplier, a never-verified account or a change still on hold. Account numbers are **masked to the last 4 digits** everywhere.

| On hold | Check first | Matched | Proof pack |
|---|---|---|---|
| ![Tessra card: hold the money, the halves don't match](docs/img/card-hold.png) | ![Tessra card: check first, one quick call before anyone pays](docs/img/card-check.png) | ![Tessra card: matched, pay with confidence](docs/img/card-matched.png) | ![Proof pack page in Confluence](docs/img/proof-pack.png) |

## Rovo
- `rovo:agent` **Tessra**, which explains a flag in 2 sentences and gives the next safe step.
- 3 read-only actions: `get-risk-report`, `get-supplier-history`, `explain-flag`. Masked output; access checked as the asking user.
- `rovo:skill`: bank-change verification playbook.
- `rovo:mcp`: the same 3 actions as MCP tools.

Tessra works fully **without** Rovo. Rules decide; Rovo only explains.

## Built with
- Atlassian Forge, **Runs on Atlassian**: data never leaves Atlassian, no external services, no tracking.
- Trigger on issue created, Custom UI issue panel (React + Vite), UI Kit admin and payment-run pages.
- Jira, Jira Service Management and Confluence REST APIs; Forge KVS storage.
- TypeScript rules engine: pure functions, **139 tests** (Vitest).

## Architecture
```
JSM request (portal / email / demo)
        │ issue created
        ▼
 trigger ──► parse ──► rules engine ──► verdict + 3 reasons
                                            │
              label + internal comment ◄────┤
                                            ▼
                               Forge KVS: settings · suppliers · checks · audit
                                            ▲
 Tessra card (issue panel) ◄── resolvers ───┤
   call → approve → freeze / match ─────────┼──► Confluence: proof pack page
 Setup page · Payment run page (UI Kit) ────┤
 Rovo agent + actions + skill · rovo:mcp ───┘ (read-only)
```

## Install
Use the install link and follow the 5-minute setup in [docs/SUBMISSION.md](docs/SUBMISSION.md#judge-setup-about-5-minutes).

## Run locally
Needs Node 22 and the Forge CLI (`npm i -g @forge/cli`), logged in with `forge login`.
```bash
npm install && npm --prefix static/card install
npm run build:card
forge deploy -e development
forge install --site <your-site>.atlassian.net --product jira -e development
forge install --site <your-site>.atlassian.net --product confluence -e development
```
Tests:
```bash
npm test
```

## Privacy
Data stays in your Atlassian site. See the [privacy statement](https://gist.github.com/Veetor4x/aae0f6819a285a266e60d9b7dfecdc80).

## Roadmap
Payroll guard · supplier status link · JSM Assets for suppliers · ERP connectors.

## Credits
No third-party UI components. Fonts are system stacks; the pixel token is drawn in-app. Design notes: [docs/STYLE.md](docs/STYLE.md).

## License
[MIT](LICENSE)
