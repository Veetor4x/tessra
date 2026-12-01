import api, { route, type APIResponse } from '@forge/api';

// Jira REST helpers. The trigger has no user, so these run asApp.

export interface IssueBasics {
  key: string;
  projectKey: string;
  summary: string;
  description: string; // plain text / wiki markup (REST v2)
  reporterId: string | null;
  reporterEmail: string | null; // often hidden by privacy settings
}

async function ok(res: APIResponse, what: string): Promise<void> {
  if (!res.ok) throw new Error(`${what} failed: ${res.status} ${(await res.text()).slice(0, 200)}`);
}

export async function getIssue(issueKey: string): Promise<IssueBasics> {
  const res = await api
    .asApp()
    .requestJira(route`/rest/api/2/issue/${issueKey}?fields=summary,description,project,reporter`, {
      headers: { Accept: 'application/json' },
    });
  await ok(res, 'Read issue');
  const body = (await res.json()) as {
    key: string;
    fields: {
      summary?: string;
      description?: string | null;
      project: { key: string };
      reporter?: { accountId?: string; emailAddress?: string } | null;
    };
  };
  return {
    key: body.key,
    projectKey: body.fields.project.key,
    summary: body.fields.summary ?? '',
    description: body.fields.description ?? '',
    reporterId: body.fields.reporter?.accountId ?? null,
    reporterEmail: body.fields.reporter?.emailAddress ?? null,
  };
}

export async function addLabel(issueKey: string, label: string): Promise<void> {
  const res = await api.asApp().requestJira(route`/rest/api/2/issue/${issueKey}`, {
    method: 'PUT',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ update: { labels: [{ add: label }] } }),
  });
  await ok(res, 'Add label');
}

/**
 * Internal comment (agents only). In JSM a plain REST comment is PUBLIC, so the
 * customer (who may be the scammer) would see it. `sd.public.comment` internal=true hides it.
 */
export async function addInternalComment(issueKey: string, body: string): Promise<void> {
  const res = await api.asApp().requestJira(route`/rest/api/2/issue/${issueKey}/comment`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ body, properties: [{ key: 'sd.public.comment', value: { internal: true } }] }),
  });
  await ok(res, 'Add comment');
}

export async function removeLabel(issueKey: string, label: string): Promise<void> {
  const res = await api.asApp().requestJira(route`/rest/api/2/issue/${issueKey}`, {
    method: 'PUT',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ update: { labels: [{ remove: label }] } }),
  });
  await ok(res, 'Remove label');
}

/** accountId → display name. Unknown users are left out. */
export async function getUserNames(accountIds: string[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  await Promise.all(
    [...new Set(accountIds)].map(async (id) => {
      const res = await api.asApp().requestJira(route`/rest/api/3/user?accountId=${id}`, {
        headers: { Accept: 'application/json' },
      });
      if (res.ok) out[id] = ((await res.json()) as { displayName: string }).displayName;
    }),
  );
  return out;
}

export type Access = 'yes' | 'no' | 'needs_consent';

/**
 * Can the CURRENT user (the person talking to Rovo) see this issue or project?
 * Read as that user, so Jira applies their real permissions. (Checking another user's
 * permissions as the app needs Administer Jira: it returned 403.) Fails closed.
 */
export async function userCanSee(target: { issueKey?: string; projectKey?: string }): Promise<Access> {
  try {
    const res = target.issueKey
      ? await api.asUser().requestJira(route`/rest/api/3/issue/${target.issueKey}?fields=summary`, {
          headers: { Accept: 'application/json' },
        })
      : target.projectKey
        ? await api.asUser().requestJira(route`/rest/api/3/project/${target.projectKey}`, {
            headers: { Accept: 'application/json' },
          })
        : null;
    if (!res) return 'no';
    if (!res.ok) console.info(`Access check as user returned ${res.status}`);
    return res.ok ? 'yes' : 'no';
  } catch (e) {
    // The user has not yet allowed Tessra to act as them (Forge "Allow access" consent).
    const name = (e as { name?: string; code?: string })?.name ?? '';
    const text = `${name} ${(e as Error)?.message ?? ''}`;
    if (/NEEDS_AUTHENTICATION|NeedsAuthentication|consent|authenticat/i.test(text)) {
      console.info('Access check as user needs consent', text.slice(0, 200));
      return 'needs_consent';
    }
    console.error('Access check as user failed', e);
    return 'no';
  }
}

/** A user's time zone from their Atlassian profile (e.g. "Africa/Lagos"); null if hidden. */
export async function getUserTimeZone(accountId: string): Promise<string | null> {
  try {
    const res = await api.asApp().requestJira(route`/rest/api/3/user?accountId=${accountId}`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    return ((await res.json()) as { timeZone?: string }).timeZone ?? null;
  } catch {
    return null;
  }
}
