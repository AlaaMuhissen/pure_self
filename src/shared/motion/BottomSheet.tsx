/**
 * BottomSheet.tsx — src/shared/motion
 *
 * A panel that slides up from the bottom of the screen over a dimmed page.
 * Drag the handle down (or tap outside, or press Escape) to close it; a
 * short, fast drag is enough. The page behind does not scroll while it is
 * open, and focus returns to what opened it.
 *
 * Usage: keep it mounted inside <AnimatePresence> only while open, so the
 * closing slide plays.
 *
 * Under reduced motion it appears and disappears without sliding, and the
 * drag still works for closing.
 */

import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  motion,
  useDragControls,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type PanInfo,
} from 'framer-motion';
import styles from './sheet.module.css';

interface Props {
  label: string;
  onClose: () => void;
  children: React.ReactNode;
}

const BottomSheet: React.FC<Props> = ({ label, onClose, children }) => {
  const reduce = useReducedMotion();
  const controls = useDragControls();
  const y = useMotionValue(0);
  const dim = useTransform(y, [0, 400], [1, 0]);
  const panel = useRef<HTMLDivElement>(null);
  // Parents may pass a new onClose on every render; keep the latest in a ref
  // so the effect below runs once and never steals focus from a field
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);

  // Lock page scroll, focus the panel, close on Escape, give focus back
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panel.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeRef.current(); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', onKey);
      opener?.focus?.({ preventScroll: true });
    };
  }, []);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 130 || info.velocity.y > 600) onClose();
  };

  return createPortal(
    <div className={styles.layer}>
      <motion.div
        className={styles.backdrop}
        style={{ opacity: dim }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: reduce ? 0 : 0.3 }}
        onClick={onClose}
        aria-hidden="true"
      />
      <motion.div
        ref={panel}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        style={{ y }}
        initial={reduce ? { opacity: 0 } : { y: '100%' }}
        animate={reduce ? { opacity: 1 } : { y: 0 }}
        exit={reduce ? { opacity: 0 } : { y: '100%' }}
        transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 38 }}
        drag="y"
        dragControls={controls}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 1 }}
        onDragEnd={onDragEnd}
      >
        <div className={styles.handleArea} onPointerDown={e => controls.start(e)}>
          <span className={styles.handle} />
        </div>
        <button type="button" className={styles.close} onClick={onClose} aria-label="إغلاق">✕</button>
        <div className={styles.body}>{children}</div>
      </motion.div>
    </div>,
    document.body,
  );
};

export default BottomSheet;
