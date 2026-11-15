import api, { route } from '@forge/api';

// Confluence REST helpers (v2 API). asUser where possible.

export interface Space {
  id: string;
  key: string;
  name: string;
}

export async function listSpaces(): Promise<Space[]> {
  const res = await api
    .asUser()
    .requestConfluence(route`/wiki/api/v2/spaces?type=global&status=current&limit=250`, {
      headers: { Accept: 'application/json' },
    });
  if (!res.ok) throw new Error(`Confluence returned ${res.status}.`);
  const body = (await res.json()) as { results: Space[] };
  return body.results
    .map(({ id, key, name }) => ({ id: String(id), key, name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
