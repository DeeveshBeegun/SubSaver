// src/services/billing.service.ts
//
// Google Play Billing wrapper around `react-native-iap`.
//
// IMPORTANT:
//  - This is a NATIVE module. It does NOT work in Expo Go — you must run a
//    development build or an EAS build (`eas build`). `isBillingAvailable()`
//    returns false otherwise, and callers fall back gracefully.
//  - The subscription products (see PLAN_SKUS in constants/premium.ts) must be
//    created and active in Play Console before purchases succeed.
//  - For production you SHOULD validate the purchase server-side (Play
//    Developer API) before granting entitlement. The marked TODO is where that
//    verification belongs. Until then, entitlement is granted client-side.

import { Platform } from 'react-native';
import { PremiumPlan } from '../types';
import { PLAN_SKUS, planFromSku } from '../constants/premium';

// Dynamically require so the bundle/types don't break when the native module
// isn't installed (e.g. Expo Go, web).
let IAP: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  IAP = require('react-native-iap');
} catch {
  IAP = null;
}

export interface PurchaseResult {
  success: boolean;
  plan?: PremiumPlan;
  cancelled?: boolean;
  error?: string;
}

/** True only when real Play Billing can run (native module present, Android). */
export const isBillingAvailable = (): boolean => !!IAP && Platform.OS === 'android';

let purchaseUpdateSub: { remove: () => void } | null = null;
let purchaseErrorSub: { remove: () => void } | null = null;
let pendingResolver: ((r: PurchaseResult) => void) | null = null;

const resolvePending = (result: PurchaseResult) => {
  const r = pendingResolver;
  pendingResolver = null;
  r?.(result);
};

/** Open the billing connection and attach purchase listeners. Call once on app start. */
export const initBilling = async (): Promise<boolean> => {
  if (!isBillingAvailable()) return false;
  try {
    await IAP.initConnection();
    // Clear any stuck pending purchases from a previous session (Android).
    try { await IAP.flushFailedPurchasesCachedAsPendingAndroid?.(); } catch { /* noop */ }

    purchaseUpdateSub = IAP.purchaseUpdatedListener(async (purchase: any) => {
      const receipt = purchase?.transactionReceipt;
      if (!receipt) return;
      // TODO: validate `receipt` server-side (Play Developer API) before trusting it.
      try {
        // Acknowledge/finish so Google doesn't auto-refund after 3 days.
        await IAP.finishTransaction({ purchase, isConsumable: false });
      } catch { /* already finished */ }
      resolvePending({ success: true, plan: planFromSku(purchase.productId) ?? undefined });
    });

    purchaseErrorSub = IAP.purchaseErrorListener((error: any) => {
      const cancelled = error?.code === 'E_USER_CANCELLED';
      resolvePending({ success: false, cancelled, error: error?.message });
    });

    return true;
  } catch (err) {
    console.warn('billing: initConnection failed', err);
    return false;
  }
};

/** Tear down listeners and the connection (call on app teardown if needed). */
export const endBilling = async (): Promise<void> => {
  if (!isBillingAvailable()) return;
  purchaseUpdateSub?.remove();
  purchaseErrorSub?.remove();
  purchaseUpdateSub = null;
  purchaseErrorSub = null;
  try { await IAP.endConnection(); } catch { /* noop */ }
};

/** Fetch localized subscription products from Play (price strings, etc.). */
export const getSubscriptionProducts = async (): Promise<any[]> => {
  if (!isBillingAvailable()) return [];
  try {
    return await IAP.getSubscriptions({ skus: Object.values(PLAN_SKUS) });
  } catch (err) {
    console.warn('billing: getSubscriptions failed', err);
    return [];
  }
};

/**
 * Launch the Play purchase flow for a plan and resolve once the purchase is
 * confirmed (or cancelled/failed). Resolves { success:false, error:'unavailable' }
 * when billing can't run, so callers can fall back to a dev path.
 */
export const purchaseSubscription = (plan: PremiumPlan): Promise<PurchaseResult> =>
  new Promise<PurchaseResult>(async (resolve) => {
    if (!isBillingAvailable()) {
      resolve({ success: false, error: 'unavailable' });
      return;
    }
    pendingResolver = resolve;
    try {
      const sku = PLAN_SKUS[plan];
      // Google Play Billing v5+ requires an offer token for subscriptions.
      // Fetch the product and use its first offer; fall back to a bare sku
      // request if no offer details are present (older devices/libraries).
      const products = await IAP.getSubscriptions({ skus: [sku] });
      const offerToken = products?.[0]?.subscriptionOfferDetails?.[0]?.offerToken;
      await IAP.requestSubscription(
        offerToken
          ? { sku, subscriptionOffers: [{ sku, offerToken }] }
          : { sku }
      );
      // Resolution arrives via purchaseUpdated/Error listeners above.
    } catch (err: any) {
      pendingResolver = null;
      if (err?.code === 'E_USER_CANCELLED') {
        resolve({ success: false, cancelled: true });
      } else {
        resolve({ success: false, error: err?.message ?? 'purchase_failed' });
      }
    }
  });

/** Restore a previously-purchased subscription (e.g. new device / reinstall). */
export const restorePurchases = async (): Promise<{ active: boolean; plan?: PremiumPlan }> => {
  if (!isBillingAvailable()) return { active: false };
  try {
    const purchases: any[] = await IAP.getAvailablePurchases();
    const skus = Object.values(PLAN_SKUS);
    const active = purchases.find(p => skus.includes(p.productId));
    if (active) return { active: true, plan: planFromSku(active.productId) ?? undefined };
    return { active: false };
  } catch (err) {
    console.warn('billing: getAvailablePurchases failed', err);
    return { active: false };
  }
};
