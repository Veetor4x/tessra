# Tessra style: "proof print"

Locked design. Follow it everywhere (card, setup page, payment run page, proof pack, landing page).

**Rule #1: simple, calm, professional.** Short copy. One clear next action per screen. No clutter.
Long text only where it matters (reasons, call script).

## Palette (only these)
| Token | Hex | Use |
|---|---|---|
| paper | `#F6F2E9` | card / page background |
| ink | `#0E1238` | text, borders, secondary buttons |
| blue | `#2B3BFF` | primary action, highlights, links |
| red | `#E0442E` | danger only: "on hold" / "scam" badge, strike-throughs, the seam between halves |
| green | `#2E7D32` | matched state only |
| muted | `#444441` | muted text |
| grid | `#D9D4C7` | grid lines (dashed) |

Dark mode (Jira dark theme): paper → dark ink surface, ink → paper text. Keep blue / red / green, except: headline second half and links use lighter blue `#8C97FF` (dark mode only) for contrast. Primary buttons stay `#2B3BFF`.

## Type
- Headlines: system sans, weight 500, letter-spacing `-0.04em`, **lowercase**.
- Labels, reasons, evidence, timestamps: monospace, 11–12px.
- No serif. No CDN fonts (system stacks or bundled locally).

## Shapes
- Square corners (radius 0–2px). 1px ink borders.
- No shadows, no glow, no gradients inside Jira.

## Tessra card (Jira issue panel)
- Top row: `tessra` wordmark + state badge (mono, filled): **on hold** (red) · **checking** (blue) · **matched** (green) · **scam stopped** (red).
- Pixel token: two halves with a red seam. 🔴 halves drift apart; 🟢 halves snap together with a small overshoot (~400ms). Respect `prefers-reduced-motion`.
- Headline: one line, e.g. "hold the money. *the halves don't match.*" (second sentence in blue).
- Reasons: mono lines starting with "—", max 3.
- ONE primary button (blue). Secondary actions: ink outline. Details (call script, account, activity) collapsed by default.
- Times in the viewer's local time, short ("10:42").
- No "Tessra:" prefix in comments.

## Setup page + payment run page
- Same palette and type. Numbered steps: 1. where to watch, 2. proof packs, 3. strictness, 4. suppliers.
- Payment run summary in big tight numbers: "2 payments blocked · $61,250 protected".
- UI Kit limits: Forge UI Kit cannot take custom CSS colors or fonts. Use its tokens closest to the palette (Lozenge/Badge appearances, Heading, Text), lowercase headings, short copy, numbered steps.

## Proof pack (Confluence)
- Clean and plain: tagline line at top, title, summary table, reasons, audit trail. Mono-style timestamps (`<code>`) where Confluence allows.

## Landing page (later, separate Next.js + Tailwind on Vercel, NOT inside the Forge app)
- Hero on paper with dashed grid: pixel token (left), "forward the email." / "keep the money." (blue), one-line sub, two buttons (install for jira, watch the demo).
- Navy band: evidence block (highlighted look-alike domain) + forwarded email quote with "today" struck in red.
- Light-touch effects (number ticker, dot/retro grid, typing, text reveal, pixel buttons). Check each component's license; credit in README.
- Sections: hero, how it works (catch → check → call → approve → proof), built on Forge/Rovo, footer. Nothing else.
