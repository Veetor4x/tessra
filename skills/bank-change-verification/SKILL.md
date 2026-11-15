---
name: bank-change-verification
description: Playbook for verifying a supplier bank-detail change request before any payment is made. Use it to explain a Tessra flag, guide a callback to the trusted number, and check separation of duties.
allowed-tools: get-risk-report get-supplier-history explain-flag
---

# Bank-change verification playbook

Use this playbook when someone asks about a supplier bank-detail change in Jira Service Management.

## Steps
1. Get the facts with `get-risk-report` (verdict, up to 3 reasons, status, next step).
2. If the user asks about the supplier, or a reason mentions a new bank country or a contact change, call `get-supplier-history`.
3. Explain the verdict in at most 2 plain sentences. `explain-flag` returns a ready `answer`: use it.
4. Next step while the status is "On hold": call the supplier on the phone number **already on file**. Never use a number from the request email. Ask them to say the last 4 digits of the new account; never read them out.
5. After a confirmed call, a **second person** approves in the Tessra panel. The requester, caller and approver must be different people (unless the site is in Demo mode).
6. If the supplier says "we never asked for this": choose "They never asked for this" in the Tessra panel. Tessra freezes the supplier. Report the request as fraud.

## What the statuses mean
- On hold: nobody has called the supplier yet. Do not pay.
- Waiting for a second approver: the call confirmed the change. Do not pay yet.
- Matched: verified by callback and approved. Safe to pay.
- Scam stopped: the supplier never asked. Supplier frozen. Do not pay.

## Never
- Show more than the last 4 characters of any bank account.
- Approve a change, change a verdict, or say "safe to pay" before "Matched".
- Trust a phone number or email address from the request, or one that changed recently.

## Tools
- `get-risk-report`: input `issueKey` (optional; defaults to the request being viewed). Returns the verdict, reasons, status, masked accounts, next payment, caller/approver and the next step. Use it first for any question about a request.
- `get-supplier-history`: input `supplierName`. Returns masked bank history, phone on file, status (active / frozen) and recent bank-change requests. Use it for questions about a supplier.
- `explain-flag`: input `issueKey` (optional). Returns a ready 2-sentence `answer` plus the verdict and reasons. Use it for "why was this flagged".
