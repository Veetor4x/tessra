import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Check } from '../types';
import { northwind } from '../rules/testData';
import { explainFlag, getRiskReport, getSupplierHistory } from './actions';

const access = vi.fn();
vi.mock('../atlassian/jira', () => ({ userCanSee: (...a: unknown[]) => access(...a), getUserNames: async () => ({}) }));
vi.mock('../storage/checks', () => ({ getCheck: async (k: string) => (k === 'FHD-1' ? check : undefined) }));
vi.mock('../storage/suppliers', () => ({ getSupplier: async () => northwind(), listSuppliers: async () => [northwind()] }));
vi.mock('../storage/settings', () => ({ getSettings: async () => ({ projectKey: 'FHD' }) }));
vi.mock('../storage/checksList', () => ({ listChecksForSupplier: async () => [] }));

const check: Check = {
  issueKey: 'FHD-1', supplierId: 'northwind-supplies', supplierName: 'Northwind Supplies',
  facts: { senderEmail: null, replyToEmail: null, newAccountLast4: '2874', newBankCountry: 'PL', newPhone: null },
  verdict: 'red', reasons: ['Sent from a look-alike domain.'], state: 'held',
  requesterId: 'u', callerId: null, approverId: null, createdAt: '2026-12-01T08:00:00Z', updatedAt: '2026-12-01T08:00:00Z',
};
const ctx = { principal: { accountId: 'u1' } };

describe('rovo actions access', () => {
  beforeEach(() => access.mockReset());

  it('answers when the user can see the issue (key from Rovo context)', async () => {
    access.mockResolvedValue('yes');
    const r = await explainFlag({ context: { jira: { issueKey: 'FHD-1' } } }, ctx);
    expect(r).toMatchObject({ ok: true, issueKey: 'FHD-1' });
    expect(access).toHaveBeenCalledWith({ issueKey: 'FHD-1' });
  });
  it('refuses when the user cannot see it', async () => {
    access.mockResolvedValue('no');
    expect(await getRiskReport({ issueKey: 'FHD-1' }, ctx)).toEqual({ ok: false, message: "I can't find FHD-1, or you don't have access to it." });
  });
  it('asks for consent when needed', async () => {
    access.mockResolvedValue('needs_consent');
    expect((await getRiskReport({ issueKey: 'fhd-1' }, ctx) as { message: string }).message).toMatch(/Allow access/);
  });
  it('refuses with no principal, without checking', async () => {
    expect(await explainFlag({ issueKey: 'FHD-1' }, {})).toMatchObject({ ok: false });
    expect(access).not.toHaveBeenCalled();
  });
  it('rejects bad issue keys', async () => {
    expect(await explainFlag({ issueKey: 'DROP TABLE' }, ctx)).toMatchObject({ ok: false });
  });
  it('supplier history checks the watched project', async () => {
    access.mockResolvedValue('yes');
    expect(await getSupplierHistory({ supplierName: 'northwind' }, ctx)).toMatchObject({ ok: true, name: 'Northwind Supplies' });
    expect(access).toHaveBeenCalledWith({ projectKey: 'FHD' });
    access.mockResolvedValue('no');
    expect(await getSupplierHistory({ supplierName: 'northwind' }, ctx)).toMatchObject({ ok: false });
  });
});
