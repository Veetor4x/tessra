import type { Supplier } from '../types';

// Pure CSV → Supplier parsing (no I/O, unit-tested).
// Only the LAST 4 characters of an account/IBAN are kept. The full number is never stored.

export const CSV_COLUMNS = [
  'name',
  'domain',
  'country',
  'phone',
  'email',
  'iban',
  'bank_country',
  'next_payment_date',
  'next_payment_amount',
  'currency',
] as const;

export const CSV_HEADER = CSV_COLUMNS.join(',');
export const MAX_ROWS = 500;

export interface CsvResult {
  suppliers: Supplier[];
  errors: string[]; // "Row 3: ..." (1-based, header = row 1)
}

/** Splits one CSV line. Handles "quoted, fields" and "" escapes. */
export function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        quoted = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ',') {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

/** "Northwind Supplies Ltd." → "northwind-supplies-ltd" */
export function supplierId(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

const DOMAIN_RE = /^(?=.{3,253}$)([a-z0-9-]+\.)+[a-z]{2,}$/;
const COUNTRY_RE = /^[A-Z]{2}$/;
const CURRENCY_RE = /^[A-Z]{3}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function cleanAccount(value: string): string {
  return value.replace(/[\s-]/g, '').toUpperCase();
}

function parseRow(cells: Record<string, string>, today: string): Supplier {
  const name = cells.name;
  if (!name) throw new Error('name is required');
  if (name.length > 120) throw new Error('name is too long');
  const id = supplierId(name);
  if (!id) throw new Error('name needs letters or numbers');

  const domain = (cells.domain ?? '').toLowerCase().replace(/^@/, '');
  if (!DOMAIN_RE.test(domain)) throw new Error(`"${cells.domain ?? ''}" is not a valid email domain`);

  const country = (cells.country ?? '').toUpperCase();
  if (!COUNTRY_RE.test(country)) throw new Error('country must be a 2-letter code, e.g. US, GB, DE');

  const account = cleanAccount(cells.iban ?? '');
  if (account.length < 4 || !/^[A-Z0-9]+$/.test(account)) {
    throw new Error('iban/account must have at least 4 letters or digits');
  }
  // IBANs start with the country code. Otherwise use bank_country, then the supplier country.
  const ibanCountry = /^[A-Z]{2}\d{2}/.test(account) ? account.slice(0, 2) : null;
  const bankCountry = (cells.bank_country || ibanCountry || country).toUpperCase();
  if (!COUNTRY_RE.test(bankCountry)) throw new Error('bank_country must be a 2-letter code');

  const nextPaymentDate = cells.next_payment_date || null;
  if (nextPaymentDate && !DATE_RE.test(nextPaymentDate)) {
    throw new Error('next_payment_date must look like 2026-12-01');
  }

  let nextPaymentAmount: number | null = null;
  if (cells.next_payment_amount) {
    nextPaymentAmount = Number(cells.next_payment_amount.replace(/[,\s]/g, ''));
    if (!Number.isFinite(nextPaymentAmount) || nextPaymentAmount < 0) {
      throw new Error('next_payment_amount must be a number');
    }
  }

  const currency = (cells.currency || 'USD').toUpperCase();
  if (!CURRENCY_RE.test(currency)) throw new Error('currency must be a 3-letter code, e.g. USD, EUR');

  return {
    id,
    name,
    domain,
    country,
    phoneOnFile: (cells.phone ?? '').slice(0, 40),
    emailOnFile: (cells.email ?? '').toLowerCase().slice(0, 254),
    contactChangedAt: null,
    bankHistory: [{ ibanLast4: account.slice(-4), country: bankCountry, since: today }],
    nextPaymentDate,
    nextPaymentAmount,
    currency,
    status: 'active',
  };
}

/** Parses a suppliers CSV. `today` is an ISO date (YYYY-MM-DD). */
export function parseSuppliersCsv(text: string, today: string): CsvResult {
  const lines = text
    .replace(/^﻿/, '') // Excel BOM
    .split(/\r?\n/)
    .map((l) => l.trim());
  const headerIdx = lines.findIndex((l) => l.length > 0);
  if (headerIdx === -1) return { suppliers: [], errors: ['The file is empty.'] };

  const header = splitCsvLine(lines[headerIdx]).map((h) => h.toLowerCase().replace(/\s+/g, '_'));
  const missing = ['name', 'domain', 'country', 'iban'].filter((c) => !header.includes(c));
  if (missing.length) {
    return { suppliers: [], errors: [`Missing column(s): ${missing.join(', ')}. Expected: ${CSV_HEADER}`] };
  }

  const suppliers = new Map<string, Supplier>();
  const errors: string[] = [];
  let rows = 0;
  for (let i = headerIdx + 1; i < lines.length; i++) {
    if (!lines[i]) continue;
    if (++rows > MAX_ROWS) {
      errors.push(`Only the first ${MAX_ROWS} rows were read.`);
      break;
    }
    const values = splitCsvLine(lines[i]);
    const cells: Record<string, string> = {};
    header.forEach((h, j) => (cells[h] = values[j] ?? ''));
    try {
      const s = parseRow(cells, today);
      if (suppliers.has(s.id)) errors.push(`Row ${i + 1}: duplicate supplier "${s.name}" (last one wins).`);
      suppliers.set(s.id, s);
    } catch (e) {
      errors.push(`Row ${i + 1}: ${(e as Error).message}.`);
    }
  }
  return { suppliers: [...suppliers.values()], errors };
}
