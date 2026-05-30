// src/types/index.ts

export type Category =
  | 'Streaming'
  | 'Internet'
  | 'Mobile'
  | 'Gym'
  | 'Insurance'
  | 'Software'
  | 'Other';

export type Frequency = 'Weekly' | 'Monthly' | 'Yearly' | 'One-time';

export type SubscriptionStatus = 'Active' | 'Cancelled';

export type ReminderDays = 1 | 3 | 7;

export type PremiumPlan = 'monthly' | 'annual';

// ----- Firestore Data Models -----

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  currency: string;
  isPremium: boolean;
  premiumPlan?: PremiumPlan | null;
  premiumSince?: string | null;   // ISO date the upgrade was activated
  premiumExpiresAt?: string | null; // ISO date the plan renews/expires
  createdAt: string;
}

export interface Subscription {
  id: string;
  userId: string;
  name: string;
  category: Category;
  amount: number;
  currency: string;
  frequency: Frequency;
  renewalDate: string; // ISO date string e.g. "2025-08-01"
  reminderDaysBefore: ReminderDays;
  notes: string;
  status: SubscriptionStatus;
  createdAt: string;
  updatedAt: string;
}

// ----- Navigation Param Lists -----

export type AuthStackParamList = {
  Onboarding: undefined;
  Login: undefined;
  Signup: undefined;
};

// Root stack hosts the tabs plus app-wide modal screens (e.g. Premium),
// so they can be presented over any tab without switching tabs.
export type RootStackParamList = {
  Tabs: undefined;
  Premium: undefined;
};

export type MainTabParamList = {
  HomeStack: undefined;
  Subscriptions: undefined;
  Insights: undefined;
  Settings: undefined;
};

export type HomeStackParamList = {
  HomeMain: undefined;
  AddSubscription: { subscriptionId?: string };
  SubscriptionDetails: { subscriptionId: string };
};
