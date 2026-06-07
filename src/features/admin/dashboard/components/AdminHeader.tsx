/**
 *
 * The page header card used by every admin page.
 * Renders the decorative cover gradient, eyebrow label,
 * page title, subtitle, and an optional action slot
 * (e.g. an "Add" button or a "Back" button).
 *
 * Props:
 *   title     — main page title (Arabic, Amiri font)
 *   subtitle  — small description below the title
 *   action    — optional React node rendered on the right side
 */

import React from 'react';
import styles from '../../shared/admin.module.css';

interface Props {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}

const AdminHeader: React.FC<Props> = ({ title, subtitle, action }) => (
  <div className={styles.headerCard}>
    <div className={styles.headerCover} />
    <div className={styles.headerBody}>
      <div>
        <div className={styles.eyebrow}>لوحة الإدارة</div>
        <h1 className={styles.pageTitle}>{title}</h1>
        {subtitle && <p className={styles.pageSubtitle}>{subtitle}</p>}
      </div>
      {action}
    </div>
  </div>
);

export default AdminHeader;