import api, { route } from '@forge/api';

// Confluence REST helpers (v2 API). asUser where possible.

export interface Space {
  id: string;
  key: string;
  name: string;
  type: string; // global, personal, knowledge_base, collaboration, onboarding, ...
}

const MAX_PAGES = 10; // 10 × 250 spaces is plenty for a setup dropdown

/**
 * All current spaces the user can see. No `type` filter on purpose: new spaces are
 * created as `knowledge_base` / `collaboration` / etc., and `type=global` hides them.
 * Team spaces first, personal spaces last.
 */
export async function listSpaces(): Promise<Space[]> {
  const spaces: Space[] = [];
  let cursor: string | null = null;
  for (let page = 0; page < MAX_PAGES; page++) {
    const path = cursor
      ? route`/wiki/api/v2/spaces?status=current&limit=250&cursor=${cursor}`
      : route`/wiki/api/v2/spaces?status=current&limit=250`;
    const res = await api.asUser().requestConfluence(path, { headers: { Accept: 'application/json' } });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Confluence returned ${res.status}: ${body.slice(0, 200)}`);
    }
    const body = (await res.json()) as {
      results: { id: string | number; key: string; name: string; type: string }[];
      _links?: { next?: string };
    };
    spaces.push(...body.results.map(({ id, key, name, type }) => ({ id: String(id), key, name, type })));
    const next = body._links?.next;
    cursor = next ? new URL(next, 'https://x').searchParams.get('cursor') : null;
    if (!cursor) break;
  }
  console.log(`listSpaces: ${spaces.length} space(s)`);
  return spaces.sort(
    (a, b) => Number(a.type === 'personal') - Number(b.type === 'personal') || a.name.localeCompare(b.name),
  );
}

/** Create a page (storage format) as the current user. Returns its web URL. */
export async function createPage(spaceId: string, title: string, storageBody: string): Promise<string> {
  const res = await api.asUser().requestConfluence(route`/wiki/api/v2/pages`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ spaceId, status: 'current', title, body: { representation: 'storage', value: storageBody } }),
  });
  if (res.status === 403) {
    throw new Error("You don't have permission to add pages in the proof pack space. Ask a Confluence admin, or pick another space in Tessra setup.");
  }
  if (!res.ok) throw new Error(`Confluence returned ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const page = (await res.json()) as { _links?: { base?: string; webui?: string } };
  return `${page._links?.base ?? ''}${page._links?.webui ?? ''}`;
}
