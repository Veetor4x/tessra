// Bank rule + helpers: new bank country vs supplier country and history (pure, no I/O).
import type { RuleResult } from './engine';
import { countryName, type RuleInput } from './facts';

export const cleanAccount = (s: string) => s.replace(/[\s-]/g, '').toUpperCase();

export const looksLikeIban = (s: string) => /^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(cleanAccount(s));

/** ISO 13616 mod-97 check. */
export function ibanChecksumOk(iban: string): boolean {
  const s = cleanAccount(iban);
  const rearranged = s.slice(4) + s.slice(0, 4);
  let rem = 0;
  for (const ch of rearranged) {
    const v = /[A-Z]/.test(ch) ? String(ch.charCodeAt(0) - 55) : ch;
    for (const d of v) rem = (rem * 10 + Number(d)) % 97;
  }
  return rem === 1;
}

/** SWIFT/BIC: 4 bank + 2 country + 2 location (+3 branch). Country = chars 5-6. */
export function swiftCountry(bic: string): string | null {
  const s = bic.trim().toUpperCase();
  return /^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(s) ? s.slice(4, 6) : null;
}

export function bankRule({ facts, supplier }: RuleInput): RuleResult {
  if (facts.ibanChecksumOk === false) {
    return { verdict: 'red', reasons: ['The new IBAN is not valid (its check digits are wrong).'] };
  }
  const country = facts.newBankCountry;
  if (!country) return { verdict: 'green', reasons: [] };

  const usedBefore = supplier.bankHistory.some((b) => b.country === country);
  if (country !== supplier.country && !usedBefore) {
    const past = [...new Set(supplier.bankHistory.map((b) => b.country))].filter((c) => c !== supplier.country);
    const history = past.length ? ` (past banks: ${past.map(countryName).join(', ')})` : '';
    return {
      verdict: 'red',
      reasons: [`The new bank is in ${countryName(country)}, but ${supplier.name} is based in ${countryName(supplier.country)}${history}.`],
    };
  }
  return { verdict: 'green', reasons: [] };
}
