/**
 * AlertBanner.tsx — features/user/shared/components
 *
 * Animated error or success banner.
 * Used in both ProfilePage (cancel popup feedback)
 * and EditProfilePage (form save/error feedback).
 *
 * Props:
 *   type    — "error" | "success"
 *   message — text to display (null/empty = hidden)
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import styles from '../styles/user.module.css';

interface Props {
  type: 'error' | 'success';
  message: string;
}

const AlertBanner: React.FC<Props> = ({ type, message }) => (
  <AnimatePresence>
    {!!message && (
      <motion.div
        className={`${styles.alert} ${type === 'error' ? styles.alertError : styles.alertSuccess}`}
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
      >
        <span>{type === 'error' ? '⚠️' : '✓'}</span>
        {message}
      </motion.div>
    )}
  </AnimatePresence>
);

export default AlertBanner;