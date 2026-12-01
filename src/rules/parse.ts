// Pull facts out of a request's text (pure, no I/O). Full account numbers never leave this function.
import type { Supplier } from '../types';
import type { RequestFacts } from './facts';
import { domainOf } from './facts';
import { cleanAccount, ibanChecksumOk, looksLikeIban, swiftCountry } from './iban';
import { isLookalike, sameDomain } from './domain';

const EMAIL = String.raw`[\w.+-]+@[\w-]+(?:\.[\w-]+)+`;
const headerEmail = (text: string, header: string) =>
  text.match(new RegExp(String.raw`^[>\s*]*${header}\s*:[^\n]*?(${EMAIL})`, 'im'))?.[1].toLowerCase() ?? null;

const IBAN_RE = /\b[A-Z]{2}\d{2}(?:[ -]?[A-Z0-9]{2,4}){3,8}\b/gi;
const ACCOUNT_RE = /\b((?:account|acct)(?:\s*(?:number|no\.?|#))?\s*:?\s*)(\d[\d -]{4,30}\d)\b/gi;
const mask = (s: string) => `•••• ${cleanAccount(s).slice(-4)}`;

/** Replace every IBAN / account number in free text with "•••• 1234". */
export function maskAccounts(text: string): string {
  return text
    .replace(IBAN_RE, (m) => (looksLikeIban(m) ? mask(m) : m))
    .replace(ACCOUNT_RE, (_m, label: string, num: string) => label + mask(num));
}

export function parseRequest(text: string, reporterEmail: string | null = null): RequestFacts {
  const senderEmail = headerEmail(text, 'from') ?? headerEmail(text, 'sender') ?? reporterEmail?.toLowerCase() ?? null;
  const replyToEmail = headerEmail(text, 'reply-to');

  // IBAN: 2 letters, 2 digits, then 10-30 letters/digits, maybe in groups of 4.
  const ibanMatch = text.toUpperCase().match(/\b[A-Z]{2}\d{2}(?:[ -]?[A-Z0-9]{2,4}){3,8}\b/);
  const iban = ibanMatch && looksLikeIban(ibanMatch[0]) ? cleanAccount(ibanMatch[0]) : null;
  const account =
    iban ?? text.match(/\b(?:account|acct)(?:\s*(?:number|no\.?|#))?\s*:?\s*(\d[\d -]{4,30}\d)\b/i)?.[1] ?? null;
  const swift = text.match(/\b(?:swift|bic)(?:\s*code)?\s*:?\s*([A-Z0-9]{8}(?:[A-Z0-9]{3})?)\b/i)?.[1] ?? null;
  const phone = text.match(/\b(?:phone|tel|telephone|mobile|call (?:us|me) on)\s*:?\s*(\+?\d[\d\s().-]{5,20}\d)/i)?.[1] ?? null;

  return {
    senderEmail,
    replyToEmail,
    text: maskAccounts(text),
    newAccountLast4: account ? cleanAccount(account).slice(-4) : null,
    newBankCountry: iban ? iban.slice(0, 2) : swift ? swiftCountry(swift) : null,
    ibanChecksumOk: iban ? ibanChecksumOk(iban) : null,
    newPhone: phone ? phone.trim() : null,
  };
}

/** Which supplier is this about? Name in the text first, then the sender's domain (exact, then look-alike). */
export function matchSupplier(facts: RequestFacts, suppliers: Supplier[]): Supplier | null {
  const text = facts.text.toLowerCase();
  const byName = suppliers
    .filter((s) => text.includes(s.name.toLowerCase()))
    .sort((a, b) => b.name.length - a.name.length)[0];
  if (byName) return byName;
  const sender = domainOf(facts.senderEmail);
  if (!sender) return null;
  return (
    suppliers.find((s) => sameDomain(sender, s.domain)) ??
    suppliers.find((s) => isLookalike(sender, s.domain)) ??
    null
  );
}
