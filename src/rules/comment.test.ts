import { describe, expect, it } from 'vitest';
import { holdComment } from './comment';

describe('holdComment', () => {
  it('lists reasons and the next step', () => {
    const c = holdComment('red', ['A.', 'B.'], 'Northwind Supplies');
    expect(c).toBe(
      "Tessra: 🔴 Hold the money: the halves don't match.\n- A.\n- B.\n\nYour move: call Northwind Supplies on the number on file (not one from this request). Open the Tessra panel on this request to record the call.",
    );
  });
  it('works without a supplier', () => {
    expect(holdComment('amber', [], null)).toContain('call the supplier');
  });
});
