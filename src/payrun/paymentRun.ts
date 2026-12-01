// Payment-run check (NICE 2): pure, no I/O, unit-tested.
// Before paying, finance uploads the payment file; any payment to a frozen or unknown supplier,
// a never-verified account, or a bank change still on hold is blocked. Last 4 only in output.
import type { Check, Supplier } from '../types';
import { splitCsvLine } from '../storage/supplierCsv';
import { findSupplier } from '../rovo/reports';
import { cleanAccount, looksLikeIban, swiftCountry } from '../rules/iban';
import { money } from '../rules/facts';

export const PAYMENT_HEADER = 'supplier,iban,amount,currency';
export const MAX_PAYMENTS = 1000;

export interface PaymentRow {
  row: number; // 1-based line in the file (header = 1)
  supplierName: string;
  last4: string;
  country: string | null;
  amount: number;
  currency: string;
}

export interface PaymentResult extends PaymentRow {
  status: 'ok' | 'blocked';
  reason: string; // short, plain
  issueKey: string | null; // the held request, if any
}

export interface RunSummary {
  total: number;
  blocked: number;
  protectedByCurrency: Record<string, number>;
  headline: string; // "2 payments blocked · $61,250 protected"
  results: PaymentResult[];
  errors: string[];
}

export function parsePayments(text: string): { rows: PaymentRow[]; errors: string[] } {
  const lines = text.replace(/^﻿/, '').split(/\r?\n/).map((l) => l.trim());
  const h = lines.findIndex((l) => l.length > 0);
  if (h === -1) return { rows: [], errors: ['The file is empty.'] };
  const header = splitCsvLine(lines[h]).map((x) => x.toLowerCase().replace(/\s+/g, '_'));
  const col = (...names: string[]) => header.findIndex((x) => names.includes(x));
  const iSup = col('supplier', 'supplier_name', 'name', 'payee');
  const iAcc = col('iban', 'account', 'account_number');
  const iAmt = col('amount');
  const iCur = col('currency');
  const iSwift = col('swift', 'bic');
  const missing = [iSup < 0 && 'supplier', iAcc < 0 && 'iban', iAmt < 0 && 'amount'].filter(Boolean);
  if (missing.length) return { rows: [], errors: [`Missing column(s): ${missing.join(', ')}. Expected: ${PAYMENT_HEADER}`] };

  const rows: PaymentRow[] = [];
  const errors: string[] = [];
  for (let i = h + 1; i < lines.length; i++) {
    if (!lines[i]) continue;
    if (rows.length >= MAX_PAYMENTS) {
      errors.push(`Only the first ${MAX_PAYMENTS} payments were read.`);
      break;
    }
    const c = splitCsvLine(lines[i]);
    const account = cleanAccount(c[iAcc] ?? '');
    const amount = Number((c[iAmt] ?? '').replace(/[,\s]/g, ''));
    const currency = ((iCur >= 0 ? c[iCur] : '') || 'USD').toUpperCase();
    if (!c[iSup]) errors.push(`Row ${i + 1}: supplier is missing.`);
    else if (account.length < 4) errors.push(`Row ${i + 1}: account is missing.`);
    else if (!Number.isFinite(amount) || amount <= 0) errors.push(`Row ${i + 1}: amount must be a positive number.`);
    else if (!/^[A-Z]{3}$/.test(currency)) errors.push(`Row ${i + 1}: currency must be a 3-letter code.`);
    else {
      const country = looksLikeIban(account) ? account.slice(0, 2) : iSwift >= 0 ? swiftCountry(c[iSwift] ?? '') : null;
      rows.push({ row: i + 1, supplierName: c[iSup].slice(0, 120), last4: account.slice(-4), country, amount, currency });
    }
  }
  return { rows, errors };
}

/** Checks each payment. `checks` are Tessra's stored checks (any state). */
export function checkPayments(rows: PaymentRow[], suppliers: Supplier[], checks: Check[]): PaymentResult[] {
  return rows.map((p) => {
    const s = findSupplier(p.supplierName, suppliers);
    const block = (reason: string, issueKey: string | null = null): PaymentResult => ({ ...p, status: 'blocked', reason, issueKey });
    if (!s) return block('unknown supplier');
    if (s.status === 'frozen') return block('supplier frozen after a scam attempt');
    const pending = checks.find(
      (c) => c.supplierId === s.id && (c.state === 'held' || c.state === 'awaiting_approval') && c.facts.newAccountLast4 === p.last4,
    );
    if (pending) return block(`bank change still on hold (${pending.issueKey})`, pending.issueKey);
    const verified = s.bankHistory.some((b) => b.ibanLast4 === p.last4 && (!p.country || b.country === p.country));
    if (!verified) return block('account never verified');
    return { ...p, status: 'ok', reason: 'verified account', issueKey: null };
  });
}

export function summarize(results: PaymentResult[], errors: string[] = []): RunSummary {
  const blocked = results.filter((r) => r.status === 'blocked');
  const protectedByCurrency: Record<string, number> = {};
  for (const r of blocked) protectedByCurrency[r.currency] = (protectedByCurrency[r.currency] ?? 0) + r.amount;
  const amounts = Object.entries(protectedByCurrency).map(([cur, amt]) => money(amt, cur));
  const headline =
    blocked.length === 0
      ? `${results.length} payment${results.length === 1 ? '' : 's'} checked · all clear`
      : `${blocked.length} payment${blocked.length === 1 ? '' : 's'} blocked · ${amounts.join(' + ')} protected`;
  return { total: results.length, blocked: blocked.length, protectedByCurrency, headline, results, errors };
}

/** Demo payment file for the demo suppliers (documented example IBANs). */
export function demoPaymentCsv(): string {
  return [
    PAYMENT_HEADER,
    'Northwind Supplies,PL61 1090 1014 0000 0712 1981 2874,48500,USD',
    'Northwind Supplies,0000 1111 4821,9800,USD',
    'Brightline Logistics,GB33 BUKB 2020 1555 5555 55,12750,GBP',
    'Acme Parts,DE89 3704 0044 0532 0130 00,3150,EUR',
  ].join('\n');
}
