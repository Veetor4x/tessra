import { describe, expect, it } from 'vitest';
import { holdComment, outcomeComment } from './comment';

describe('holdComment', () => {
  it('lists reasons and the next step', () => {
    const c = holdComment('red', ['A.', 'B.'], 'Northwind Supplies');
    expect(c).toBe(
      "🔴 Hold the money: the halves don't match.\n- A.\n- B.\n\nYour move: call Northwind Supplies on the number on file (not one from this request). Open the Tessra panel on this request to record the call.",
    );
  });
  it('works without a supplier', () => {
    expect(holdComment('amber', [], null)).toContain('call the supplier');
  });
});

describe('outcomeComment times', () => {
  it("shows the acting user's local time with UTC", () => {
    const c = outcomeComment('matched', 'Brightline Logistics', null, 'Alex', 'Jordan', '2026-12-01T11:40:00Z', '2026-12-01T11:42:00Z', 'Africa/Lagos');
    expect(c).toContain('Called by Alex 12:40 WAT (11:40 UTC) · Approved by Jordan 12:42 WAT (11:42 UTC)');
  });
  it('falls back to UTC when the zone is unknown', () => {
    expect(outcomeComment('scam', 'Northwind', '$48,500', 'Alex', null, '2026-12-01T11:40:00Z')).toContain('called by Alex 11:40 UTC');
  });
});
