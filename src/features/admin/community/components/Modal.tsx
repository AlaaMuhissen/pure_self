/**
 * Modal.tsx — admin/community/components
 *
 * Accessible modal built on the shared admin modal styles: closes on Escape
 * (top-most modal only) and backdrop click, and restores focus on close.
 */

import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import shared from '../../shared/admin.module.css';

interface Props {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}

// Open modals, innermost last: Escape closes only the top one.
const stack: symbol[] = [];

const Modal: React.FC<Props> = ({ title, onClose, children, className }) => {
  const ref = useRef<HTMLDivElement>(null);
  // Parents pass inline onClose functions; keep the latest one in a ref so the
  // mount effect (focus, Escape, scroll lock) runs once and never re-focuses
  // the dialog while someone is typing inside it.
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);

  useEffect(() => {
    const id = Symbol('modal');
    stack.push(id);
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && stack[stack.length - 1] === id) closeRef.current();
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      stack.splice(stack.indexOf(id), 1);
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, []);

  return (
    <motion.div
      className={shared.modalBackdrop}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`${shared.modal} ${className ?? ''}`}
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className={shared.modalHeader}>
          <div className={shared.modalTitle}>{title}</div>
          <button className={shared.modalClose} onClick={onClose} aria-label="إغلاق">×</button>
        </div>
        {children}
      </motion.div>
    </motion.div>
  );
};

export default Modal;
