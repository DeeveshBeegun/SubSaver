// src/services/analytics.service.ts
//
// Lightweight, dependency-free analytics. Events are appended to a Firestore
// `analytics_events` collection so the funnel (installs → paywall → upgrade →
// churn) is queryable without adding a native analytics SDK. Calls are
// fire-and-forget and never throw, so instrumentation can't break the UI.
//
// To swap for Firebase Analytics / Amplitude / PostHog later, only this file
// needs to change.

import { Platform } from 'react-native';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase.config';

export type AnalyticsEvent =
  | 'app_open'
  | 'signup'
  | 'login'
  | 'subscription_added'
  | 'free_limit_hit'
  | 'paywall_viewed'
  | 'upgrade_started'
  | 'upgrade_completed'
  | 'upgrade_failed'
  | 'purchase_restored'
  | 'subscription_cancelled';

const EVENTS_COLLECTION = 'analytics_events';

let currentUserId: string | null = null;

/** Associate subsequent events with a signed-in user (or null on logout). */
export const setAnalyticsUser = (userId: string | null): void => {
  currentUserId = userId;
};

/**
 * Record an analytics event. Never throws; safe to call from anywhere,
 * including render effects and purchase callbacks.
 */
export const logEvent = (
  name: AnalyticsEvent,
  params: Record<string, string | number | boolean | null> = {}
): void => {
  if (!db) return; // Firebase not configured — silently skip.
  // Fire-and-forget: do not await, do not surface errors to the UI.
  addDoc(collection(db, EVENTS_COLLECTION), {
    name,
    params,
    userId: currentUserId,
    platform: Platform.OS,
    appVersion: '1.0.0',
    timestamp: serverTimestamp(),
  }).catch(err => {
    // eslint-disable-next-line no-console
    console.warn('analytics: failed to log', name, err);
  });
};
