import { describe, expect, it } from 'vitest';
import { demoRequests, demoSuppliers } from './seed';
import { matchSupplier, parseRequest } from '../rules/parse';
import { checkRequest } from '../rules/engine';

// The demo requests must produce the verdicts the demo script promises.
describe('demo requests', () => {
  const today = '2026-11-15';
  const suppliers = demoSuppliers(new Date(`${today}T09:00:00Z`));
  const [scam, legit] = demoRequests().map((r) => {
    const f = parseRequest(`${r.summary}\n${r.description}`);
    const s = matchSupplier(f, suppliers);
    return { supplier: s?.id, ...checkRequest(f, s, today) };
  });

  it('Northwind → red with 3 reasons', () => {
    expect(scam.supplier).toBe('northwind-supplies');
    expect(scam.verdict).toBe('red');
    expect(scam.reasons).toHaveLength(3);
  });
  it('Brightline → amber, callback only', () => {
    expect(legit).toEqual({
      supplier: 'brightline-logistics',
      verdict: 'amber',
      reasons: ['New bank account ending 5555. Call Brightline Logistics on the number on file to confirm.'],
    });
  });
});
