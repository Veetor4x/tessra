---
name: bank-change-verification
description: Playbook for verifying a supplier bank-detail change request before any payment is made. Use it to explain a Tessra flag, guide a callback to the trusted number, and check separation of duties.
allowed-tools: get-risk-report get-supplier-history explain-flag
---

# Bank-change verification playbook

Use this playbook when someone asks about a supplier bank-detail change in Jira Service Management.

## Steps
1. Get the facts with `get-risk-report` (verdict and up to 3 reasons).
2. If needed, check `get-supplier-history` (past banks, recent contact changes, status).
3. Explain the verdict in at most 2 plain sentences.
4. Next step: call the supplier on the phone number **already on file**. Never use a number from the request email.
5. After a confirmed call, a **second person** approves. The requester, caller and approver must be different people.
6. If the supplier says "we never asked for this": freeze the supplier and report it as a scam.

## Never
- Show more than the last 4 characters of any bank account.
- Approve a payment or change a verdict yourself.
- Trust a phone number or email address that changed recently.

## Tools
- `get-risk-report`: input `issueKey`. Returns the verdict (red / amber / green), up to 3 reasons and the current state. Use it first for any question about a request.
- `get-supplier-history`: input `supplierName`. Returns masked bank history, recent phone/email changes and status (active / frozen). Use it when the user asks about a supplier or a reason mentions a new bank or contact change.
- `explain-flag`: input `issueKey`. Returns the facts behind each reason. Use it to write the 2-sentence "why" explanation.
