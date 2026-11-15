// MUST 2 (Catch + Check): a new request in the watched project → runCheck.
import { getSettings } from '../storage/settings';
import { getRequestTypeId } from '../atlassian/servicedesk';
import { runCheck } from './runCheck';
import type { Settings } from '../types';

interface IssueCreatedEvent {
  issue?: { key?: string; fields?: { project?: { key?: string } } };
}

/** Pure: is this request in the project (and request type) Tessra watches? */
export function isWatched(settings: Settings, projectKey: string | undefined, requestTypeId: string | null): boolean {
  if (!settings.projectKey || projectKey !== settings.projectKey) return false;
  return !settings.requestTypeId || requestTypeId === settings.requestTypeId;
}

export async function onRequestCreated(event: IssueCreatedEvent): Promise<void> {
  const issueKey = event.issue?.key;
  if (!issueKey) return;

  const settings = await getSettings();
  const eventProject = event.issue?.fields?.project?.key ?? issueKey.split('-')[0];
  if (!isWatched({ ...settings, requestTypeId: null }, eventProject, null)) return; // cheap check first
  const requestTypeId = settings.requestTypeId ? await getRequestTypeId(issueKey) : null;
  if (!isWatched(settings, eventProject, requestTypeId)) return;

  await runCheck(issueKey);
}
