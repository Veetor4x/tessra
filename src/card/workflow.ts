// Card workflow: pure state machine + separation of duties (no I/O, unit-tested).
// The server is the only place these rules are enforced; the UI just mirrors them.
import type { Check } from '../types';

export type CardAction = { type: 'call'; outcome: 'confirmed' | 'denied' } | { type: 'approve' };

export class WorkflowError extends Error {}

/** Validates an untrusted payload from the browser. */
export function parseAction(input: unknown): CardAction {
  const a = (input ?? {}) as Record<string, unknown>;
  if (a.type === 'call' && (a.outcome === 'confirmed' || a.outcome === 'denied')) {
    return { type: 'call', outcome: a.outcome };
  }
  if (a.type === 'approve') return { type: 'approve' };
  throw new WorkflowError('Unknown action.');
}

/**
 * Applies one step. Separation of duties (skipped in Demo mode):
 * the caller is not the requester; the approver is neither the requester nor the caller.
 */
export function applyAction(check: Check, action: CardAction, actorId: string, demoMode: boolean, now: string): Check {
  const sod = !demoMode;
  if (action.type === 'call') {
    if (check.state !== 'held') throw new WorkflowError('The call for this request is already recorded.');
    if (sod && actorId === check.requesterId) {
      throw new WorkflowError('You raised this request, so someone else must make the call.');
    }
    return {
      ...check,
      state: action.outcome === 'confirmed' ? 'awaiting_approval' : 'scam',
      callerId: actorId,
      calledAt: now,
      updatedAt: now,
    };
  }
  if (check.state !== 'awaiting_approval') throw new WorkflowError('This request is not waiting for approval.');
  if (sod && actorId === check.callerId) throw new WorkflowError('You made the call, so someone else must approve.');
  if (sod && actorId === check.requesterId) throw new WorkflowError('You raised this request, so someone else must approve.');
  return { ...check, state: 'matched', approverId: actorId, approvedAt: now, updatedAt: now };
}

/** What the current user may do now (for the UI; the server re-checks). */
export function allowedActions(check: Check, actorId: string, demoMode: boolean): { call: boolean; approve: boolean; why: string | null } {
  try {
    applyAction(check, { type: 'call', outcome: 'confirmed' }, actorId, demoMode, '');
    return { call: true, approve: false, why: null };
  } catch (e) {
    if (check.state === 'held') return { call: false, approve: false, why: (e as Error).message };
  }
  try {
    applyAction(check, { type: 'approve' }, actorId, demoMode, '');
    return { call: false, approve: true, why: null };
  } catch (e) {
    return { call: false, approve: false, why: check.state === 'awaiting_approval' ? (e as Error).message : null };
  }
}

/** Short call script. Masked details only: the caller asks the supplier to read theirs back. */
export function callScript(supplierName: string, phoneOnFile: string, newLast4: string | null): string[] {
  return [
    `Call ${phoneOnFile || 'the number on file'}. This is the number we already had for ${supplierName}. Never use a number from the request.`,
    `Ask: "Did you ask us to change your bank details recently?"`,
    newLast4
      ? `Don't read out the new details. Ask them for the last 4 digits of the new account. They should say ${newLast4}.`
      : `Don't read out the new details. Ask them to confirm the new account themselves.`,
    `If they hesitate, or anything feels off, choose "They never asked for this".`,
  ];
}
