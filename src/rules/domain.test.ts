import { describe, expect, it } from 'vitest';
import { domainRule, editDistance, isLookalike } from './domain';
import { input } from './testData';

const known = 'northwind-supplies.example';

describe('isLookalike', () => {
  it.each([
    ['northwind-suppiles.example', true], // swapped letters
    ['northwind-supp1ies.example', true], // 1 for l
    ['northwlnd-supplies.example', true], // l for i
    ['northwindsupplies.example', true], // dash removed
    ['northwind-supplies.co', true], // other TLD
    ['billing.northwind-supplies.example', false], // real subdomain
    ['gmail.com', false],
  ])('%s → %s', (d, expected) => expect(isLookalike(d, known)).toBe(expected));

  it('editDistance counts a swap as 1', () => expect(editDistance('ab', 'ba')).toBe(1));
});

describe('domainRule', () => {
  it('is green for the real domain', () => {
    expect(domainRule(input())).toEqual({ verdict: 'green', reasons: [] });
  });
  it('is red for a look-alike sender', () => {
    const r = domainRule(input({ senderEmail: 'ap@northwind-suppiles.example' }));
    expect(r.verdict).toBe('red');
    expect(r.reasons[0]).toContain('looks like northwind-supplies.example');
  });
  it('is amber for an unrelated domain', () => {
    expect(domainRule(input({ senderEmail: 'nw.billing@gmail.com' })).verdict).toBe('amber');
  });
  it('is red when replies go elsewhere', () => {
    const r = domainRule(input({ replyToEmail: 'pay@other.example' }));
    expect(r).toEqual({ verdict: 'red', reasons: ['Replies go to other.example, not to northwind-supplies.example.'] });
  });
  it('has no opinion without a sender', () => {
    expect(domainRule(input({ senderEmail: null })).verdict).toBe('green');
  });
});
