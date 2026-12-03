/**
 * effects.tsx — src/shared/motion
 *
 * Motion components shared by pages (hooks are in hooks.tsx). Each one shows
 * its still, final state when the device asks for reduced motion.
 *
 *   CountUp    — a number that counts up once it comes into view
 *   InkWords   — text whose words darken one by one as it scrolls through
 *   ActivePill — the background of the selected option in a row of
 *                options; one shared element that slides between them
 *   FillBar    — a progress fill that grows to its width once in view
 *   HeartBurst — a heart that pops with flying dots (double-tap to like)
 *   Thump      — wraps an icon that bumps when `on` turns true
 *   RollNumber — a count that rolls up into place when it changes
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import styles from './effects.module.css';

/* ── CountUp ────────────────────────────────────────────── */

export const CountUp: React.FC<{ value: number; duration?: number }> = ({ value, duration = 1 }) => {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const [shown, setShown] = useState(reduce ? value : 0);

  useEffect(() => {
    if (reduce) { setShown(value); return; }
    if (!inView) return;
    const controls = animate(0, value, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: v => setShown(Math.round(v)),
    });
    return () => controls.stop();
  }, [inView, value, duration, reduce]);

  return <span ref={ref}>{shown}</span>;
};

/* ── InkWords ───────────────────────────────────────────── */

const Word: React.FC<{ progress: MotionValue<number>; from: number; to: number; text: string; color: string; faded: string }> = ({
  progress, from, to, text, color, faded,
}) => {
  const c = useTransform(progress, [from, to], [faded, color]);
  return <motion.span style={{ color: c }}>{text} </motion.span>;
};

/**
 * Words darken one by one while the block scrolls from the lower part of the
 * screen to the middle. Screen readers get the sentence as plain text.
 */
export const InkWords: React.FC<{
  text: string;
  as?: 'p' | 'blockquote';
  className?: string;
  color?: string;
  faded?: string;
}> = ({ text, as = 'p', className, color = '#530c18', faded = '#e1ccc6' }) => {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.9', 'end 0.55'] });
  const words = text.split(' ');
  const Tag = as;

  return (
    <Tag ref={ref as never} className={className}>
      <span className={styles.srOnly}>{text}</span>
      <span aria-hidden="true">
        {reduce
          ? <span style={{ color }}>{text}</span>
          : words.map((w, i) => (
              <Word
                key={i}
                text={w}
                progress={scrollYProgress}
                from={i / words.length}
                to={Math.min(1, (i + 1.5) / words.length)}
                color={color}
                faded={faded}
              />
            ))}
      </span>
    </Tag>
  );
};


/* ── ActivePill ─────────────────────────────────────────── */

/**
 * Render inside the selected button only (the button needs position:
 * relative, and its label a z-index above the pill). Every pill with the
 * same `id` is one element to Framer Motion, so it slides from the old
 * option to the new one.
 */
export const ActivePill: React.FC<{ id: string; className: string }> = ({ id, className }) => (
  <motion.span
    layoutId={id}
    className={className}
    aria-hidden="true"
    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
  />
);

/* ── FillBar ────────────────────────────────────────────── */

export const FillBar: React.FC<{ percent: number; className?: string; delay?: number }> = ({
  percent, className, delay = 0.3,
}) => {
  const reduce = useReducedMotion();
  const width = `${Math.max(0, Math.min(100, percent))}%`;
  return (
    <motion.span
      className={className}
      initial={reduce ? false : { width: 0 }}
      whileInView={{ width }}
      style={reduce ? { width } : undefined}
      viewport={{ once: true }}
      transition={{ duration: 1.2, delay, ease: [0.3, 0, 0.2, 1] }}
    />
  );
};

/* ── HeartBurst ─────────────────────────────────────────── */

const DOT_COLORS = ['#860f23', '#b63b4f', '#e0b5a7', '#9b1128'];

/**
 * Centered over its positioned parent. Mount it (with a new key) each time
 * a burst should play; it calls onDone when finished.
 */
export const HeartBurst: React.FC<{ onDone?: () => void }> = ({ onDone }) => {
  const reduce = useReducedMotion();
  useEffect(() => {
    const t = window.setTimeout(() => onDone?.(), reduce ? 0 : 900);
    return () => window.clearTimeout(t);
  }, [onDone, reduce]);
  if (reduce) return null;
  return (
    <span className={styles.burstLayer} aria-hidden="true">
      <motion.svg
        width="84" height="84" viewBox="0 0 24 24" fill="#860f23"
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: [0, 1.3, 1, 1.5], opacity: [0, 1, 1, 0], y: [0, 0, 0, -20] }}
        transition={{ duration: 0.9, times: [0, 0.2, 0.55, 1], ease: 'easeOut' }}
      >
        <path d="M12 21s-7.5-4.6-9.6-9.4C.9 8 3.1 4.5 6.6 4.5c2 0 3.5 1.1 4.4 2.5.9-1.4 2.4-2.5 4.4-2.5 3.5 0 5.7 3.5 4.2 7.1C19.5 16.4 12 21 12 21z" />
      </motion.svg>
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <motion.span
            key={i}
            className={styles.burstDot}
            style={{ background: DOT_COLORS[i % DOT_COLORS.length] }}
            initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
            animate={{ x: Math.sin(a) * 70, y: -Math.cos(a) * 70, scale: 0, opacity: 0 }}
            transition={{ duration: 0.7, delay: 0.12, ease: [0.2, 0.8, 0.3, 1] }}
          />
        );
      })}
    </span>
  );
};

/* ── Thump ──────────────────────────────────────────────── */

export const Thump: React.FC<{ on: boolean; children: React.ReactNode }> = ({ on, children }) => {
  const reduce = useReducedMotion();
  const first = useRef(true);
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (on && !reduce) setBeat(b => b + 1);
  }, [on, reduce]);
  return (
    <motion.span
      key={beat}
      className={styles.thump}
      initial={beat ? { scale: 1 } : false}
      animate={beat ? { scale: [1, 1.45, 1] } : undefined}
      transition={{ duration: 0.45, ease: [0.3, 1.5, 0.5, 1] }}
    >
      {children}
    </motion.span>
  );
};

/* ── RollNumber ─────────────────────────────────────────── */

export const RollNumber: React.FC<{ value: string }> = ({ value }) => {
  const reduce = useReducedMotion();
  if (reduce) return <>{value}</>;
  return (
    <span className={styles.roll}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={value}
          className={styles.rollItem}
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '-100%', opacity: 0 }}
          transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
};
