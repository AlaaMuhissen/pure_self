/**
 * ProfileCover.tsx — features/user/shared/components
 *
 * The decorative cover gradient + avatar used at the top of
 * both ProfilePage and EditProfilePage.
 *
 * The two pages differ only in avatar size and positioning:
 *  - ProfilePage:     avatar bottom-right, absolute over cover
 *  - EditProfilePage: avatar centered below cover with upload button
 *
 * Props:
 *   src          — image URL (or null for initial fallback)
 *   initial      — single character shown when no image (e.g. first letter of name)
 *   variant      — "profile" (right-aligned) | "edit" (centered + upload button)
 *   onUpload     — called when the upload button is clicked (edit variant only)
 */

import React from 'react';
import styles from '../styles/user.module.css';

interface Props {
  src?: string | null;
  initial?: string;
  variant?: 'profile' | 'edit';
  onUpload?: () => void;
}

const ProfileCover: React.FC<Props> = ({
  src, initial = '؟', variant = 'profile', onUpload,
}) => {
  const isEdit = variant === 'edit';

  return (
    <div style={{ position: 'relative' }}>
      {/* Gradient cover with leaf pattern (via ::after in CSS) */}
      <div className={styles.cover} />

      {isEdit ? (
        // Centered avatar + camera button (EditProfilePage)
        <div className={styles.avatarWrapCentered}>
          <div className={styles.avatarLg}>
            {src
              ? <img src={src} alt="profile" />
              : <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%', fontFamily: "'Amiri', serif", fontSize: '2.2rem', fontWeight: 700, color: '#860f23', background: '#fff1ec' }}>{initial}</span>
            }
          </div>
          {onUpload && (
            <button
              type="button"
              className={styles.uploadFloating}
              onClick={onUpload}
              title="رفع صورة"
            >
              📷
            </button>
          )}
        </div>
      ) : (
        // Bottom-right avatar (ProfilePage)
        <div className={styles.avatarWrap}>
          <div className={styles.avatar}>
            {src
              ? <img src={src} alt="profile" />
              : initial
            }
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfileCover;