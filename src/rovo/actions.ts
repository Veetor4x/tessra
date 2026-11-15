// MUST 5 (Rovo actions). Read-only. Skeleton stubs. Built Dec 6-8.
// MOCKED: returns placeholder text until the card resolvers exist.

interface ActionPayload {
  issueKey?: string;
  supplierName?: string;
}

export async function getRiskReport(payload: ActionPayload) {
  return { issueKey: payload.issueKey ?? null, message: 'Tessra risk report is not built yet.' };
}

export async function getSupplierHistory(payload: ActionPayload) {
  return { supplierName: payload.supplierName ?? null, message: 'Supplier history is not built yet.' };
}

export async function explainFlag(payload: ActionPayload) {
  return { issueKey: payload.issueKey ?? null, message: 'Flag explanation is not built yet.' };
}
