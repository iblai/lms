import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';

const searchState = vi.hoisted(() => ({ query: '' }));
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(searchState.query),
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import type { AccessCheckResponse } from '@iblai/iblai-js/data-layer';
import { toast } from 'sonner';
import { usePurchaseReturn } from '../use-purchase-return';

const CHECKOUT_RETURN =
  '?tab=about&email=buyer%40example.com&platform_key=acme&subscription_id=sub-1';

const GRANTED = { has_access: true, reason: 'active' } as AccessCheckResponse;
const DENIED = {
  has_access: false,
  reason: 'no_subscription',
  pricing: null,
} as AccessCheckResponse;

const land = (query: string) => {
  searchState.query = query;
  window.history.replaceState(null, '', `/platform/acme/courses/c1${query}#syllabus`);
};

describe('usePurchaseReturn', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    land('');
  });

  it('confirms the purchase once the access check grants access, then drops the checkout params', () => {
    land(CHECKOUT_RETURN);
    const { rerender } = renderHook((props) => usePurchaseReturn(props), {
      initialProps: {
        itemName: 'Data Science',
        accessChecked: false,
        access: null as AccessCheckResponse | null,
      },
    });
    expect(toast.success).not.toHaveBeenCalled();
    expect(window.location.search).toBe(CHECKOUT_RETURN);

    rerender({ itemName: 'Data Science', accessChecked: true, access: GRANTED });
    expect(toast.success).toHaveBeenCalledTimes(1);
    expect(toast.success).toHaveBeenCalledWith('You now have access to Data Science.');
    expect(window.location.pathname).toBe('/platform/acme/courses/c1');
    expect(window.location.search).toBe('?tab=about');
    expect(window.location.hash).toBe('#syllabus');

    rerender({ itemName: 'Data Science renamed', accessChecked: true, access: GRANTED });
    expect(toast.success).toHaveBeenCalledTimes(1);
  });

  it("drops the buyer's email even when the access check still says no", () => {
    land(CHECKOUT_RETURN);
    renderHook(() =>
      usePurchaseReturn({ itemName: 'Data Science', accessChecked: true, access: DENIED }),
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(window.location.search).toBe('?tab=about');
  });

  it('confirms nothing when no access check answered, yet still drops the checkout params', () => {
    // No check runs on a tenant that does not sell, and a failed check leaves no answer.
    land(CHECKOUT_RETURN);
    renderHook(() => usePurchaseReturn({ itemName: 'Data Science', accessChecked: true }));
    expect(toast.success).not.toHaveBeenCalled();
    expect(window.location.search).toBe('?tab=about');

    land(CHECKOUT_RETURN);
    renderHook(() =>
      usePurchaseReturn({ itemName: 'Data Science', accessChecked: true, access: null }),
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(window.location.search).toBe('?tab=about');
  });

  it('confirms without a name when the item has none', () => {
    land(CHECKOUT_RETURN);
    renderHook(() => usePurchaseReturn({ accessChecked: true, access: GRANTED }));
    expect(toast.success).toHaveBeenCalledWith('You now have access.');
  });

  it('leaves other visits and their URL alone', () => {
    land('?email=someone%40example.com&platform_key=acme');
    renderHook(() =>
      usePurchaseReturn({ itemName: 'Data Science', accessChecked: true, access: GRANTED }),
    );
    expect(toast.success).not.toHaveBeenCalled();
    expect(window.location.search).toBe('?email=someone%40example.com&platform_key=acme');
  });
});
