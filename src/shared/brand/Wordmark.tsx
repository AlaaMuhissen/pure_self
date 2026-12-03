/**
 * Wordmark.tsx — src/shared/brand
 *
 * "Lubna Space" in English, set in Cormorant Garamond like the logo's
 * lettering, with the logo's small four-point star between the words.
 * Used only where the name itself is needed: the top bar, the sign-in page
 * and the landing hero. Everywhere else the text says "the library", "the
 * community", "the team" without the name.
 *
 *   size: 'nav' (top bar), 'md' (sign-in), 'hero' (landing)
 */

import React from 'react';
import styles from './brand.module.css';

const Star: React.FC = () => (
  <svg className={styles.star} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M12 0c.6 6.4 5.6 11.4 12 12-6.4.6-11.4 5.6-12 12-.6-6.4-5.6-11.4-12-12C6.4 11.4 11.4 6.4 12 0z" />
  </svg>
);


const Wordmark: React.FC<{ size?: 'nav' | 'md' | 'hero'; className?: string }> = ({ size = 'nav', className }) => (
  <span className={`${styles.wordmark} ${styles[size]} ${className ?? ''}`} lang="en" dir="ltr">
    Lubna<Star /> Space
  </span>
);

export { Star as BrandStar };
export default Wordmark;
