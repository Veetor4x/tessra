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
