// Shared types (data model: CLAUDE.md section 6).

export type Mode = 'check' | 'lockdown';
export type Verdict = 'red' | 'amber' | 'green';
export type CheckState = 'held' | 'awaiting_approval' | 'matched' | 'scam';

export interface Settings {
  projectKey: string | null;
  requestTypeId: string | null;
  confluenceSpaceKey: string | null;
  confluenceSpaceId: string | null; // v2 Confluence API needs the id to create pages
  mode: Mode;
  demoMode: boolean;
}

export interface BankRecord {
  ibanLast4: string;
  country: string;
  since: string; // ISO date
}

export interface Supplier {
  id: string;
  name: string;
  domain: string;
  country: string;
  phoneOnFile: string;
  emailOnFile: string;
  contactChangedAt: string | null;
  bankHistory: BankRecord[];
  nextPaymentDate: string | null;
  nextPaymentAmount: number | null;
  currency: string;
  status: 'active' | 'frozen';
}

/** What the check saw in the request. Bank details: last 4 + country only. */
export interface CheckFacts {
  senderEmail: string | null;
  replyToEmail: string | null;
  newAccountLast4: string | null;
  newBankCountry: string | null;
  newPhone: string | null;
}

export interface Check {
  issueKey: string;
  supplierId: string | null;
  supplierName: string | null;
  facts: CheckFacts;
  verdict: Verdict;
  reasons: string[];
  state: CheckState;
  requesterId: string | null;
  callerId: string | null;
  approverId: string | null;
  calledAt?: string | null;
  approvedAt?: string | null;
  proofPackUrl?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuditEntry {
  actorId: string;
  action: string;
  detail: string;
  at: string;
}
