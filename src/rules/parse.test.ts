import { describe, expect, it } from 'vitest';
import { maskAccounts, matchSupplier, parseRequest } from './parse';
import { northwind } from './testData';

describe('parseRequest', () => {
  it('reads From / Reply-To headers, even quoted in a forward', () => {
    const f = parseRequest('> From: "Acc" <ap@x.example>\n> Reply-To: <pay@y.example>');
    expect(f.senderEmail).toBe('ap@x.example');
    expect(f.replyToEmail).toBe('pay@y.example');
  });
  it('falls back to the reporter email', () => {
    expect(parseRequest('hello', 'Me@Corp.example').senderEmail).toBe('me@corp.example');
  });
  it('reads a non-IBAN account + SWIFT country', () => {
    const f = parseRequest('Account number: 0001 2345 6789\nSWIFT: CHASUS33');
    expect(f).toMatchObject({ newAccountLast4: '6789', newBankCountry: 'US', ibanChecksumOk: null });
  });
  it('flags a bad IBAN checksum', () => {
    expect(parseRequest('IBAN GB82 WEST 1234 5698 7654 33').ibanChecksumOk).toBe(false);
  });
  it('reads a phone number', () => {
    expect(parseRequest('Call us on +48 22 555 0199 anytime').newPhone).toBe('+48 22 555 0199');
  });
  it('finds nothing in plain text', () => {
    expect(parseRequest('Can you reset my password?')).toMatchObject({ newAccountLast4: null, newBankCountry: null, senderEmail: null });
  });
});

describe('maskAccounts', () => {
  it('masks IBANs and account numbers, keeps other text', () => {
    expect(maskAccounts('IBAN DE89 3704 0044 0532 0130 00, account no. 0001-2345-6789, ref INV 2026')).toBe(
      'IBAN •••• 3000, account no. •••• 6789, ref INV 2026',
    );
  });
});

describe('matchSupplier', () => {
  const list = [northwind()];
  it('matches by name', () => expect(matchSupplier(parseRequest('About Northwind Supplies'), list)?.id).toBe('northwind-supplies'));
  it('matches by look-alike domain', () => {
    expect(matchSupplier(parseRequest('From: a@northwind-supp1ies.example'), list)?.id).toBe('northwind-supplies');
  });
  it('returns null when unknown', () => expect(matchSupplier(parseRequest('From: a@other.example'), list)).toBeNull());
});
