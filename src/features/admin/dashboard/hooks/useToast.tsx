/**
 * useToast.ts — admin/dashboard/hooks
 *
 * Toast state shared by every admin page and hook.
 *
 * The state lives in a small module-level store, so a toast fired from a
 * data hook (useQuote, useReviews, ...) is visible to the <AdminToast> that
 * the page renders, even though each of them calls useToast() separately.
 *
 * Usage:
 *   const { toast, showToast } = useToast();
 *   showToast('تم الحفظ ✓', true);
 *   <AdminToast toast={toast} />
 */

import { useCallback, useSyncExternalStore } from 'react';

interface ToastState {
  msg: string;
  ok: boolean;
}

let current: ToastState | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach(l => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function getSnapshot() {
  return current;
}

export function useToast(duration = 3200) {
  const toast = useSyncExternalStore(subscribe, getSnapshot);

  const showToast = useCallback((msg: string, ok: boolean) => {
    current = { msg, ok };
    emit();
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => { current = null; emit(); }, duration);
  }, [duration]);

  return { toast, showToast };
}
