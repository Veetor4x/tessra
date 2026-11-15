import { describe, expect, it } from 'vitest';
import { CSV_HEADER, parseSuppliersCsv, splitCsvLine, supplierId } from './supplierCsv';

const TODAY = '2026-11-15';

describe('splitCsvLine', () => {
  it('handles quotes and escaped quotes', () => {
    expect(splitCsvLine('a, "b, c" ,"say ""hi"""')).toEqual(['a', 'b, c', 'say "hi"']);
  });
});

describe('supplierId', () => {
  it('slugs names', () => {
    expect(supplierId('  Northwind Supplies Ltd. ')).toBe('northwind-supplies-ltd');
  });
});

describe('parseSuppliersCsv', () => {
  it('parses a valid row and keeps only the last 4 of the IBAN', () => {
    const csv = `${CSV_HEADER}\nBrightline Logistics,brightline-logistics.example,gb,+44 20 7946 0958,Finance@brightline-logistics.example,GB82 WEST 1234 5698 7654 32,,2026-12-01,"12,750",gbp`;
    const { suppliers, errors } = parseSuppliersCsv(csv, TODAY);
    expect(errors).toEqual([]);
    expect(suppliers).toHaveLength(1);
    const s = suppliers[0];
    expect(s.id).toBe('brightline-logistics');
    expect(s.country).toBe('GB');
    expect(s.emailOnFile).toBe('finance@brightline-logistics.example');
    expect(s.bankHistory).toEqual([{ ibanLast4: '5432', country: 'GB', since: TODAY }]);
    expect(s.nextPaymentAmount).toBe(12750);
    expect(s.currency).toBe('GBP');
    expect(JSON.stringify(s)).not.toContain('WEST');
  });

  it('uses bank_country, then supplier country, for non-IBAN accounts', () => {
    const csv = 'name,domain,country,iban,bank_country\nA Co,a.example,US,000123456789,\nB Co,b.example,US,987654321,CA';
    const { suppliers } = parseSuppliersCsv(csv, TODAY);
    expect(suppliers.map((s) => s.bankHistory[0])).toEqual([
      { ibanLast4: '6789', country: 'US', since: TODAY },
      { ibanLast4: '4321', country: 'CA', since: TODAY },
    ]);
  });

  it('reports missing columns', () => {
    const { suppliers, errors } = parseSuppliersCsv('name,country\nA,US', TODAY);
    expect(suppliers).toEqual([]);
    expect(errors[0]).toMatch(/Missing column\(s\): domain, iban/);
  });

  it('reports bad rows by row number and keeps good ones', () => {
    const csv = 'name,domain,country,iban\nGood,good.example,DE,DE89370400440532013000\nBad,not a domain,DE,1234\n,x.example,DE,1234';
    const { suppliers, errors } = parseSuppliersCsv(csv, TODAY);
    expect(suppliers.map((s) => s.name)).toEqual(['Good']);
    expect(errors).toHaveLength(2);
    expect(errors[0]).toMatch(/^Row 3: .*valid email domain/);
    expect(errors[1]).toMatch(/^Row 4: name is required/);
  });

  it('handles empty files and BOM + CRLF', () => {
    expect(parseSuppliersCsv('', TODAY).errors).toEqual(['The file is empty.']);
    const csv = '﻿name,domain,country,iban\r\nA,a.example,FR,FR7630006000011234567890189\r\n';
    expect(parseSuppliersCsv(csv, TODAY).suppliers[0].bankHistory[0].country).toBe('FR');
  });
});
