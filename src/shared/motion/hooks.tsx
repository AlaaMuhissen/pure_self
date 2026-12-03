/**
 * hooks.tsx — src/shared/motion
 *
 * Motion hooks shared by pages (components are in effects.tsx).
 *
 *   useRipple   — a ripple from the exact point a button is pressed
 *   useIsPhone  — true below 820px (layouts that only animate on phones)
 *   useDoubleTap — calls back on a double tap or double click
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import styles from './effects.module.css';

/* ── Ripple ─────────────────────────────────────────────── */

type Ripple = { id: number; x: number; y: number };

/**
 * Spread `onPointerDown` on a button that has `position: relative;
 * overflow: hidden`, and render `ripples` inside it.
 */
export function useRipple() {
  const reduce = useReducedMotion();
  const [items, setItems] = useState<Ripple[]>([]);
  const next = useRef(0);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (reduce) return;
      const r = e.currentTarget.getBoundingClientRect();
      const id = ++next.current;
      setItems(list => [...list, { id, x: e.clientX - r.left, y: e.clientY - r.top }]);
      window.setTimeout(() => setItems(list => list.filter(i => i.id !== id)), 700);
    },
    [reduce],
  );

  const ripples = (
    <span className={styles.rippleLayer} aria-hidden="true">
      {items.map(i => (
        <span key={i.id} className={styles.ripple} style={{ left: i.x, top: i.y }} />
      ))}
    </span>
  );
  return { onPointerDown, ripples };
}

/* ── Media query ────────────────────────────────────────── */

export function useIsPhone(query = '(max-width: 819px)') {
  const get = () => typeof window !== 'undefined' && window.matchMedia?.(query).matches;
  const [on, setOn] = useState<boolean>(get);
  useEffect(() => {
    const m = window.matchMedia?.(query);
    if (!m) return;
    const f = () => setOn(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, [query]);
  return on;
}

/* ── Double tap ─────────────────────────────────────────── */

/**
 * Spread the result on an element. Two taps within 300ms and 30px of each
 * other call `onDouble`; works the same for touch and mouse (browsers do
 * not reliably send dblclick for touch). Taps on links or buttons inside
 * are ignored so they keep their own job.
 */
export function useDoubleTap(onDouble: () => void) {
  const last = useRef<{ t: number; x: number; y: number } | null>(null);
  const onPointerUp = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if ((e.target as HTMLElement).closest('a,button,input,textarea,select')) return;
      const now = performance.now();
      const prev = last.current;
      if (prev && now - prev.t < 300 && Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 30) {
        last.current = null;
        onDouble();
      } else {
        last.current = { t: now, x: e.clientX, y: e.clientY };
      }
    },
    [onDouble],
  );
  return { onPointerUp };
}
