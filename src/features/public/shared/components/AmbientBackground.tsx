/**
 * AmbientBackground.tsx — features/public/shared/components
 *
 * The animated ambient background used by LandingPage and AuthPage.
 * Renders floating blurred colour orbs and drifting particles.
 *
 * Both pages used identical orb/particle definitions — they now
 * live here so changes to the animation affect both at once.
 *
 * Props:
 *   variant — "landing" uses softer colours; "auth" uses slightly
 *             more saturated rose tones. Defaults to "landing".
 */

import React from 'react';
import { motion } from 'framer-motion';

interface OrbDef {
  top: string; left: string;
  w: string; h: string;
  color: string;
  dur: number; delay: number;
}

interface ParticleDef {
  top: string; left: string;
  size: number; delay: number; dur: number;
}

const LANDING_ORBS: OrbDef[] = [
  { top: '8%',  left: '60%',  w: '55vw', h: '55vw', color: 'rgba(214, 194, 177,0.22)', dur: 22, delay: 0 },
  { top: '55%', left: '-10%', w: '60vw', h: '60vw', color: 'rgba(214, 194, 177,0.18)', dur: 28, delay: 4 },
  { top: '70%', left: '55%',  w: '40vw', h: '40vw', color: 'rgba(227, 208, 193,0.15)', dur: 18, delay: 8 },
];

const AUTH_ORBS: OrbDef[] = [
  { top: '8%',  left: '60%',  w: '55vw', h: '55vw', color: 'rgba(201, 176, 155,0.24)',  dur: 22, delay: 0 },
  { top: '55%', left: '-10%', w: '60vw', h: '60vw', color: 'rgba(214, 194, 177,0.18)', dur: 28, delay: 4 },
  { top: '70%', left: '55%',  w: '40vw', h: '40vw', color: 'rgba(214, 194, 177,0.15)', dur: 18, delay: 8 },
];

const PARTICLES: ParticleDef[] = [
  { top: '22%', left: '12%', size: 5, delay: 0,   dur: 14 },
  { top: '65%', left: '78%', size: 7, delay: 3,   dur: 19 },
  { top: '38%', left: '88%', size: 4, delay: 6,   dur: 16 },
  { top: '82%', left: '25%', size: 6, delay: 1.5, dur: 21 },
  { top: '15%', left: '50%', size: 3, delay: 9,   dur: 13 },
];

interface Props {
  variant?: 'landing' | 'auth';
}

const AmbientBackground: React.FC<Props> = ({ variant = 'landing' }) => {
  const orbs = variant === 'auth' ? AUTH_ORBS : LANDING_ORBS;

  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', overflow: 'hidden', zIndex: 0 }}>
      {/* Slowly drifting colour blobs */}
      {orbs.map((orb, i) => (
        <motion.div
          key={i}
          animate={{
            scale: [1, 1.12, 0.94, 1],
            x: [0, i % 2 === 0 ? 35 : -35, i % 2 === 0 ? -18 : 18, 0],
            y: [0, -25, 18, 0],
          }}
          transition={{ duration: orb.dur, repeat: Infinity, ease: 'easeInOut', delay: orb.delay }}
          style={{
            position: 'absolute',
            top: orb.top, left: orb.left,
            width: orb.w, height: orb.h,
            background: orb.color,
            borderRadius: '50%',
            filter: 'blur(80px)',
          }}
        />
      ))}

      {/* Rising floating particles */}
      {PARTICLES.map((p, i) => (
        <motion.div
          key={i}
          animate={{
            opacity: [0, 0.5, 0.3, 0.5, 0],
            y:       [0, -80, -180, -290, -400],
            x:       [0, 40, -20, 30, 0],
            scale:   [1, 1.3, 0.8, 1.1, 1],
            rotate:  [0, 90, 180, 270, 360],
          }}
          transition={{ duration: p.dur, repeat: Infinity, delay: p.delay, ease: 'easeInOut' }}
          style={{
            position: 'absolute',
            top: p.top, left: p.left,
            width: p.size, height: p.size,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(158, 35, 55,0.6) 0%, rgba(214, 194, 177,0.2) 100%)',
            filter: 'blur(1px)',
            boxShadow: '0 0 12px rgba(146, 16, 38,0.4)',
          }}
        />
      ))}
    </div>
  );
};

export default AmbientBackground;