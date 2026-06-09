/**
 * ProfileInfoSection.tsx — features/user/edit-profile/components
 *
 * The "المعلومات الشخصية" section card on EditProfilePage.
 * Contains name + username fields, save button, and inline feedback.
 */

import React from 'react';
import shared from '../../shared/styles/user.module.css';
import AlertBanner from '../../shared/components/AlertBanner';

interface Props {
  name: string;
  username: string;
  saving: boolean;
  error: string;
  success: string;
  onNameChange: (v: string) => void;
  onUsernameChange: (v: string) => void;
  onSave: () => void;
}

const ProfileInfoSection: React.FC<Props> = ({
  name, username, saving, error, success,
  onNameChange, onUsernameChange, onSave,
}) => (
  <section className={shared.sectionCard}>
    <div className={shared.sectionHead}>
      <div className={shared.sectionTitle}>👤 المعلومات الشخصية</div>
      <span className={shared.sectionHint}>الاسم واسم المستخدم</span>
    </div>

    <div className={shared.fieldsGrid}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <label className={shared.label}>الاسم المفضل</label>
        <input
          className={shared.input}
          value={name}
          onChange={e => onNameChange(e.target.value)}
          placeholder="كيف نحب أن نناديكِ؟"
          autoComplete="name"
        />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <label className={shared.label}>اسم المستخدم</label>
        <input
          className={shared.input}
          value={username}
          onChange={e => onUsernameChange(e.target.value)}
          placeholder="username"
          autoComplete="username"
          autoCapitalize="none"
        />
      </div>
    </div>

    {/* Inline feedback — scoped to this section */}
    <AlertBanner type="error"   message={error}   />
    <AlertBanner type="success" message={success} />

    <div className={shared.sectionActions}>
      <button className={shared.btnPrimary} disabled={saving} onClick={onSave}>
        {saving
          ? <><span className={shared.spinner} />جاري الحفظ...</>
          : <>💾 حفظ المعلومات</>}
      </button>
    </div>
  </section>
);

export default ProfileInfoSection;