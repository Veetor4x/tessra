// Shared input types for the rules (pure, no I/O).
import type { Supplier } from '../types';

/** What we pulled out of the request. Bank details are already reduced to last 4 + country. */
export interface RequestFacts {
  senderEmail: string | null;
  replyToEmail: string | null;
  text: string; // summary + description, used for pressure words
  newAccountLast4: string | null;
  newBankCountry: string | null; // from IBAN prefix or SWIFT chars 5-6
  ibanChecksumOk: boolean | null; // null when the account is not an IBAN
  newPhone: string | null;
}

export interface RuleInput {
  facts: RequestFacts;
  supplier: Supplier;
  today: string; // ISO date, YYYY-MM-DD
}

export const domainOf = (email: string | null): string | null =>
  email && email.includes('@') ? email.split('@').pop()!.toLowerCase() : null;

export function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((Date.parse(toIso.slice(0, 10)) - Date.parse(fromIso.slice(0, 10))) / 86_400_000);
}

let regionNames: Intl.DisplayNames | null = null;
/** "PL" → "Poland (PL)". Falls back to the code. */
export function countryName(code: string): string {
  try {
    regionNames ??= new Intl.DisplayNames(['en'], { type: 'region' });
    const name = regionNames.of(code);
    return name && name !== code ? `${name} (${code})` : code;
  } catch {
    return code;
  }
}

export function money(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString('en')}`;
  }
}
