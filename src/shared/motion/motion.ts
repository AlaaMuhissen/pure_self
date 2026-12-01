/**
 * motion.ts — src/shared/motion
 *
 * One place for the site's animation timing, so every page moves the same
 * way. Use these instead of writing durations and curves inline.
 *
 *   ease.out   — things arriving (entrances, reveals)
 *   ease.inOut — things moving between two states (toggles, layout)
 *   dur.*      — fast for feedback, base for state changes, slow for one-off reveals
 *
 * Reduced motion: MotionProvider sets reducedMotion="user", so Framer Motion
 * skips transform animations for people who ask their device for less
 * motion; opacity changes still happen, instantly or very short.
 */

import type { Transition, Variants } from 'framer-motion';

export const ease = {
  out: [0.22, 1, 0.36, 1] as const,
  inOut: [0.65, 0, 0.35, 1] as const,
};

export const dur = {
  fast: 0.18,
  base: 0.32,
  slow: 0.7,
};

export const spring: Transition = { type: 'spring', stiffness: 380, damping: 30, mass: 0.8 };

/** A block arriving: fades in and settles 16px upward. */
export const arrive: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: dur.slow, ease: ease.out } },
};

/** Parent for lists: children arrive one after another. */
export const stagger = (gap = 0.07, delay = 0): Variants => ({
  hidden: {},
  visible: { transition: { staggerChildren: gap, delayChildren: delay } },
});

/** Pressed feedback for buttons and tappable cards. */
export const press = {
  whileTap: { scale: 0.97 },
  transition: { duration: dur.fast, ease: ease.out },
} as const;

/** Lift on hover for links that lead somewhere (cards that open a page). */
export const lift = {
  whileHover: { y: -3 },
  whileTap: { scale: 0.98 },
  transition: { duration: dur.base, ease: ease.out },
} as const;
