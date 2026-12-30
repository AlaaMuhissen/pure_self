/**
 * useTokenCall.ts — features/community/hooks
 *
 * Returns call(fn): fetches a fresh Clerk token and passes it to fn.
 * The returned function is stable for the component's lifetime (it reads the
 * latest getToken through a ref), so it is safe in effect dependencies.
 */

import { useCallback, useEffect, useRef } from 'react';
import { useAuth } from '@clerk/clerk-react';

export function useTokenCall() {
  const { getToken } = useAuth();
  const ref = useRef(getToken);
  useEffect(() => { ref.current = getToken; }, [getToken]);

  return useCallback(async <T,>(fn: (token: string) => Promise<T>): Promise<T> => {
    const token = await ref.current();
    if (!token) throw new Error('Unauthorized');
    return fn(token);
  }, []);
}
