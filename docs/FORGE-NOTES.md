# Forge notes (verified 2026-11-15 against developer.atlassian.com)

| Module | Confirmed name | Notes |
|---|---|---|
| Setup page | `jira:adminPage` | UI Kit via `render: native`. `useAsConfig: true` adds a "Configure" button in Manage apps. Needs `title`, `resource`, `resolver.function`. |
| Card | `jira:issuePanel` | Custom UI via `resource` → `static/card/build`. `title` + `icon` required. New issue view only. |
| Catch | `trigger` + event `avi:jira:created:issue` | Uses `function` + `events` (required). `filter` needs ≥1 of `appIsLicensed` / `ignoreSelf` / `expression`. Scope `read:jira-work`. Events can take up to 3 min. |
| Agent | `rovo:agent` | `name` ≤ 30 chars, `prompt` can be `resource:<key>;<path>`. `actions` = action keys, `skills` = rovo:skill keys. |
| Actions | `action` | `name`, `function`, `actionVerb` (GET), `description`, `inputs` map (`title`, `type`, `required`, `description`). 5 MB data limit. |
| Skill | `rovo:skill` (**Preview**) | `source.dir` → folder with `SKILL.md`; frontmatter `name` must equal folder name; `allowed-tools` must include every `dependencies.tools` key. |
| MCP | `rovo:mcp` (**Preview**) | Max one per app. `name` ≤ 30 chars, `tools` = action keys (≤ 50). External MCP clients are off by default (site/org admin must enable). |
| Runtime | `app.runtime.name: nodejs22.x` | `nodejs24.x` is now the recommended one; we stay on 22 per the brief. |

## Scopes
`storage:app`, `read:jira-work`, `write:jira-work`, `read:jira-user`, `read:servicedesk-request` (JSM), `read:confluence-space.summary`, `write:confluence-content`, `read:chat:rovo` (lets customer-built agents use our actions).

## Not yet checked
- Whether `icon: resource:card;tessra.svg` is accepted on `jira:issuePanel` (docs example uses a URL). `forge lint` will tell us once auth works.
