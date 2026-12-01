/**
 * effects.tsx — src/shared/motion
 *
 * Motion components shared by pages (hooks are in hooks.tsx). Each one shows
 * its still, final state when the device asks for reduced motion.
 *
 *   CountUp   — a number that counts up once it comes into view
 *   InkWords  — text whose words darken one by one as it scrolls through
 */

import React, { useEffect, useRef, useState } from 'react';
import {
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
}> = ({ text, as = 'p', className, color = '#4a2c1a', faded = '#e2d0c5' }) => {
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

