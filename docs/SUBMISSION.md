# Tessra: submission notes

Devpost text is filled in later. This file keeps what judges need to install and test Tessra.

## Install link (production)
**TODO: paste the installation link from the developer console (Tessra → Distribution).**

Verified Dec 1, 2026 on a fresh site (`tesssra-dev.atlassian.net`): Jira and Confluence both report "Installation successful".

## Judge setup (about 5 minutes)
1. Open the install link as a **site admin**. Install into **Jira**, then open the link again and install into **Confluence**.
   - If the Jira install fails on the first try, click **Install** again.
2. In Jira, create a service project from the **Finance service management** template (any name, e.g. key `FHD`).
3. In Confluence, create a space for proof packs (any name, e.g. key `FIN`).
4. Jira ⚙ → **Apps** → **Tessra setup**: click **Allow access**, pick the project and the space, **Save settings**, then **Load demo data**.
5. Open the Northwind request → **Tessra** panel → "they never asked" → see "nice catch". Open the Brightline request → "they confirmed it" → approve → "matched" → **get the proof pack**.
6. Optional: Jira → **Apps** → **Tessra payment run** → **Try demo payments**.
7. Optional (sites with Rovo Chat): **Chat** → agent selector → **Browse agents** → enable **Tessra** → ask "Why was this request flagged?".

Tessra works fully without Rovo. Rovo only explains.

## Links
- Privacy: `PRIVACY.md` (also published as a public gist)
- Code: https://github.com/Veetor4x/tessra (public at submission)
