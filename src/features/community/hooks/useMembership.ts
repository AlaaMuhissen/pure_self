/**
 * useMembership.ts — features/community/hooks
 *
 * Loads the public landing data and, when signed in, the member's own
 * membership. Exposes join() which saves the request and opens WhatsApp.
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
   * Saves the join (or renewal) request, then opens WhatsApp. The window is
   * opened synchronously first so mobile browsers don't block it as a popup.
   */
  const join = useCallback(async () => {
    setJoining(true);
    setError(null);
    const win = window.open('', '_blank');
    try {
      const res = await call(requestJoin);
      if (res.whatsapp_link) {
        if (win) win.location.href = res.whatsapp_link;
        else window.location.href = res.whatsapp_link;
        setJoinNotice('تم إرسال طلبكِ. أكملي التواصل عبر واتساب لإتمام الدفع، وسيتم تفعيل عضويتكِ بعد التأكيد.');
      } else {
        win?.close();
        setJoinNotice('تم حفظ طلبكِ. سنتواصل معكِ قريبًا لإتمام الاشتراك.');
      }
      await load();
    } catch (e) {
      win?.close();
      setError(errMsg(e));
    } finally {
      setJoining(false);
    }
  }, [call, load]);

  return { landing, me, loading, error, isSignedIn: Boolean(isSignedIn), joining, joinNotice, join, reload: load };
}
