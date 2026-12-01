import { kvs } from '@forge/kvs';
import type { Settings } from '../types';

const KEY = 'settings';

export const DEFAULT_SETTINGS: Settings = {
  projectKey: null,
  requestTypeId: null,
  confluenceSpaceKey: null,
  confluenceSpaceId: null,
  mode: 'check',
  demoMode: false,
};

export async function getSettings(): Promise<Settings> {
  const saved = (await kvs.get<Settings>(KEY)) ?? {};
  return { ...DEFAULT_SETTINGS, ...saved };
}

export async function saveSettings(settings: Settings): Promise<void> {
  await kvs.set(KEY, settings);
}
