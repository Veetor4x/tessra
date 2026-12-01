# Tessra privacy statement

Last updated: 1 December 2026

Tessra is an Atlassian Forge app that helps finance teams verify supplier bank-detail change requests in Jira Service Management.

## Where your data lives
- Tessra runs entirely on Atlassian's Forge platform ("Runs on Atlassian").
- Everything Tessra stores is kept in **Forge storage inside your own Atlassian site**. The Tessra developer has no copy and no access to it.
- Tessra makes **no calls outside Atlassian** (no egress). It sends no data to any other service.
- **No tracking**: no analytics, cookies, advertising or third-party scripts. Fonts and code are bundled; nothing loads from a CDN.

## What Tessra stores
- **Settings**: chosen Jira project, request type, Confluence space, mode, demo mode.
- **Suppliers**: name, email domain, country, phone number and email on file, payment dates and amounts, and bank history as the **last 4 characters of each account plus the bank country only**. Full account numbers and IBANs are never stored.
- **Checks**: verdict, reasons, status, and the Atlassian account IDs of the requester, caller and approver.
- **Audit log**: who did what and when (Atlassian account ID, action, time).

## Bank details
Bank details are **masked to the last 4 characters** everywhere Tessra shows or writes them: the Jira panel, comments, Confluence proof packs and Rovo answers.

## What Tessra writes to your site
Tessra adds labels and internal (agent-only) comments to Jira requests, and creates proof pack pages in the Confluence space you choose. These are normal content in your site, governed by your site's permissions and retention.

## Rovo
If your site uses Rovo, Tessra's agent answers questions using Tessra's read-only actions. Rovo is provided by Atlassian under your Atlassian agreement. Tessra does not use any other AI service.

## Uninstalling
Uninstalling Tessra removes the data it keeps in Forge storage, as handled by the Forge platform. Labels, comments and Confluence pages it created stay in your site until you delete them.

## Contact
Questions: open an issue at https://github.com/Veetor4x/tessra/issues
