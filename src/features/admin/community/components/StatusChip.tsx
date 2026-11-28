/**
 * StatusChip.tsx — admin/community/components
 */

import React from 'react';
import { STATUS_META, type StatusKey } from '../../../community/format';
import styles from '../adminCommunity.module.css';

const StatusChip: React.FC<{ status: StatusKey }> = ({ status }) => {
  const meta = STATUS_META[status];
  return <span className={`${styles.chip} ${styles[`chip_${meta.tone}`]}`}>{meta.label}</span>;
};

export default StatusChip;
