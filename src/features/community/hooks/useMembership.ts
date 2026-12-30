/**
 * useMembership.ts — features/community/hooks
 *
 * Loads the public landing data and, when signed in, the member's own
 * membership. Exposes join() which saves the request (the button opens
 * WhatsApp itself).
 */

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import {
  fetchLanding,
  fetchMyMembership,
  requestJoin,
  type CommunityLanding,
  type MyMembership,
} from '../api';
import { errMsg } from '../format';
import { useTokenCall } from './useTokenCall';

export function useMembership() {
  const { isLoaded, isSignedIn } = useAuth();
  const call = useTokenCall();

  const [landing, setLanding] = useState<CommunityLanding | null>(null);
  const [me, setMe] = useState<MyMembership | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [joinNotice, setJoinNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!isLoaded) return;
    setLoading(true);
    setError(null);
    try {
      const [l, m] = await Promise.all([
        fetchLanding(),
        isSignedIn
          ? call(fetchMyMembership)
          : Promise.resolve(null),
      ]);
      setLanding(l);
      setMe(m);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, [isLoaded, isSignedIn, call]);

  useEffect(() => { void load(); }, [load]);

  /**
   * Saves the join (or renewal) request. WhatsApp itself is opened by the
   * button, which is a plain link to it (see WhatsAppButton): a popup opened
   * after a network call is blocked by phones and in-app browsers.
   */
  const join = useCallback(async (opensWhatsapp: boolean) => {
    setJoining(true);
    setError(null);
    try {
      await call(requestJoin);
      setJoinNotice(
        opensWhatsapp
          ? 'تم تسجيل طلبكِ. أكملي التواصل عبر واتساب لإتمام الدفع، وتُفعَّل عضويتكِ بعد التأكيد. إن لم يُفتح واتساب، اضغطي الزر مرة أخرى.'
          : 'تم حفظ طلبكِ. سنتواصل معكِ قريبًا لإتمام الاشتراك.',
      );
      await load();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setJoining(false);
    }
  }, [call, load]);

  return { landing, me, loading, error, isSignedIn: Boolean(isSignedIn), joining, joinNotice, join, reload: load };
}
