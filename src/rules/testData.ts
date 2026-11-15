// Shared test fixtures (fake data, documented example IBANs only).
import type { Supplier } from '../types';
import type { RequestFacts, RuleInput } from './facts';

export const TODAY = '2026-11-15';

export const northwind = (over: Partial<Supplier> = {}): Supplier => ({
  id: 'northwind-supplies',
  name: 'Northwind Supplies',
  domain: 'northwind-supplies.example',
  country: 'US',
  phoneOnFile: '+1 202 555 0143',
  emailOnFile: 'accounts@northwind-supplies.example',
  contactChangedAt: null,
  bankHistory: [{ ibanLast4: '4821', country: 'US', since: '2021-03-01' }],
  nextPaymentDate: '2026-11-17',
  nextPaymentAmount: 48500,
  currency: 'USD',
  status: 'active',
  ...over,
});

export const facts = (over: Partial<RequestFacts> = {}): RequestFacts => ({
  senderEmail: 'accounts@northwind-supplies.example',
  replyToEmail: null,
  text: 'Please update our bank details.',
  newAccountLast4: null,
  newBankCountry: null,
  ibanChecksumOk: null,
  newPhone: null,
  ...over,
});

export const input = (f: Partial<RequestFacts> = {}, s: Partial<Supplier> = {}, today = TODAY): RuleInput => ({
  facts: facts(f),
  supplier: northwind(s),
  today,
});
