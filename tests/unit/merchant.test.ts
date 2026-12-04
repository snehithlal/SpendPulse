import { describe, expect, it } from 'vitest';
import { extractMerchant } from '../../supabase/functions/integrations/merchant';

describe('email merchant extraction', () => {
  it('skips the courtesy opening of a bank alert', () =>
    expect(
      extractMerchant(
        'We wish to inform you that Rs. 727.44 was spent at SWIGGY on 04-12.',
        'Alert',
      ),
    ).toBe('SWIGGY'));
  it('falls back to the subject when only filler matches', () =>
    expect(
      extractMerchant('We wish to inform you that Rs. 727.44 was debited.', 'Debit alert'),
    ).toBe('Debit alert'));
  it('reads a payee after towards', () =>
    expect(extractMerchant('INR 500 debited towards Acme Stores. Thank you', 'Alert')).toBe(
      'Acme Stores',
    ));
});
