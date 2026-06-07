/**
 * useToast.ts — shared/hooks
 *
 * Simple toast state manager used by every admin page.
 * Auto-dismisses the toast after `duration` ms (default 3200ms).
 *
 * Returns:
 *   toast     — current toast state ({ msg, ok }) or null
 *   showToast — call with a message and ok=true/false to display it
 *
 * Usage:
 *   const { toast, showToast } = useToast();
 *   showToast('تم الحفظ ✓', true);
 *   <AdminToast toast={toast} />
 */

import { useState, useCallback } from 'react';

interface ToastState {
  msg: string;
  ok: boolean;
}

export function useToast(duration = 3200) {
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((msg: string, ok: boolean) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), duration);
  }, [duration]);

  return { toast, showToast };
}