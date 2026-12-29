import { describe, it, expect } from 'vitest';
import { canBuyFrom, paywallPrice, salePrice } from '../monetization';

const plan = (amount: string | null, interval = 'one_time', currency: string | null = 'usd') => ({
  id: amount,
  name: '',
  description: '',
  amount: amount as unknown as number,
  currency,
  interval,
  is_active: true,
  features: [],
  sort_order: 0,
  stripe_price_id: '',
});

const forSale = (...prices: ReturnType<typeof plan>[]) =>
  ({
    has_access: false,
    pricing: { item_name: 'Data Science', prices },
    subscription: null,
  }) as any;

describe('paywallPrice', () => {
  it('shows the one plan on offer as the paywall modal does', () => {
    expect(paywallPrice(forSale(plan('49.00')))).toBe('$49');
    expect(paywallPrice(forSale(plan('9.99', 'month')))).toBe('$9.99/month');
    expect(paywallPrice(forSale(plan('120', 'year', 'eur')))).toBe('€120/year');
  });

  it('starts from the cheapest plan when there are several', () => {
    expect(paywallPrice(forSale(plan('99', 'year'), plan('9.99', 'month')))).toBe(
      'From $9.99/month',
    );
  });

  it('shows no price for a paywall with nothing to buy', () => {
    expect(paywallPrice(forSale())).toBe('');
  });

  it("shows a subscriber's own plan", () => {
    expect(
      paywallPrice({
        has_access: true,
        pricing: null,
        subscription: { price: plan('20', 'month') },
      } as any),
    ).toBe('$20/month');
  });

  it('keeps out of the way when the check shows no paywall', () => {
    expect(paywallPrice(undefined)).toBeNull();
    expect(paywallPrice(null)).toBeNull();
    expect(
      paywallPrice({
        has_access: true,
        reason: 'no_paywall',
        pricing: null,
        subscription: null,
      } as any),
    ).toBeNull();
  });

  it('still shows the amount when the formatter refuses the currency code', () => {
    expect(paywallPrice(forSale(plan('49.00', 'one_time', 'usdollar')))).toBe('49 USDOLLAR');
    expect(paywallPrice(forSale(plan('9.5', 'month', 'us')))).toBe('9.5 US/month');
  });

  it('shows no price, instead of failing, for a plan without a currency or a readable amount', () => {
    expect(paywallPrice(forSale(plan('49', 'one_time', null)))).toBe('');
    expect(paywallPrice(forSale(plan('49', 'one_time', '  ')))).toBe('');
    expect(paywallPrice(forSale(plan('not a number')))).toBe('');
    expect(paywallPrice(forSale(plan('5', 'month', null), plan('abc', 'year')))).toBe('');
    expect(
      paywallPrice({
        has_access: true,
        pricing: null,
        subscription: { price: plan('20', 'month', null) },
      } as any),
    ).toBe('');
  });

  it('shows no price, not "$0", for a blank or missing amount', () => {
    expect(paywallPrice(forSale(plan('')))).toBe('');
    expect(paywallPrice(forSale(plan('   ', 'month')))).toBe('');
    expect(paywallPrice(forSale(plan(null)))).toBe('');
    expect(
      paywallPrice({
        has_access: true,
        pricing: null,
        subscription: { price: plan('', 'month') },
      } as any),
    ).toBe('');
    // A plan that really costs nothing still says so.
    expect(paywallPrice(forSale(plan('0')))).toBe('$0');
  });

  it('starts from the cheapest plan it can read, leaving out the others', () => {
    // An unreadable plan never hides the readable ones.
    expect(paywallPrice(forSale(plan('not a number', 'month'), plan('5', 'month')))).toBe(
      '$5/month',
    );
    // A blank or missing amount never passes for the cheapest.
    expect(paywallPrice(forSale(plan('', 'month'), plan('9.99', 'month')))).toBe('$9.99/month');
    expect(paywallPrice(forSale(plan('99', 'year'), plan(null, 'month')))).toBe('$99/year');
    expect(paywallPrice(forSale(plan('5', 'month', null), plan('50', 'year')))).toBe('$50/year');
    // "From" needs a second price the page can show.
    expect(paywallPrice(forSale(plan('', 'month'), plan('5', 'month'), plan('50', 'year')))).toBe(
      'From $5/month',
    );
  });

  it('offers the plans again, not the lapsed one, when a subscription has ended', () => {
    expect(
      paywallPrice({
        ...forSale(plan('15', 'month')),
        subscription: { price: plan('10', 'month') },
      }),
    ).toBe('$15/month');
  });
});

describe('canBuyFrom', () => {
  it('is true only when there is a plan to buy', () => {
    expect(canBuyFrom(forSale(plan('5')))).toBe(true);
    expect(canBuyFrom(forSale())).toBe(false);
    expect(canBuyFrom({ has_access: false, pricing: null } as any)).toBe(false);
    expect(canBuyFrom(null)).toBe(false);
  });
});

describe('salePrice', () => {
  it('shows the only sale price', () => {
    expect(salePrice([{ amount: '49.00', currency: 'usd', interval: 'month' }])).toBe('$49/month');
  });

  it('shows the cheapest of several, as a starting price', () => {
    expect(
      salePrice([
        { amount: '490.00', currency: 'usd', interval: 'year' },
        { amount: '49.00', currency: 'usd', interval: 'one_time' },
      ]),
    ).toBe('From $49');
  });

  it('says "From" only when it can show more than one price', () => {
    expect(
      salePrice([
        { amount: '49.00', currency: 'usd', interval: 'month' },
        { amount: null, currency: 'usd', interval: 'year' },
      ]),
    ).toBe('$49/month');
  });

  it('keeps the existing price when the item is not sold', () => {
    expect(salePrice([])).toBeNull();
    expect(salePrice(undefined)).toBeNull();
  });

  it('keeps the existing price when no sale price can be read', () => {
    expect(salePrice([{ amount: '', currency: 'usd', interval: 'month' }])).toBeNull();
  });
});
