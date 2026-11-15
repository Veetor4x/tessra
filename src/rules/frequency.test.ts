import { describe, expect, it } from 'vitest';
import { frequencyRule } from './frequency';
import { input } from './testData';

describe('frequencyRule', () => {
  it('is green without a new account', () => expect(frequencyRule(input()).verdict).toBe('green'));
  it('is green when the account is the current one', () => {
    expect(frequencyRule(input({ newAccountLast4: '4821' })).verdict).toBe('green');
  });
  it('is amber when the supplier never changed banks', () => {
    const r = frequencyRule(input({ newAccountLast4: '2874' }));
    expect(r).toEqual({ verdict: 'amber', reasons: ['Northwind Supplies has used the same bank since 2021 and never changed it.'] });
  });
  it('is red for a second change soon after the last', () => {
    const history = [
      { ibanLast4: '4821', country: 'US', since: '2021-03-01' },
      { ibanLast4: '9999', country: 'US', since: '2026-10-01' },
    ];
    expect(frequencyRule(input({ newAccountLast4: '2874' }, { bankHistory: history })).verdict).toBe('red');
  });
});
