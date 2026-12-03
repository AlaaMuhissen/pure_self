/**
 * QuickLinksCard.tsx — features/user/profile/components
 *
 * The "إعدادات سريعة" card on ProfilePage.
 * Renders a list of navigation links, each with an icon,
 * label, and animated arrow.
 *
 * Links are pre-filtered by role in useProfile — this
 * component just renders whatever it receives.
 */

import React from 'react';
import { motion } from 'framer-motion';
import styles from '../profile.module.css';

interface QuickLink {
  label: string;
  icon: string;
  onClick: () => void;
}

interface Props {
  links: QuickLink[];
}

const QuickLinksCard: React.FC<Props> = ({ links }) => (
  <div className={styles.sectionCard}>
    <div className={styles.sectionHead}>
      <span style={{ fontSize: '1rem' }}>⚙️</span>
      <span className={styles.sectionTitle}>إعدادات سريعة</span>
    </div>

    <div style={{ padding: '10px 10px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {links.map((link, i) => (
          <React.Fragment key={i}>
            <motion.button className={styles.linkRow} onClick={link.onClick} whileTap={{ scale: 0.97 }}>
              <div className={styles.linkLeft}>
                <div className={styles.linkIcon}>{link.icon}</div>
                <span>{link.label}</span>
              </div>
              <span className={styles.linkArrow}>←</span>
            </motion.button>
            {i < links.length - 1 && (
              <div style={{ height: 1, background: 'rgba(190, 160, 136, 0.12)', margin: '0 12px' }} />
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  </div>
);

export default QuickLinksCard;