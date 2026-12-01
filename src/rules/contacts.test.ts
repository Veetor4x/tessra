import { describe, expect, it } from 'vitest';
import { contactsRule } from './contacts';
import { input } from './testData';

describe('contactsRule', () => {
  it('is green by default', () => expect(contactsRule(input()).verdict).toBe('green'));
  it('is red when contacts changed recently', () => {
    const r = contactsRule(input({}, { contactChangedAt: '2026-11-12' }));
    expect(r.verdict).toBe('red');
    expect(r.reasons[0]).toContain('changed 3 day(s) ago');
  });
  it('ignores old contact changes', () => {
    expect(contactsRule(input({}, { contactChangedAt: '2026-10-01' })).verdict).toBe('green');
  });
  it('is amber for a different phone in the request', () => {
    expect(contactsRule(input({ newPhone: '+48 22 555 0199' })).verdict).toBe('amber');
  });
  it('accepts the same number written differently', () => {
    expect(contactsRule(input({ newPhone: '(202) 555-0143' })).verdict).toBe('green');
  });
});
