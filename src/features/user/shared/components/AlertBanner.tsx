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
 *
 * Note: runs message through translateClerkError as a safety net so raw
 * English Clerk messages never reach the user even if a hook forgot to
 * translate beforehand.
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { translateClerkError } from '../../../../utils/translateClerkError';
import styles from '../styles/user.module.css';

interface Props {
  type: 'error' | 'success';
  message: string;
}

const AlertBanner: React.FC<Props> = ({ type, message }) => {
  /* For error banners: try to translate. For success: pass through as-is. */
  const display = type === 'error' ? translateClerkError(message) : message;

  return (
    <AnimatePresence>
      {!!display && (
        <motion.div
          className={`${styles.alert} ${type === 'error' ? styles.alertError : styles.alertSuccess}`}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
        >
          <span>{type === 'error' ? '⚠️' : '✓'}</span>
          {display}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default AlertBanner;