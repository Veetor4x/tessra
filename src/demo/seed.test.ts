import { describe, expect, it } from 'vitest';
import { demoSuppliers } from './seed';

describe('demoSuppliers', () => {
  const today = new Date('2026-11-15T09:00:00Z');
  const suppliers = demoSuppliers(today);

  it('has the Northwind scam case due in 2 days for USD 48,500', () => {
    const n = suppliers.find((s) => s.id === 'northwind-supplies')!;
    expect(n.nextPaymentDate).toBe('2026-11-17');
    expect(n.nextPaymentAmount).toBe(48500);
    expect(n.currency).toBe('USD');
  });

  it('uses only fake .example domains and last-4 bank details', () => {
    for (const s of suppliers) {
      expect(s.domain.endsWith('.example')).toBe(true);
      for (const b of s.bankHistory) expect(b.ibanLast4).toMatch(/^[A-Z0-9]{4}$/);
    }
  });
});
