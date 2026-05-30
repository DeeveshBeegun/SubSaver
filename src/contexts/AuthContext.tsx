// src/contexts/AuthContext.tsx

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '../../firebase.config';
import { getUserProfile } from '../services/auth.service';
import { setAnalyticsUser } from '../services/analytics.service';
import { UserProfile } from '../types';

interface AuthContextValue {
  user: User | null;
  userProfile: UserProfile | null;
  loading: boolean;
  /** Re-fetch the Firestore profile (e.g. after a premium upgrade). */
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  userProfile: null,
  loading: true,
  refreshProfile: async () => {},
});

/**
 * Provides Firebase auth state + the Firestore user profile to the whole app
 * via a single listener, so premium/currency changes propagate everywhere.
 */
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (uid: string) => {
    try {
      const profile = await getUserProfile(uid);
      setUserProfile(profile);
    } catch (error) {
      console.error('Failed to fetch user profile:', error);
      setUserProfile(null);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user) await loadProfile(user.uid);
  }, [user, loadProfile]);

  useEffect(() => {
    // If Firebase isn't initialized (placeholders or init failure), don't
    // attempt to listen for auth state — just stop loading so the app can
    // render the unauthenticated flows.
    if (!auth) {
      setLoading(false);
      return;
    }
    // Fallback: if Firebase never calls back (e.g., network error), unblock the UI
    const timeout = setTimeout(() => setLoading(false), 5000);

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      clearTimeout(timeout);
      setUser(firebaseUser);
      setAnalyticsUser(firebaseUser?.uid ?? null);

      if (firebaseUser) {
        await loadProfile(firebaseUser.uid);
      } else {
        setUserProfile(null);
      }

      setLoading(false);
    });

    return () => {
      clearTimeout(timeout);
      unsubscribe();
    };
  }, [loadProfile]);

  return (
    <AuthContext.Provider value={{ user, userProfile, loading, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

/** Access the shared auth state + profile. */
export const useAuth = (): AuthContextValue => useContext(AuthContext);
