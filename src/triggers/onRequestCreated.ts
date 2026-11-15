// MUST 2 (Catch + Check). Skeleton: logs the event only. Built Nov 20-24.
interface IssueCreatedEvent {
  issue?: { key?: string };
}

export async function onRequestCreated(event: IssueCreatedEvent): Promise<void> {
  console.log('Tessra: issue created', event.issue?.key ?? '(no key)');
}
