import { describe, expect, it } from 'vitest';
import { parseAlert } from '../../supabase/functions/integrations/alert';

const received = String(Date.parse('2026-12-04T06:00:00Z'));

describe('email alert parsing', () => {
  it('does not read "offers," as a zero rupee amount', () =>
    expect(parseAlert('Great offers, paid members only', 'Shop now', received)).toBeNull());
  it('skips a zero amount in favour of the real one', () =>
    expect(
      parseAlert('Order confirmed', 'Delivery Rs. 0. You paid Rs. 1,250.50', received),
    ).toMatchObject({ amountPaise: 125050 }));
  it('leaves an email with only a zero amount unresolved', () =>
    expect(parseAlert('Transaction', 'INR 0.00', received)).toBeNull());
  it('uses the received date when the written date is impossible', () =>
    expect(parseAlert('Debit', 'Rs 100 debited on 31-02-2026', received)).toMatchObject({
      date: '2026-12-04',
    }));
  it('reads a written date and credit', () =>
    expect(parseAlert('Alert', 'INR 500 credited on 01/12/2026', received)).toMatchObject({
      date: '2026-12-01',
      kind: 'income',
      amountPaise: 50000,
    }));
});
