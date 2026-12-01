import { describe, expect, it } from 'vitest';
import { checkPayments, demoPaymentCsv, parsePayments, summarize } from './paymentRun';
import { northwind } from '../rules/testData';
import { demoSuppliers } from '../demo/seed';
import type { Check } from '../types';

const held = (over: Partial<Check> = {}): Check => ({
  issueKey: 'FHD-3', supplierId: 'brightline-logistics', supplierName: 'Brightline Logistics',
  facts: { senderEmail: null, replyToEmail: null, newAccountLast4: '5555', newBankCountry: 'GB', newPhone: null },
  verdict: 'amber', reasons: [], state: 'held', requesterId: null, callerId: null, approverId: null,
  createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z', ...over,
});

describe('parsePayments', () => {
  it('reads rows, keeps last 4 + IBAN country only', () => {
    const { rows, errors } = parsePayments('supplier,iban,amount,currency\nNorthwind Supplies,"PL61 1090 1014 0000 0712 1981 2874","48,500",usd');
    expect(errors).toEqual([]);
    expect(rows[0]).toEqual({ row: 2, supplierName: 'Northwind Supplies', last4: '2874', country: 'PL', amount: 48500, currency: 'USD' });
  });
  it('reports bad rows and missing columns', () => {
    expect(parsePayments('supplier,amount\nA,1').errors[0]).toMatch(/Missing column\(s\): iban/);
    const r = parsePayments('supplier,iban,amount\nA,12345678,-5\n,12345678,5');
    expect(r.rows).toEqual([]);
    expect(r.errors).toEqual(['Row 2: amount must be a positive number.', 'Row 3: supplier is missing.']);
  });
});

describe('checkPayments + summarize', () => {
  const suppliers = [northwind({ status: 'frozen' }), ...demoSuppliers(new Date('2026-12-01')).filter((s) => s.id !== 'northwind-supplies')];

  it('blocks frozen, unknown, unverified and on-hold; passes verified', () => {
    const { rows } = parsePayments(demoPaymentCsv());
    const results = checkPayments(rows, suppliers, [held()]);
    expect(results.map((r) => [r.supplierName, r.status, r.reason])).toEqual([
      ['Northwind Supplies', 'blocked', 'supplier frozen after a scam attempt'],
      ['Northwind Supplies', 'blocked', 'supplier frozen after a scam attempt'],
      ['Brightline Logistics', 'blocked', 'bank change still on hold (FHD-3)'],
      ['Acme Parts', 'blocked', 'unknown supplier'],
    ]);
  });

  it('a verified account passes; a new unverified one is blocked', () => {
    const active = [northwind()];
    const { rows } = parsePayments('supplier,iban,amount,currency\nNorthwind Supplies,0000 1111 4821,100,USD\nNorthwind Supplies,PL61 1090 1014 0000 0712 1981 2874,200,USD');
    const r = checkPayments(rows, active, []);
    expect(r.map((x) => x.reason)).toEqual(['verified account', 'account never verified']);
  });

  it('headline in big tight numbers, per currency', () => {
    const { rows } = parsePayments(demoPaymentCsv());
    const s = summarize(checkPayments(rows, suppliers, [held()]));
    expect(s.headline).toBe('4 payments blocked · $58,300 + £12,750 + €3,150 protected');
    expect(summarize([]).headline).toBe('0 payments checked · all clear');
  });
});
