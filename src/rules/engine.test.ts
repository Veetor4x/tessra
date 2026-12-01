import { describe, expect, it } from 'vitest';
import { checkRequest, combine } from './engine';
import { matchSupplier, parseRequest } from './parse';
import { demoSuppliers } from '../demo/seed';
import { facts, northwind, TODAY } from './testData';

describe('combine', () => {
  it('returns green with no results', () => {
    expect(combine([])).toEqual({ verdict: 'green', reasons: [] });
  });
  it('worst verdict wins, red reasons first, max 3, no duplicates', () => {
    const out = combine([
      { verdict: 'amber', reasons: ['a', 'b'] },
      { verdict: 'red', reasons: ['c', 'd'] },
      { verdict: 'green', reasons: ['c'] },
    ]);
    expect(out).toEqual({ verdict: 'red', reasons: ['c', 'd', 'a'] });
  });
});

describe('checkRequest', () => {
  it('is amber when no supplier matches', () => {
    expect(checkRequest(facts(), null, TODAY).verdict).toBe('amber');
  });
  it('is red for a frozen supplier', () => {
    expect(checkRequest(facts(), northwind({ status: 'frozen' }), TODAY).verdict).toBe('red');
  });
  it('is at least amber for any bank change', () => {
    const r = checkRequest(facts({ newAccountLast4: '1234', newBankCountry: 'US' }), northwind({
        nextPaymentDate: null,
        bankHistory: [
          { ibanLast4: '1111', country: 'US', since: '2019-01-01' },
          { ibanLast4: '4821', country: 'US', since: '2024-01-01' },
        ],
      }), TODAY);
    expect(r).toEqual({ verdict: 'amber', reasons: ['New bank account ending 1234. Call Northwind Supplies on the number on file to confirm.'] });
  });
});

// The two demo stories, end to end through parse → match → check.
describe('demo scenarios', () => {
  const suppliers = demoSuppliers(new Date(`${TODAY}T09:00:00Z`));

  it('Northwind scam → red with 3 clear reasons', () => {
    const text = `Bank details update - Northwind Supplies
From: Accounts <accounts@northwind-suppiles.example>
Reply-To: northwind.finance@mailbox.example

Hi, urgent: our bank has changed. Please pay the next invoice to our new account today.
IBAN: PL61 1090 1014 0000 0712 1981 2874
SWIFT: WBKPPLPP
This is confidential, keep this between us while we finish the audit.`;
    const f = parseRequest(text);
    expect(f.newAccountLast4).toBe('2874');
    expect(f.newBankCountry).toBe('PL');
    expect(JSON.stringify(f)).not.toMatch(/1090 1014|10901014/); // only the raw text holds the full number
    const supplier = matchSupplier(f, suppliers);
    expect(supplier?.id).toBe('northwind-supplies');
    expect(f.text).toContain('IBAN: •••• 2874');
    const full = checkRequest(f, supplier, TODAY);
    expect(full.verdict).toBe('red');
    expect(full.reasons).toHaveLength(3);
    expect(full.reasons[0]).toContain('looks like northwind-supplies.example');
    expect(full.reasons.join(' ')).toMatch(/Poland/);
  });

  it('Brightline legit change → amber, one callback', () => {
    const text = `New bank details for Brightline Logistics
From: finance@brightline-logistics.example

We moved our account to a new bank. From next month please pay:
IBAN: GB33 BUKB 2020 1555 5555 55
Thanks, Brightline finance team`;
    const f = parseRequest(text);
    const supplier = matchSupplier(f, suppliers);
    expect(supplier?.id).toBe('brightline-logistics');
    const r = checkRequest(f, supplier, TODAY);
    expect(r).toEqual({
      verdict: 'amber',
      reasons: ['New bank account ending 5555. Call Brightline Logistics on the number on file to confirm.'],
    });
  });
});
