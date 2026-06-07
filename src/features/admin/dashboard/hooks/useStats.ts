/**
 * useStats.ts — features/admin/hooks
 *
 * Fetches the two dashboard counters (subscribers, today's sessions)
 * independently so a failure in one doesn't block the other.
 *
 * Each counter fires its own request on mount and logs errors
 * to the console — these are non-critical so they don't surface
 * as visible error banners.
 *
 * Returns: { subscribers, todaySessions }
 */

import { useEffect, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { fetchSubscribersCount, fetchTodaySessionsCount } from '../api';

export function useStats() {
  const { getToken } = useAuth();

  const [subscribers,   setSubscribers]   = useState(0);
  const [todaySessions, setTodaySessions] = useState(0);

  // Fetch subscriber count once on mount
  useEffect(() => {
    getToken().then(token => {
      if (!token) return;
      fetchSubscribersCount(token)
        .then(setSubscribers)
        .catch(console.error); // non-critical — silent fail
    });
  }, [getToken]);

  // Fetch today's session count once on mount
  useEffect(() => {
    getToken().then(token => {
      if (!token) return;
      fetchTodaySessionsCount(token)
        .then(setTodaySessions)
        .catch(console.error); // non-critical — silent fail
    });
  }, [getToken]);

  return { subscribers, todaySessions };
}