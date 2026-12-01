import type { Mode, Settings } from '../types';

// Pure input validation for the setup page (no I/O, unit-tested).
// Never trust what the browser sends: unknown fields are dropped, bad values rejected.

const KEY_RE = /^[A-Z][A-Z0-9_]{0,49}$/; // Jira project key
const SPACE_KEY_RE = /^[A-Za-z0-9~_-]{1,255}$/; // Confluence space key (personal spaces start with ~)
const ID_RE = /^\d{1,20}$/; // numeric ids (request type, space id)
const MODES: Mode[] = ['check', 'lockdown'];

export class InputError extends Error {}

function optional(value: unknown, re: RegExp, field: string): string | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'string' || !re.test(value)) throw new InputError(`Invalid ${field}.`);
  return value;
}

export function parseSettingsInput(input: unknown): Settings {
  if (!input || typeof input !== 'object') throw new InputError('Settings are missing.');
  const raw = input as Record<string, unknown>;
  const mode = raw.mode;
  if (!MODES.includes(mode as Mode)) throw new InputError('Invalid mode.');
  if (typeof raw.demoMode !== 'boolean') throw new InputError('Invalid demo mode.');

  const projectKey = optional(raw.projectKey, KEY_RE, 'project');
  return {
    projectKey,
    // A request type only makes sense with a project.
    requestTypeId: projectKey ? optional(raw.requestTypeId, ID_RE, 'request type') : null,
    confluenceSpaceKey: optional(raw.confluenceSpaceKey, SPACE_KEY_RE, 'Confluence space'),
    confluenceSpaceId: optional(raw.confluenceSpaceId, ID_RE, 'Confluence space id'),
    mode: mode as Mode,
    demoMode: raw.demoMode,
  };
}

/** Plain-English list of what changed, for the audit log. */
export function describeChanges(before: Settings, after: Settings): string {
  const fields: (keyof Settings)[] = ['projectKey', 'requestTypeId', 'confluenceSpaceKey', 'mode', 'demoMode'];
  const changes = fields
    .filter((f) => before[f] !== after[f])
    .map((f) => `${f}: ${String(before[f] ?? 'none')} → ${String(after[f] ?? 'none')}`);
  return changes.length ? changes.join('; ') : 'no changes';
}
