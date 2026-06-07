/**
 * Animated toast notification used by every admin page.
 * Renders at screen bottom, auto-dismissed by the caller.
 *
 * Usage:
 *   const { toast, showToast } = useToast();
 *   <AdminToast toast={toast} />
 *
 * Props:
 *   toast — { msg: string; ok: boolean } | null
 *           Pass null to hide. ok=true → dark brown, ok=false → red.
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import styles from '../../shared/admin.module.css';

interface ToastState {
  msg: string;
  ok: boolean;
}

interface Props {
  toast: ToastState | null;
}

const AdminToast: React.FC<Props> = ({ toast }) => (
  <AnimatePresence>
    {toast && (
      <motion.div
        className={`${styles.toast} ${toast.ok ? styles.toastOk : styles.toastError}`}
        initial={{ opacity: 0, y: 20, scale: 0.95 }}
        animate={{ opacity: 1, y: 0,  scale: 1    }}
        exit={{    opacity: 0, y: 10              }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      >
        {toast.msg}
      </motion.div>
    )}
  </AnimatePresence>
);

export default AdminToast;