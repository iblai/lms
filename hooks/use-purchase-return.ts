import { useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import type { AccessCheckResponse } from '@iblai/iblai-js/data-layer';

// What the billing app's checkout callback adds to the item URL after a
// monetization purchase. `subscription_id` is only ever sent by that callback.
const PURCHASE_RETURN_PARAMS = ['email', 'platform_key', 'subscription_id'];

/**
 * When Stripe brings a buyer back to the item, waits for the page's access
 * check to settle, then drops the checkout params so the buyer's email does not
 * stay in the address bar. The purchase is confirmed once, and only when the
 * billing app's access check answered that the buyer has access: never when the
 * page assumed access because no check ran or the check failed.
 */
export function usePurchaseReturn({
  itemName,
  accessChecked,
  access,
}: {
  itemName?: string;
  /** The page is done with its access check, whether it ran, was skipped or failed. */
  accessChecked: boolean;
  /** The access check's answer; null when none ran or it failed. */
  access?: AccessCheckResponse | null;
}) {
  const searchParams = useSearchParams();
  const isPurchaseReturn = !!searchParams.get('subscription_id');
  const accessGranted = !!access?.has_access;
  const handledRef = useRef(false);

  useEffect(() => {
    if (handledRef.current || !isPurchaseReturn || !accessChecked) return;
    handledRef.current = true;
    if (accessGranted) {
      toast.success(itemName ? `You now have access to ${itemName}.` : 'You now have access.');
    }
    const url = new URL(window.location.href);
    PURCHASE_RETURN_PARAMS.forEach((key) => url.searchParams.delete(key));
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  }, [isPurchaseReturn, accessChecked, accessGranted, itemName]);
}
