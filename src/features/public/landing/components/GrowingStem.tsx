/**
 * GrowingStem.tsx — features/public/landing/components
 *
 * The landing page's one signature animation, taken from the logo: a stem
 * that grows up the side of the screen as the visitor scrolls, opening a
 * leaf at each part of the page. It follows the scroll (the visitor drives
 * it) and does nothing on its own.
 *
 * - Desktop only (hidden under 900px, where there is no free margin).
 * - Reduced motion: drawn complete, no scroll link.
 * - Decorative: aria-hidden, never takes clicks.
 */

import React from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from 'framer-motion';
import styles from '../landing.module.css';

// The stem is drawn bottom to top in a 120 × 1000 box
const STEM =
  'M60 1000 C 30 900, 92 830, 60 740 S 26 590, 62 500 S 96 340, 58 250 S 28 110, 60 0';

// Leaves: where on the stem (0 = bottom, 1 = top) and which side
const LEAVES = [
  { at: 0.14, x: 60, y: 862, side: 1, rot: -28 },
  { at: 0.3, x: 56, y: 700, side: -1, rot: 24 },
  { at: 0.46, x: 62, y: 540, side: 1, rot: -18 },
  { at: 0.62, x: 66, y: 380, side: -1, rot: 30 },
  { at: 0.78, x: 58, y: 220, side: 1, rot: -24 },
  { at: 0.92, x: 54, y: 80, side: -1, rot: 20 },
];

const LEAF = 'M0 0 C 10 -14, 34 -16, 46 -2 C 32 10, 12 10, 0 0 Z';

const Leaf: React.FC<{ progress: MotionValue<number>; leaf: (typeof LEAVES)[number]; still: boolean }> = ({ progress, leaf, still }) => {
  const scale = useTransform(progress, [leaf.at - 0.04, leaf.at + 0.06], [0, 1], { clamp: true });
  return (
    // Position lives on the outer group: Framer's scale on the inner one
    // would otherwise replace the SVG transform attribute.
    <g transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.rot}) scale(${leaf.side} 1)`}>
      {/* Grows from where it meets the stem (left end, about 60% down its box) */}
      <motion.g style={{ scale: still ? 1 : scale, originX: 0, originY: 0.6 }}>
        <path d={LEAF} fill="rgba(184, 144, 136, 0.55)" />
        <path d="M2 0 C 16 -4, 30 -4, 42 -2" stroke="rgba(126, 86, 70, 0.45)" strokeWidth="1" fill="none" />
      </motion.g>
    </g>
  );
};

const GrowingStem: React.FC = () => {
  const still = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll();
  // Smooth the scroll so the stem grows, rather than ticking with the wheel
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.6 });
  const drawn = useTransform(progress, [0, 1], [0.06, 1]);

  return (
    <div className={styles.stem} aria-hidden="true">
      <svg viewBox="0 0 120 1000" preserveAspectRatio="xMidYMid meet" className={styles.stemSvg}>
        <motion.path
          d={STEM}
          fill="none"
          stroke="rgba(126, 86, 70, 0.5)"
          strokeWidth="1.6"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          style={{ pathLength: still ? 1 : drawn }}
        />
        {LEAVES.map(l => (
          <Leaf key={l.at} leaf={l} progress={progress} still={still} />
        ))}
      </svg>
    </div>
  );
};

export default GrowingStem;
