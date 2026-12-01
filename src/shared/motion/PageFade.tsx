/**
 * PageFade.tsx — src/shared/motion
 *
 * A short fade when the route changes, so pages don't snap in.
 *
 * Opacity only, on purpose: a transform on this wrapper would become the
 * containing block for every position:fixed element inside the page
 * (backgrounds, the video screen mode, toasts) and make them jump while the
 * animation runs. There is no exit animation, so navigation never waits.
 */

import React from 'react';
import { motion } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { dur, ease } from './motion';

export const PageFade: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { pathname } = useLocation();
  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: dur.base, ease: ease.out }}
    >
      {children}
    </motion.div>
  );
};
