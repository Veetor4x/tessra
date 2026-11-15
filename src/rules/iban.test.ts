import { describe, expect, it } from 'vitest';
import { bankRule, ibanChecksumOk, looksLikeIban, swiftCountry } from './iban';
import { input } from './testData';

describe('IBAN helpers', () => {
  it.each(['GB82 WEST 1234 5698 7654 32', 'DE89370400440532013000', 'PL61 1090 1014 0000 0712 1981 2874'])(
    'valid example IBAN %s',
    (iban) => {
      expect(looksLikeIban(iban)).toBe(true);
      expect(ibanChecksumOk(iban)).toBe(true);
    },
  );
  it('catches a typo', () => expect(ibanChecksumOk('GB82WEST12345698765433')).toBe(false));
  it('reads SWIFT country from chars 5-6', () => {
    expect(swiftCountry('DEUTDEFF')).toBe('DE');
    expect(swiftCountry('BKENGB2L123')).toBe('GB');
    expect(swiftCountry('nope')).toBeNull();
  });
});

describe('bankRule', () => {
  it('is red for a new country never used', () => {
    const r = bankRule(input({ newBankCountry: 'PL', newAccountLast4: '2874' }));
    expect(r.verdict).toBe('red');
    expect(r.reasons[0]).toMatch(/Poland \(PL\).*United States \(US\)/);
  });
  it('is green for the home country', () => {
    expect(bankRule(input({ newBankCountry: 'US' })).verdict).toBe('green');
  });
  it('is green for a foreign country used before', () => {
    const r = bankRule(input({ newBankCountry: 'CA' }, { bankHistory: [{ ibanLast4: '1111', country: 'CA', since: '2020-01-01' }] }));
    expect(r.verdict).toBe('green');
  });
  it('is red for a bad IBAN checksum', () => {
    expect(bankRule(input({ ibanChecksumOk: false, newBankCountry: 'US' })).reasons[0]).toContain('not valid');
  });
});
