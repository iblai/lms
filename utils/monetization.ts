import type { AccessCheckResponse } from '@iblai/iblai-js/data-layer';

export const NOT_FOR_SALE_MESSAGE = "This isn't available to buy right now.";

type Plan = { amount: number | string | null; currency?: string | null; interval: string };

// Only a number or a numeric string is an amount: `Number()` reads a blank or
// null amount as 0, which would show as free.
const readAmount = (amount: unknown): number | null => {
  const value =
    typeof amount === 'number' || (typeof amount === 'string' && amount.trim())
      ? Number(amount)
      : NaN;
  return Number.isFinite(value) ? value : null;
};

// Same format as the SDK's paywall modal, so the page and the plan picker agree.
// The page renders this, so a plan it cannot read shows no price instead of
// taking the page down, and a currency code the formatter refuses still shows.
const formatPlan = ({ amount, currency, interval }: Plan): string | null => {
  const value = readAmount(amount);
  const code = typeof currency === 'string' ? currency.trim().toUpperCase() : '';
  if (value === null || !code) return null;
  let price: string;
  try {
    price = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    price = `${value} ${code}`;
  }
  return interval === 'one_time' ? price : `${price}/${interval}`;
};

// A plan the page cannot read is left out, so it neither hides the others nor
// passes for the cheapest. An empty string when none can be shown.
const lowestPrice = (plans: Plan[]): string => {
  const offers = plans.flatMap((plan) => {
    const price = formatPlan(plan);
    return price ? [{ price, amount: Number(plan.amount) }] : [];
  });
  if (!offers.length) return '';
  const cheapest = offers.reduce((low, offer) => (offer.amount < low.amount ? offer : low));
  return offers.length > 1 ? `From ${cheapest.price}` : cheapest.price;
};

/**
 * The price an item's metadata says it sells for (`sale_prices`), whoever is
 * looking. `null` when it is not sold or no price can be shown, so the caller
 * keeps the price it already had.
 */
export function salePrice(prices?: Plan[] | null): string | null {
  return prices?.length ? lowestPrice(prices) || null : null;
}

/**
 * The price a tenant sells an item for, read off its access check: the plans on
 * offer to someone without access, or the plan a subscriber is on. `null` when
 * the check shows no paywall, so the caller keeps the price it already had; an
 * empty string when the paywall has no plan to buy, or none that can be shown.
 */
export function paywallPrice(access?: AccessCheckResponse | null): string | null {
  const plans = access?.pricing?.prices;
  if (plans) return lowestPrice(plans);
  const subscribed = access?.has_access ? access.subscription?.price : undefined;
  return subscribed ? (formatPlan(subscribed) ?? '') : null;
}

export const canBuyFrom = (access?: AccessCheckResponse | null) =>
  !!access?.pricing?.prices?.length;
