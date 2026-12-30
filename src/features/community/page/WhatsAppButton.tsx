/**
 * WhatsAppButton.tsx — features/community/page
 *
 * Join / renew button. With a WhatsApp link it is a real link to wa.me, so
 * the tap itself opens WhatsApp: phones, Instagram and Facebook in-app
 * browsers never block it. The request is saved at the same time.
 * Without a link (no number set yet) it only saves the request.
 */

import React from 'react';
import styles from './community.module.css';

interface Props {
  link: string | null | undefined;
  label: string;
  disabled?: boolean;
  busy?: boolean;
  /** Saves the request; told whether WhatsApp is opening. */
  onSave: (opensWhatsapp: boolean) => void;
}

const WhatsAppButton: React.FC<Props> = ({ link, label, disabled, busy, onSave }) => {
  if (link && !disabled) {
    return (
      <a
        className={styles.btnPrimary}
        href={link}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => onSave(true)}
      >
        {busy ? <span className={styles.spinner} /> : null}
        {label}
      </a>
    );
  }
  return (
    <button className={styles.btnPrimary} onClick={() => onSave(false)} disabled={disabled || busy}>
      {busy ? <span className={styles.spinner} /> : null}
      {label}
    </button>
  );
};

export default WhatsAppButton;
