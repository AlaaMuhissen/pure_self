/**
 * ContentAccessPanel.tsx — features/users/components
 *
 * Animated expandable panel showing all content items
 * with a grant/revoke toggle for each one.
 *
 * Rendered inside UserCard — toggled by the "Special content" button.
 *
 * Props:
 *   isOpen         — whether the panel is visible
 *   userId         — used to build the loading key for accessUpdating
 *   contents       — full content library
 *   accessSet      — Set of content ids this user currently has access to
 *   accessUpdating — "userId-contentId" key while a toggle is in flight
 *   onToggle       — called with contentId when user clicks grant/revoke
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { ContentRow } from '../../../../types';
import styles from '../users.module.css';
import { formatPrice } from '../../../../lib/currency';

interface Props {
  isOpen: boolean;
  userId: string;
  contents: ContentRow[];
  accessSet: Set<string>;
  accessUpdating: string | null;
  onToggle: (contentId: string) => void;
}

const ContentAccessPanel: React.FC<Props> = ({
  isOpen, userId, contents, accessSet, accessUpdating, onToggle,
}) => (
  <AnimatePresence>
    {isOpen && (
      <motion.div
        className={styles.accessPanel}
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 'auto' }}
        exit={{    opacity: 0, height: 0    }}
      >
        <div className={styles.accessTitle}>منح وصول لمحتوى محدد</div>

        {contents.map(content => {
          const hasAccess = accessSet?.has(content.id);
          const key       = `${userId}-${content.id}`;

          return (
            <div key={content.id} className={styles.contentRow}>
              <div className={styles.contentInfo}>
                <div className={styles.contentTitle}>{content.title}</div>
                <div className={styles.contentMeta}>
                  {content.type} · {content.is_free ? 'مجاني' : formatPrice(content.price, content.currency)}
                </div>
              </div>

              <button
                className={`${styles.contentToggle} ${hasAccess ? styles.contentToggleActive : ''}`}
                disabled={accessUpdating === key}
                onClick={() => onToggle(content.id)}
              >
                {accessUpdating === key
                  ? '...'
                  : hasAccess ? 'إزالة الوصول' : 'منح الوصول'
                }
              </button>
            </div>
          );
        })}
      </motion.div>
    )}
  </AnimatePresence>
);

export default ContentAccessPanel;