/**
 * StarRow.tsx — features/content/shared/components
 *
 * Renders a row of 5 interactive or readonly star icons.
 *
 * Used in:
 *  - ContentDetailPage  — inline review form + review list
 *  - ContentReviewsPage — review form + review list
 *
 * Props:
 *   value     — current rating (1–5). 0 = nothing selected.
 *   onChange  — called with the clicked star value. Omit for readonly.
 *   readonly  — disables hover/click. Default false.
 *   size      — CSS font-size for each star. Default "1.4rem".
 */

import React, { useState } from 'react';
import styles from '../content.module.css';

interface Props {
  value: number;
  onChange?: (v: number) => void;
  readonly?: boolean;
  size?: string;
}

const StarRow: React.FC<Props> = ({ value, onChange, readonly = false, size = '1.4rem' }) => {
  // Local hover state so we can show a preview while hovering
  const [hovered, setHovered] = useState(0);

  return (
    <div className={styles.starRow}>
      {[1, 2, 3, 4, 5].map(n => (
        <span
          key={n}
          className={styles.star}
          onClick={() => !readonly && onChange?.(n)}
          onMouseEnter={() => !readonly && setHovered(n)}
          onMouseLeave={() => !readonly && setHovered(0)}
          style={{
            fontSize: size,
            // Filled if <= hovered (preview) or <= value (committed)
            color: n <= (hovered || value) ? '#F59E0B' : 'rgba(158, 35, 55,0.18)',
            cursor: readonly ? 'default' : 'pointer',
          }}
        >
          ★
        </span>
      ))}
    </div>
  );
};

export default StarRow;