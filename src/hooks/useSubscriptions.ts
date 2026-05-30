// src/hooks/useSubscriptions.ts

import { useState, useEffect, useCallback } from 'react';
import { getUserSubscriptions } from '../services/firestore.service';
import { Subscription } from '../types';

interface UseSubscriptionsReturn {
  subscriptions: Subscription[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

/**
 * Hook that fetches and caches all subscriptions for a user.
 * Call refresh() after adding/updating/deleting to keep data current.
 */
export const useSubscriptions = (userId: string | null): UseSubscriptionsReturn => {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSubscriptions = useCallback(async () => {
    if (!userId) {
      setSubscriptions([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const data = await getUserSubscriptions(userId);
      setSubscriptions(data);
    } catch (err) {
      console.error('Failed to fetch subscriptions:', err);
      setError('Failed to load subscriptions. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchSubscriptions();
  }, [fetchSubscriptions]);

  return {
    subscriptions,
    loading,
    error,
    refresh: fetchSubscriptions,
  };
};
