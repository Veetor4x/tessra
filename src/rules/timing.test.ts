import { describe, expect, it } from 'vitest';
import { findWords, timingRule } from './timing';
import { input } from './testData';

describe('findWords', () => {
  it('matches whole words and phrases only', () => {
    expect(findWords('URGENT: please do this today.', ['urgent', 'today'])).toEqual(['urgent', 'today']);
    expect(findWords('Our todays-special and insurgent news', ['urgent', 'today'])).toEqual([]);
    expect(findWords('Please keep this between us', ['keep this between us'])).toEqual(['keep this between us']);
  });
});

describe('timingRule', () => {
  const far = { nextPaymentDate: '2026-12-31' };
  it('is green with no pressure and no payment soon', () => {
    expect(timingRule(input({}, far))).toEqual({ verdict: 'green', reasons: [] });
  });
  it('is amber close to a payment, with the amount', () => {
    const r = timingRule(input());
    expect(r.verdict).toBe('amber');
    expect(r.reasons).toEqual(['Arrived 2 days before the $48,500 payment.']);
  });
  it('is amber for urgency words', () => {
    expect(timingRule(input({ text: 'Urgent, please update today' }, far))).toEqual({
      verdict: 'amber',
      reasons: ['Uses pressure words: "urgent", "today".'],
    });
  });
  it('is red for secrecy', () => {
    const r = timingRule(input({ text: 'This is confidential, keep this between us.' }, far));
    expect(r.verdict).toBe('red');
    expect(r.reasons[0]).toBe('Asks for secrecy: "confidential", "keep this between us".');
  });
  it('ignores past payment dates', () => {
    expect(timingRule(input({}, { nextPaymentDate: '2026-11-01' })).verdict).toBe('green');
  });
});
