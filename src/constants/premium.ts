// src/constants/premium.ts

import { PremiumPlan } from '../types';

export interface PremiumPlanMeta {
  id: PremiumPlan;
  label: string;
  price: number;          // amount in the displayed currency
  period: string;         // e.g. "month", "year"
  billedAs: string;       // short billing summary
  badge?: string;         // optional highlight badge
  savingsLabel?: string;  // optional savings callout
}

// Currency symbol used for all premium pricing copy.
export const PREMIUM_CURRENCY = 'Rs';

// Google Play product (subscription) IDs. These MUST match the SKUs created in
// Play Console → Monetize → Subscriptions exactly, or purchases will fail.
export const PLAN_SKUS: Record<PremiumPlan, string> = {
  monthly: 'subsaver_pro_monthly',
  annual: 'subsaver_pro_annual',
};

export const planFromSku = (sku: string): PremiumPlan | null => {
  if (sku === PLAN_SKUS.monthly) return 'monthly';
  if (sku === PLAN_SKUS.annual) return 'annual';
  return null;
};

export const PREMIUM_PLANS: PremiumPlanMeta[] = [
  {
    id: 'monthly',
    label: 'Monthly',
    price: 299,
    period: 'month',
    billedAs: 'Billed monthly',
  },
  {
    id: 'annual',
    label: 'Annual',
    price: 2499,
    period: 'year',
    billedAs: 'Billed yearly (Rs 208/mo)',
    badge: 'Best Value',
    savingsLabel: 'Save 30%',
  },
];

export const getPlanMeta = (plan: PremiumPlan): PremiumPlanMeta =>
  PREMIUM_PLANS.find(p => p.id === plan) ?? PREMIUM_PLANS[0];

export const PREMIUM_FEATURES = [
  { icon: 'infinite-outline',            label: 'Unlimited Subscriptions',   desc: 'Track as many as you need' },
  { icon: 'analytics-outline',           label: 'Detailed Spending Insights', desc: '6-month forecast, projections & breakdowns' },
  { icon: 'notifications-outline',       label: 'Priority Reminders',        desc: 'Never miss a renewal again' },
];
