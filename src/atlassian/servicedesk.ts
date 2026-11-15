import api, { route, type APIResponse } from '@forge/api';

// JSM REST helpers. asUser: the admin only sees what they are allowed to see.

export interface ServiceDesk {
  id: string;
  projectKey: string;
  projectName: string;
}

export interface RequestType {
  id: string;
  name: string;
}

async function getJson<T>(res: APIResponse): Promise<T> {
  if (!res.ok) throw new Error(`Jira Service Management returned ${res.status}.`);
  return (await res.json()) as T;
}

export async function listServiceDesks(): Promise<ServiceDesk[]> {
  const res = await api.asUser().requestJira(route`/rest/servicedeskapi/servicedesk?limit=100`, {
    headers: { Accept: 'application/json' },
  });
  const body = await getJson<{ values: ServiceDesk[] }>(res);
  return body.values.map(({ id, projectKey, projectName }) => ({ id, projectKey, projectName }));
}

export async function listRequestTypes(serviceDeskId: string): Promise<RequestType[]> {
  const res = await api
    .asUser()
    .requestJira(route`/rest/servicedeskapi/servicedesk/${serviceDeskId}/requesttype?limit=100`, {
      headers: { Accept: 'application/json' },
    });
  const body = await getJson<{ values: RequestType[] }>(res);
  return body.values.map(({ id, name }) => ({ id, name }));
}

/** The JSM request type of an issue (null if it isn't a JSM request). asApp: used by the trigger. */
export async function getRequestTypeId(issueKey: string): Promise<string | null> {
  const res = await api.asApp().requestJira(route`/rest/servicedeskapi/request/${issueKey}`, {
    headers: { Accept: 'application/json' },
  });
  if (res.status === 404) return null;
  const body = await getJson<{ requestTypeId?: string }>(res);
  return body.requestTypeId ?? null;
}
