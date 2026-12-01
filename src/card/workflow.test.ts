import { describe, expect, it } from 'vitest';
import { allowedActions, applyAction, callScript, parseAction, WorkflowError } from './workflow';
import type { Check } from '../types';

const NOW = '2026-11-15T10:42:00.000Z';
const base: Check = {
  issueKey: 'FHD-1',
  supplierId: 'northwind-supplies',
  supplierName: 'Northwind Supplies',
  facts: { senderEmail: null, replyToEmail: null, newAccountLast4: '2874', newBankCountry: 'PL', newPhone: null },
  verdict: 'red',
  reasons: [],
  state: 'held',
  requesterId: 'sam',
  callerId: null,
  approverId: null,
  createdAt: NOW,
  updatedAt: NOW,
};
const call = (outcome: 'confirmed' | 'denied') => ({ type: 'call' as const, outcome });
const approve = { type: 'approve' as const };

describe('applyAction', () => {
  it('confirmed call → awaiting approval, records caller', () => {
    const c = applyAction(base, call('confirmed'), 'alex', false, NOW);
    expect(c).toMatchObject({ state: 'awaiting_approval', callerId: 'alex', calledAt: NOW });
  });
  it('denied call → scam', () => {
    expect(applyAction(base, call('denied'), 'alex', false, NOW).state).toBe('scam');
  });
  it('second person approves → matched', () => {
    const c = applyAction(applyAction(base, call('confirmed'), 'alex', false, NOW), approve, 'jordan', false, NOW);
    expect(c).toMatchObject({ state: 'matched', callerId: 'alex', approverId: 'jordan' });
  });

  describe('separation of duties', () => {
    const waiting = applyAction(base, call('confirmed'), 'alex', false, NOW);
    it('requester cannot call', () => {
      expect(() => applyAction(base, call('confirmed'), 'sam', false, NOW)).toThrow(/someone else must make the call/);
    });
    it('caller cannot approve', () => {
      expect(() => applyAction(waiting, approve, 'alex', false, NOW)).toThrow(/you made the call/i);
    });
    it('requester cannot approve', () => {
      expect(() => applyAction(waiting, approve, 'sam', false, NOW)).toThrow(/you raised this request/i);
    });
    it('Demo mode lets one person do everything', () => {
      const c = applyAction(applyAction(base, call('confirmed'), 'sam', true, NOW), approve, 'sam', true, NOW);
      expect(c.state).toBe('matched');
    });
  });

  it('rejects steps in the wrong state', () => {
    expect(() => applyAction(base, approve, 'jordan', false, NOW)).toThrow(WorkflowError);
    const scam = applyAction(base, call('denied'), 'alex', false, NOW);
    expect(() => applyAction(scam, call('confirmed'), 'alex', false, NOW)).toThrow(/already recorded/);
  });
});

describe('allowedActions', () => {
  it('explains why the requester cannot call', () => {
    expect(allowedActions(base, 'sam', false)).toEqual({ call: false, approve: false, why: 'You raised this request, so someone else must make the call.' });
  });
  it('offers approve to a second person', () => {
    const waiting = applyAction(base, call('confirmed'), 'alex', false, NOW);
    expect(allowedActions(waiting, 'jordan', false)).toEqual({ call: false, approve: true, why: null });
    expect(allowedActions(waiting, 'alex', false).why).toMatch(/you made the call/i);
  });
  it('offers nothing when finished', () => {
    expect(allowedActions({ ...base, state: 'matched' }, 'x', false)).toEqual({ call: false, approve: false, why: null });
  });
});

describe('parseAction', () => {
  it('accepts valid actions only', () => {
    expect(parseAction({ type: 'call', outcome: 'denied' })).toEqual({ type: 'call', outcome: 'denied' });
    expect(parseAction({ type: 'approve', extra: 1 })).toEqual({ type: 'approve' });
    expect(() => parseAction({ type: 'call', outcome: 'maybe' })).toThrow();
    expect(() => parseAction(null)).toThrow();
  });
});

describe('callScript', () => {
  it('uses the number on file and never reveals the new account', () => {
    const s = callScript('Northwind Supplies', '+1 202 555 0143', '2874');
    expect(s[0]).toContain('+1 202 555 0143');
    expect(s.join(' ')).toContain('should say 2874');
  });
});
