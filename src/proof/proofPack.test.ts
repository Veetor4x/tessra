import { describe, expect, it } from 'vitest';
import { proofBody, proofTitle, type ProofInput } from './proofPack';
import { northwind } from '../rules/testData';
import type { Check } from '../types';

const NOW = '2026-11-15T11:10:00.000Z';
const check: Check = {
  issueKey: 'FHD-2',
  supplierId: 'northwind-supplies',
  supplierName: 'Northwind Supplies',
  facts: { senderEmail: 'a@northwind-suppiles.example', replyToEmail: 'x@mailbox.example', newAccountLast4: '2874', newBankCountry: 'PL', newPhone: null },
  verdict: 'red',
  reasons: ['Sent from northwind-suppiles.example, which looks like <b>it</b>.'],
  state: 'scam',
  requesterId: 'sam',
  callerId: 'alex',
  approverId: null,
  calledAt: '2026-11-15T10:42:00.000Z',
  approvedAt: null,
  createdAt: '2026-11-15T10:00:00.000Z',
  updatedAt: NOW,
};
const input: ProofInput = {
  check,
  supplier: northwind(),
  audit: [
    { actorId: 'alex', action: 'call.recorded', detail: 'call: denied', at: '2026-11-15T10:42:00.000Z' },
    { actorId: 'tessra', action: 'check.created', detail: 'red: IBAN PL61 1090 1014 0000 0712 1981 2874', at: '2026-11-15T10:00:00.000Z' },
  ],
  names: { sam: 'Sam', alex: 'Alex' },
  createdBy: 'Alex',
  issueUrl: 'https://site.example/browse/FHD-2',
  demoMode: false,
  now: NOW,
};

describe('proof pack', () => {
  const body = proofBody(input);

  it('has a unique, readable title', () => {
    expect(proofTitle(check, NOW)).toBe('Tessra proof pack: FHD-2 Northwind Supplies (Scam stopped) 2026-11-15 11:10 UTC');
  });
  it('shows the outcome, people and masked accounts', () => {
    expect(body).toContain('Scam stopped');
    expect(body).toContain('•••• 2874 Poland (PL)');
    expect(body).toContain('•••• 4821 United States (US)');
    expect(body).toContain('<td>Alex · <code>2026-11-15 10:42 UTC</code></td>');
    expect(body).toContain('Not needed (scam)');
    expect(body).toContain('<a href="https://site.example/browse/FHD-2">FHD-2</a>');
  });
  it('never leaks a full account number, even from audit details', () => {
    expect(body).not.toMatch(/1090|PL61/);
    expect(body).toContain('IBAN •••• 2874');
  });
  it('escapes HTML from request data', () => {
    expect(body).toContain('&lt;b&gt;it&lt;/b&gt;');
    expect(body).not.toContain('<b>it</b>');
  });
  it('lists the audit trail oldest first', () => {
    expect(body.indexOf('check.created')).toBeLessThan(body.indexOf('call.recorded'));
  });
  it("uses the creator's local time with UTC when known", () => {
    const local = proofBody({ ...input, timeZone: 'Africa/Lagos' });
    expect(local).toContain('<td>Alex · <code>2026-11-15 11:42 WAT (10:42 UTC)</code></td>');
    expect(proofTitle(check, NOW, 'Africa/Lagos')).toBe('Tessra proof pack: FHD-2 Northwind Supplies (Scam stopped) 2026-11-15 12:10 WAT (11:10 UTC)');
  });
});
