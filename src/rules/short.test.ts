import { describe, expect, it } from 'vitest';
import { shortReason, SHORT_MAX } from './short';
import { checkRequest } from './engine';
import { matchSupplier, parseRequest } from './parse';
import { demoRequests, demoSuppliers } from '../demo/seed';

describe('shortReason', () => {
  it.each([
    ["Sent from northwind-suppiles.example, which looks like northwind-supplies.example but isn't.", 'look-alike domain: northwind-suppiles.example'],
    ['Replies go to mailbox.example, not to northwind-supplies.example.', 'replies go to mailbox.example'],
    ['The new bank is in Poland (PL), but Northwind Supplies is based in United States (US).', 'new bank in poland · supplier in us'],
    ['The new bank is in Poland (PL), but Acme is based in Germany (DE) (past banks: France (FR)).', 'new bank in poland · supplier in de'],
    ['Asks for secrecy: "confidential", "keep this between us".', 'secrecy: "confidential", "keep this between us"'],
    ['Uses pressure words: "urgent", "today".', 'pressure: "urgent", "today"'],
    ['Arrived 2 days before the $48,500 payment.', '2 days before the $48,500 payment'],
    ["Northwind Supplies's phone or email on file changed 3 day(s) ago. Don't trust the new number; check it first.", 'contact details changed 3 days ago'],
    ['New bank account ending 5555. Call Brightline Logistics on the number on file to confirm.', 'new account •••• 5555'],
    ['Northwind Supplies has used the same bank since 2021 and never changed it.', 'same bank since 2021'],
    ["Couldn't match this request to a known supplier. Find out who really sent it.", 'unknown supplier'],
  ])('%s', (full, short) => expect(shortReason(full)).toBe(short));

  it('cuts unknown sentences', () => {
    const s = shortReason('Something completely new that Tessra did not expect to ever say in a reason.');
    expect(s.length).toBeLessThanOrEqual(SHORT_MAX);
    expect(s.endsWith('…')).toBe(true);
  });

  it('every demo reason gets a dedicated short form', () => {
    const today = '2026-12-01';
    const suppliers = demoSuppliers(new Date(`${today}T09:00:00Z`));
    for (const r of demoRequests()) {
      const f = parseRequest(`${r.summary}\n${r.description}`);
      for (const reason of checkRequest(f, matchSupplier(f, suppliers), today).reasons) {
        expect(shortReason(reason).endsWith('…')).toBe(false);
      }
    }
  });
});
