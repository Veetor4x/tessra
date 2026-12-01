import { describe, expect, it } from 'vitest';
import { explainFacts, findSupplier, maskDeep, riskReport, supplierHistory, twoSentenceWhy } from './reports';
import { northwind } from '../rules/testData';
import type { Check } from '../types';

const check: Check = {
  issueKey: 'FHD-2',
  supplierId: 'northwind-supplies',
  supplierName: 'Northwind Supplies',
  facts: { senderEmail: 'a@northwind-suppiles.example', replyToEmail: null, newAccountLast4: '2874', newBankCountry: 'PL', newPhone: null },
  verdict: 'red',
  reasons: ["Sent from northwind-suppiles.example, which looks like northwind-supplies.example but isn't.", 'The new bank is in Poland (PL).'],
  state: 'held',
  requesterId: 'sam',
  callerId: null,
  approverId: null,
  createdAt: '2026-11-15T10:00:00.000Z',
  updatedAt: '2026-11-15T10:00:00.000Z',
};

describe('rovo reports', () => {
  it('twoSentenceWhy is exactly two sentences with the next step', () => {
    const s = twoSentenceWhy(check, northwind());
    expect(s).toBe(
      "Tessra flagged FHD-2 because: sent from northwind-suppiles.example, which looks like northwind-supplies.example but isn't. Call Northwind Supplies on +1 202 555 0143 (the number already on file, never one from the request) and ask if they really changed their bank details.",
    );
  });
  it('explains resolved states', () => {
    expect(twoSentenceWhy({ ...check, state: 'scam' }, northwind())).toMatch(/^Northwind Supplies said they never asked.*Report this request as fraud\.$/);
  });
  it('risk report is masked and complete', () => {
    const r = riskReport(check, northwind(), {});
    expect(r).toMatchObject({
      newAccount: '•••• 2874 (Poland (PL))',
      accountOnFile: '•••• 4821 (United States (US))',
      nextPayment: '$48,500 on 2026-11-17',
      calledBy: null,
    });
  });
  it('maskDeep masks account numbers anywhere', () => {
    expect(maskDeep({ a: ['IBAN PL61 1090 1014 0000 0712 1981 2874'], n: 5 })).toEqual({ a: ['IBAN •••• 2874'], n: 5 });
  });
  it('supplier history lists banks masked and recent requests', () => {
    const h = supplierHistory(northwind({ status: 'frozen' }), [check]);
    expect(h.status).toMatch(/^Frozen/);
    expect(h.bankHistory).toEqual([{ account: '•••• 4821', country: 'United States (US)', since: '2021-03-01' }]);
    expect(h.bankChangeRequests[0].issueKey).toBe('FHD-2');
  });
  it('explainFacts carries the 2-sentence answer', () => {
    expect(explainFacts(check, northwind()).answer).toBe(twoSentenceWhy(check, northwind()));
  });
  it('findSupplier matches loosely', () => {
    const list = [northwind()];
    expect(findSupplier('northwind', list)?.id).toBe('northwind-supplies');
    expect(findSupplier('NORTHWIND SUPPLIES', list)?.id).toBe('northwind-supplies');
    expect(findSupplier('Acme', list)).toBeNull();
    expect(findSupplier('  ', list)).toBeNull();
  });
});
