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

/**
 * Can this user browse the issue (or project)? Asked as the app via Jira's bulk permission
 * check, so it works where no user token exists (Rovo actions). Fails closed.
 */
export async function canBrowse(accountId: string, target: { issueKey?: string; projectKey?: string }): Promise<boolean> {
  try {
    let body: object;
    if (target.issueKey) {
      const res = await api.asApp().requestJira(route`/rest/api/2/issue/${target.issueKey}?fields=project`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) return false;
      const issue = (await res.json()) as { id: string };
      body = { accountId, projectPermissions: [{ permissions: ['BROWSE_PROJECTS'], issues: [Number(issue.id)] }] };
    } else if (target.projectKey) {
      const res = await api.asApp().requestJira(route`/rest/api/3/project/${target.projectKey}`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) return false;
      const project = (await res.json()) as { id: string };
      body = { accountId, projectPermissions: [{ permissions: ['BROWSE_PROJECTS'], projects: [Number(project.id)] }] };
    } else {
      return false;
    }
    const res = await api.asApp().requestJira(route`/rest/api/3/permissions/check`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      console.error(`Permission check returned ${res.status}`);
      return false;
    }
    const out = (await res.json()) as { projectPermissions?: { issues?: number[]; projects?: number[] }[] };
    const granted = out.projectPermissions?.[0];
    return Boolean(granted && ((granted.issues?.length ?? 0) > 0 || (granted.projects?.length ?? 0) > 0));
  } catch (e) {
    console.error('Permission check failed', e);
    return false;
  }
}
