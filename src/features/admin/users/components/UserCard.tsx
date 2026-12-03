/**
 * UserCard.tsx — features/users/components
 *
 * Displays a single user card with:
 *  - Avatar (image or initial fallback)
 *  - Name, email, username
 *  - Role badge + subscription badge
 *  - Subscription toggle button
 *  - "Special content" button that expands the ContentAccessPanel
 *
 * Props are intentionally flat (no nested objects) so the parent
 * can pass callbacks without wrapping them.
 */

import React from 'react';
import { motion } from 'framer-motion';
import type { UserRow, ContentRow } from '../../../../types';
import shared from '../../shared/admin.module.css';
import styles from '../users.module.css';
import ContentAccessPanel from './ContentAccessPanel';

const ROLE_META: Record<string, { label: string; bg: string; color: string }> = {
  admin:      { label: 'مديرة',  bg: 'rgba(79, 21, 27,0.1)',    color: '#4f151b' },
  specialist: { label: 'مختصة', bg: 'rgba(113, 30, 38,0.09)',  color: '#711e26' },
  user:       { label: 'عضوة',  bg: 'rgba(150, 85, 87,0.09)', color: '#945558' },
};

interface Props {
  user: UserRow;
  index: number;
  // Subscription
  isUpdating: boolean;
  onToggleSubscription: (user: UserRow) => void;
  // Content access panel
  isAccessOpen: boolean;
  onToggleAccess: () => void;
  contents: ContentRow[];
  accessSet: Set<string>;
  accessUpdating: string | null;
  onToggleContentAccess: (contentId: string) => void;
}

const UserCard: React.FC<Props> = ({
  user, index,
  isUpdating, onToggleSubscription,
  isAccessOpen, onToggleAccess,
  contents, accessSet, accessUpdating, onToggleContentAccess,
}) => {
  const roleMeta = ROLE_META[user.role] ?? ROLE_META.user;

  return (
    <motion.div
      className={styles.card}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      layout
      transition={{ delay: index * 0.04, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* ── Top row: avatar + info + badges ── */}
      <div className={styles.cardTop}>
        {user.profile_image
          ? <img src={user.profile_image} className={styles.avatar} alt="" />
          : <div className={styles.avatarFallback}>{user.name?.charAt(0) ?? '?'}</div>
        }

        <div className={styles.userInfo}>
          <div className={styles.userName}>{user.name}</div>
          <div className={styles.userEmail}>{user.email}</div>
          <div className={styles.userUsername}>@{user.username}</div>
        </div>

        <div className={styles.badges}>
          <span className={styles.roleBadge} style={{ background: roleMeta.bg, color: roleMeta.color }}>
            {roleMeta.label}
          </span>
          <span className={`${styles.subBadge} ${user.subscription_active ? styles.subOn : styles.subOff}`}>
            {user.subscription_active ? 'مشتركة ✓' : 'غير مشتركة'}
          </span>
        </div>
      </div>

      <div className={styles.divider} />

      {/* ── Actions row ── */}
      <div className={styles.actions}>
        <span className={styles.joinedDate}>
          انضمت:{' '}
          {new Date(user.created_at).toLocaleDateString('ar-SA', {
            year: 'numeric', month: 'short', day: 'numeric',
          })}
        </span>

        {/* Subscription toggle */}
        <motion.button
          className={`${styles.toggleBtn} ${user.subscription_active ? styles.toggleOff : styles.toggleOn}`}
          onClick={() => onToggleSubscription(user)}
          disabled={isUpdating}
          whileTap={{ scale: 0.94 }}
        >
          {isUpdating
            ? <span className={`${shared.spinner} ${user.subscription_active ? shared.spinnerDark : ''}`} />
            : <span>{user.subscription_active ? '⛔' : '✅'}</span>
          }
          {isUpdating
            ? 'جاري التحديث...'
            : user.subscription_active ? 'إيقاف الاشتراك' : 'تفعيل الاشتراك'
          }
        </motion.button>

        {/* Content access toggle */}
        <motion.button
          className={styles.accessBtn}
          onClick={onToggleAccess}
          whileTap={{ scale: 0.94 }}
        >
          🎁 محتوى خاص
        </motion.button>
      </div>

      {/* ── Expandable content access panel ── */}
      <ContentAccessPanel
        isOpen={isAccessOpen}
        userId={user.id}
        contents={contents}
        accessSet={accessSet}
        accessUpdating={accessUpdating}
        onToggle={onToggleContentAccess}
      />
    </motion.div>
  );
};

export default UserCard;