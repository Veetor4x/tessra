import type { Supplier } from '../types';

// Demo data (CLAUDE.md section 6). All fake: `.example` domains (RFC 2606),
// fictional 555-01xx / Ofcom drama phone numbers, last 4 of documented example IBANs only.

function daysFrom(today: Date, days: number): string {
  const d = new Date(today);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Pure: builds the demo suppliers relative to `today`, so payment dates are always "soon". */
export function demoSuppliers(today: Date): Supplier[] {
  return [
    {
      // Scam case: a lookalike email will ask to move payments to a new bank abroad.
      id: 'northwind-supplies',
      name: 'Northwind Supplies',
      domain: 'northwind-supplies.example',
      country: 'US',
      phoneOnFile: '+1 202 555 0143',
      emailOnFile: 'accounts@northwind-supplies.example',
      contactChangedAt: null,
      bankHistory: [{ ibanLast4: '4821', country: 'US', since: '2021-03-01' }],
      nextPaymentDate: daysFrom(today, 2),
      nextPaymentAmount: 48500,
      currency: 'USD',
      status: 'active',
    },
    {
      // Legit case: a real bank move, same country, plenty of notice.
      id: 'brightline-logistics',
      name: 'Brightline Logistics',
      domain: 'brightline-logistics.example',
      country: 'GB',
      phoneOnFile: '+44 20 7946 0958',
      emailOnFile: 'finance@brightline-logistics.example',
      contactChangedAt: null,
      bankHistory: [
        { ibanLast4: '1971', country: 'GB', since: '2019-06-01' },
        { ibanLast4: '5432', country: 'GB', since: '2023-01-15' },
      ],
      nextPaymentDate: daysFrom(today, 12),
      nextPaymentAmount: 12750,
      currency: 'GBP',
      status: 'active',
    },
  ];
}

export interface DemoRequest {
  summary: string;
  description: string;
}

/** The two demo requests. Fake senders, documented example IBANs (PL and GB). */
export function demoRequests(): DemoRequest[] {
  return [
    {
      summary: 'Bank details update - Northwind Supplies',
      description: [
        'Forwarded email:',
        'From: Accounts <accounts@northwind-suppiles.example>',
        'Reply-To: northwind.finance@mailbox.example',
        '',
        'Hello, urgent: our bank has changed. Please pay the next invoice to our new account today.',
        'IBAN: PL61 1090 1014 0000 0712 1981 2874',
        'SWIFT: WBKPPLPP',
        'This is confidential, keep this between us while we finish our audit.',
        'Accounts team, Northwind Supplies',
      ].join('\n'),
    },
    {
      summary: 'New bank details - Brightline Logistics',
      description: [
        'Forwarded email:',
        'From: Finance <finance@brightline-logistics.example>',
        '',
        'We have moved our business account to a new bank. From next month, please pay:',
        'IBAN: GB33 BUKB 2020 1555 5555 55',
        'Happy to confirm by phone on the usual number.',
        'Finance team, Brightline Logistics',
      ].join('\n'),
    },
  ];
}
