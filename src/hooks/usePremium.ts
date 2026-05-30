// src/hooks/usePremium.ts

import { useAuth } from './useAuth';

/**
 * Convenience selector for premium gating. Returns true when the signed-in
 * user has an active SubSaver Pro plan. Reads from the shared auth context, so
 * it updates everywhere the moment a user upgrades or cancels.
 */
export const usePremium = (): boolean => {
  const { userProfile } = useAuth();
  return !!userProfile?.isPremium;
};
