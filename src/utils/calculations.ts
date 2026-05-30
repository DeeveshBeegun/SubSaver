// src/utils/calculations.ts

import {
  differenceInDays, parseISO, isValid,
  addDays, addMonths, addYears, isAfter, isBefore,
  startOfMonth, endOfMonth, format,
} from 'date-fns';
import { Subscription, Frequency } from '../types';

export const calculateMonthlyCost = (subscription: Subscription): number => {
  const { amount, frequency } = subscription;
  switch (frequency) {
    case 'Weekly':   return parseFloat((amount * 4.33).toFixed(2));
    case 'Monthly':  return amount;
    case 'Yearly':   return parseFloat((amount / 12).toFixed(2));
    case 'One-time': return 0;
    default:         return 0;
  }
};

export const calculateYearlyCost = (subscription: Subscription): number => {
  const { amount, frequency } = subscription;
  switch (frequency) {
    case 'Weekly':   return parseFloat((amount * 52).toFixed(2));
    case 'Monthly':  return parseFloat((amount * 12).toFixed(2));
    case 'Yearly':   return amount;
    case 'One-time': return amount;
    default:         return 0;
  }
};

export const getDaysUntilRenewal = (renewalDate: string): number => {
  const parsed = parseISO(renewalDate);
  if (!isValid(parsed)) return 999;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return differenceInDays(parsed, today);
};

export const getUpcomingRenewals = (
  subscriptions: Subscription[],
  days: number = 7
): Subscription[] => {
  return subscriptions
    .filter(sub => {
      if (sub.status !== 'Active') return false;
      const d = getDaysUntilRenewal(sub.renewalDate);
      return d >= 0 && d <= days;
    })
    .sort((a, b) => getDaysUntilRenewal(a.renewalDate) - getDaysUntilRenewal(b.renewalDate));
};

export const getTotalMonthlyCost = (subscriptions: Subscription[]): number => {
  return parseFloat(
    subscriptions
      .filter(s => s.status === 'Active')
      .reduce((sum, s) => sum + calculateMonthlyCost(s), 0)
      .toFixed(2)
  );
};

export const getTotalYearlyCost = (subscriptions: Subscription[]): number => {
  return parseFloat(
    subscriptions
      .filter(s => s.status === 'Active')
      .reduce((sum, s) => sum + calculateYearlyCost(s), 0)
      .toFixed(2)
  );
};

export const getBiggestExpense = (subscriptions: Subscription[]): Subscription | null => {
  const active = subscriptions.filter(s => s.status === 'Active');
  if (active.length === 0) return null;
  return active.reduce((biggest, sub) =>
    calculateMonthlyCost(sub) > calculateMonthlyCost(biggest) ? sub : biggest
  );
};

export const getMonthlyCostByCategory = (
  subscriptions: Subscription[]
): Record<string, number> => {
  const result: Record<string, number> = {};
  subscriptions
    .filter(s => s.status === 'Active')
    .forEach(s => {
      const cost = calculateMonthlyCost(s);
      result[s.category] = parseFloat(((result[s.category] ?? 0) + cost).toFixed(2));
    });
  return result;
};

export const getTopExpenses = (subscriptions: Subscription[], n = 3): Subscription[] => {
  return [...subscriptions]
    .filter(s => s.status === 'Active')
    .sort((a, b) => calculateMonthlyCost(b) - calculateMonthlyCost(a))
    .slice(0, n);
};

export const formatCurrency = (amount: number, currency = 'Rs'): string => {
  return `${currency} ${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export const getRenewalLabel = (renewalDate: string): string => {
  const days = getDaysUntilRenewal(renewalDate);
  if (days < 0)  return 'Overdue';
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
};

// ----- Pro analytics -----

const stepDate = (date: Date, frequency: Frequency): Date => {
  switch (frequency) {
    case 'Weekly':  return addDays(date, 7);
    case 'Monthly': return addMonths(date, 1);
    case 'Yearly':  return addYears(date, 1);
    default:        return date;
  }
};

/**
 * Total amount an active subscription will actually be charged within the
 * inclusive [start, end] window, simulating its real renewal cadence.
 */
export const getProjectedCharges = (
  sub: Subscription, start: Date, end: Date
): number => {
  if (sub.status !== 'Active') return 0;
  const base = parseISO(sub.renewalDate);
  if (!isValid(base)) return 0;

  if (sub.frequency === 'One-time') {
    return (!isBefore(base, start) && !isAfter(base, end)) ? sub.amount : 0;
  }

  // Advance to the first occurrence on/after the window start.
  let occ = base;
  let guard = 0;
  while (isBefore(occ, start) && guard < 5000) { occ = stepDate(occ, sub.frequency); guard++; }

  let total = 0;
  guard = 0;
  while (!isAfter(occ, end) && guard < 5000) {
    total += sub.amount;
    occ = stepDate(occ, sub.frequency);
    guard++;
  }
  return parseFloat(total.toFixed(2));
};

/** Projected total charges across all active subs over the next N days. */
export const getProjectedSpend = (subscriptions: Subscription[], days: number): number => {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const end = addDays(start, days);
  return parseFloat(
    subscriptions.reduce((sum, s) => sum + getProjectedCharges(s, start, end), 0).toFixed(2)
  );
};

/** Month-by-month projected charges for the next N months (for a forecast chart). */
export const getMonthlySpendForecast = (
  subscriptions: Subscription[], months = 6
): { label: string; amount: number }[] => {
  const base = new Date();
  return Array.from({ length: months }, (_, i) => {
    const monthDate = addMonths(base, i);
    const mStart = startOfMonth(monthDate);
    const mEnd = endOfMonth(monthDate);
    const amount = parseFloat(
      subscriptions.reduce((sum, s) => sum + getProjectedCharges(s, mStart, mEnd), 0).toFixed(2)
    );
    return { label: format(monthDate, 'MMM'), amount };
  });
};

/** Average monthly cost per active subscription. */
export const getAverageMonthlyCost = (subscriptions: Subscription[]): number => {
  const active = subscriptions.filter(s => s.status === 'Active');
  if (active.length === 0) return 0;
  return parseFloat((getTotalMonthlyCost(subscriptions) / active.length).toFixed(2));
};

/** Approximate daily run-rate of all active subscriptions. */
export const getDailyCost = (subscriptions: Subscription[]): number => {
  return parseFloat((getTotalMonthlyCost(subscriptions) / 30).toFixed(2));
};

/** Annualised savings already realised from cancelled subscriptions. */
export const getYearlySavings = (subscriptions: Subscription[]): number => {
  return parseFloat(
    subscriptions
      .filter(s => s.status === 'Cancelled')
      .reduce((sum, s) => sum + calculateYearlyCost(s), 0)
      .toFixed(2)
  );
};

/** Monthly spend grouped by billing cycle (Weekly/Monthly/Yearly/One-time). */
export const getSpendByFrequency = (
  subscriptions: Subscription[]
): Record<string, number> => {
  const result: Record<string, number> = {};
  subscriptions
    .filter(s => s.status === 'Active')
    .forEach(s => {
      const cost = calculateMonthlyCost(s);
      if (cost <= 0) return;
      result[s.frequency] = parseFloat(((result[s.frequency] ?? 0) + cost).toFixed(2));
    });
  return result;
};
