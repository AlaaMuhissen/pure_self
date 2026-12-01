/**
 * MotionProvider.tsx — src/shared/motion
 *
 * App-wide Framer Motion settings:
 *   - reducedMotion="user": respects the device's "reduce motion" setting on
 *     every page, including animations written before this provider existed.
 *   - default transition timing from motion.ts.
 */

import React from 'react';
import { MotionConfig } from 'framer-motion';
import { dur, ease } from './motion';

export const MotionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <MotionConfig reducedMotion="user" transition={{ duration: dur.base, ease: ease.out }}>
    {children}
  </MotionConfig>
);
