/**
 * hooks.tsx — src/shared/motion
 *
 * Motion hooks shared by pages (components are in effects.tsx).
 *
 *   useRipple   — a ripple from the exact point a button is pressed
 *   useIsPhone  — true below 820px (layouts that only animate on phones)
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
