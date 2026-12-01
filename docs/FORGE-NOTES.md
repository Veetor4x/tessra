# Forge notes (verified 2026-11-15 against developer.atlassian.com)

| Module | Confirmed name | Notes |
|---|---|---|
| Setup page | `jira:adminPage` | UI Kit via `render: native`. Needs `title`, `resource`, `resolver.function`. **No `useAsConfig`**: with it the page moves to `/jira/settings/apps/configure/{appId}/{envId}`, gets no sidebar entry, and only opens from a Configure button that the new "Connected apps" screen no longer shows. Without it: sidebar item under Apps, URL `/jira/settings/apps/{appId}/{envId}`. |
| Card | `jira:issuePanel` | Custom UI via `resource` → `static/card/build`. `title` + `icon` required. New issue view only. |
| Catch | `trigger` + event `avi:jira:created:issue` | Uses `function` + `events` (required). `filter` needs ≥1 of `appIsLicensed` / `ignoreSelf` / `expression`. Scope `read:jira-work`. Events can take up to 3 min. |
| Agent | `rovo:agent` | `name` ≤ 30 chars, `prompt` can be `resource:<key>;<path>`. `actions` = action keys, `skills` = rovo:skill keys. |
| Actions | `action` | `name`, `function`, `actionVerb` (GET), `description`, `inputs` map (`title`, `type`, `required`, `description`). 5 MB data limit. |
| Skill | `rovo:skill` (**Preview**) | `source.dir` → folder with `SKILL.md`; frontmatter `name` must equal folder name; `allowed-tools` must include every `dependencies.tools` key. |
| MCP | `rovo:mcp` (**Preview**) | Max one per app. `name` ≤ 30 chars, `tools` = action keys (≤ 50). External MCP clients are off by default (site/org admin must enable). |
| Runtime | `app.runtime.name: nodejs22.x` | `nodejs24.x` is now the recommended one; we stay on 22 per the brief. |

## Scopes
`storage:app`, `read:jira-work`, `write:jira-work`, `read:jira-user`, `read:servicedesk-request` (JSM), `read:confluence-space.summary`, `read:space:confluence` (v2 `GET /wiki/api/v2/spaces`), `write:confluence-content`, `read:chat:rovo` (lets customer-built agents use our actions).

## Learned while deploying (Nov 15)
- `icon: resource:card;tessra.svg` on `jira:issuePanel` passes lint and deploy.
- Function keys max 23 characters (`rovo-get-supplier-history` → `rovo-supplier-history`).
- `rovo:skill` lint wants SKILL.md to describe every tool in `dependencies.tools`.
- tsconfig must not set `noEmit` (Forge's ts-loader needs output). `npm run typecheck` passes `--noEmit` itself.
- The app has Confluence scopes, so it must be installed in both Jira and Confluence on the site.
- Adding a scope = major version; deploy with `--approve MAJOR_VERSION_RULE`, then `forge install --upgrade` per product.
- In a non-TTY shell, run `forge settings set usage-analytics false` once, and pass `--non-interactive`.
- UI Kit `FilePicker.onChange` gives `{ data, name, size, type }[]`; the resolver accepts base64 data URLs or plain text.

- Confluence v2 `GET /wiki/api/v2/spaces`: don't filter `type=global`. New spaces have types like `knowledge_base`, `collaboration` and `onboarding`.
- `forge logs -e development` only shows `console.*` output from our functions; an empty result means nothing was logged (no error was thrown).
- Confluence v2 `POST /wiki/api/v2/pages` needs granular `write:page:confluence` (checked in the official OpenAPI spec). Page URL = `_links.base` + `_links.webui`.
- Trigger `filter.ignoreSelf: true` also drops events from things the app did as the user (e.g. creating demo requests).
- `jira:issuePanel` `viewportSize` fixes the iframe height (inner scroll). Leave it out so the Custom UI panel resizes to its content.
- Rovo `action` handler: `(payload, context)`. Inputs are top-level in `payload`; `payload.context.jira.issueKey` is set when used from an issue. The user is `context.principal.accountId`. Inputs are model-extracted: never use them for authorization.
- Manifest strings (e.g. action `description`) max 255 characters.
- Jira `POST /rest/api/3/permissions/check` and `GET /rest/api/3/user/permission/search` need Administer Jira (or Administer Projects) to check ANOTHER user: asApp gets 403. In Rovo actions, read as the invoking user (`asUser`) instead.
- `@forge/bridge` `rovo.open({ type: 'forge', agentKey, agentName, prompt })` opens Rovo chat with our agent; Don't gate UI on `rovo.isEnabled()`: in the JSM issue view it did not return true although Rovo was on. Call `rovo.open` and handle the error.
- Custom UI: open links with `router.open(url)` (bridge), not `<a target=_blank>`. Wrap bridge calls (`router.open`, `rovo.open`) in a timeout: they can hang instead of rejecting.
- `forge site provision --non-interactive`: demo site with enterprise Jira, JSM, Confluence and Rovo; 90 days; one per developer; the name is assigned (ours: one-atlas-kepb). It can take over 15 minutes; re-run the command to see status. Docs don't promise Rovo is on by default.
- The Rovo agent tutorial: open **Chat** in the top menu, then Agent selector, then **Browse Agents**, find the agent, click **Enable**, then select it.
