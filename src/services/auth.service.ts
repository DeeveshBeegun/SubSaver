// src/services/auth.service.ts

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../../firebase.config';
import { UserProfile, PremiumPlan } from '../types';
import { addMonths, addYears } from 'date-fns';
import { logEvent } from './analytics.service';

/** Sign up with email + password, then create a Firestore user document */
export const signUp = async (
  email: string,
  password: string,
  displayName: string
): Promise<User> => {
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  const user = credential.user;

  await updateProfile(user, { displayName });

  // Create user profile document in Firestore
  const userProfile: Omit<UserProfile, 'uid'> = {
    email,
    displayName,
    currency: 'Rs',
    isPremium: false,
    createdAt: new Date().toISOString(),
  };

  await setDoc(doc(db, 'users', user.uid), userProfile);

  logEvent('signup');
  return user;
};

/** Sign in with email + password */
export const signIn = async (email: string, password: string): Promise<User> => {
  const credential = await signInWithEmailAndPassword(auth, email, password);
  logEvent('login');
  return credential.user;
};

/** Sign out */
export const logOut = async (): Promise<void> => {
  await signOut(auth);
};

/** Fetch the Firestore user profile for a given uid */
export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  const docSnap = await getDoc(doc(db, 'users', uid));
  if (!docSnap.exists()) return null;
  return { uid, ...docSnap.data() } as UserProfile;
};

/** Update user currency preference */
export const updateUserCurrency = async (uid: string, currency: string): Promise<void> => {
  await setDoc(doc(db, 'users', uid), { currency }, { merge: true });
};

/**
 * Activate SubSaver Pro for a user. Persists the plan and computes the
 * next renewal date (1 month / 1 year out depending on the plan).
 */
export const activatePremium = async (uid: string, plan: PremiumPlan): Promise<void> => {
  const now = new Date();
  const expires = plan === 'annual' ? addYears(now, 1) : addMonths(now, 1);

  await setDoc(
    doc(db, 'users', uid),
    {
      isPremium: true,
      premiumPlan: plan,
      premiumSince: now.toISOString(),
      premiumExpiresAt: expires.toISOString(),
    },
    { merge: true }
  );
};

/** Cancel SubSaver Pro and revert the user to the free plan. */
export const cancelPremium = async (uid: string): Promise<void> => {
  await setDoc(
    doc(db, 'users', uid),
    {
      isPremium: false,
      premiumPlan: null,
      premiumSince: null,
      premiumExpiresAt: null,
    },
    { merge: true }
  );
  logEvent('subscription_cancelled');
};
