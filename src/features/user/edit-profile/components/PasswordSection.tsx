/**
 * PasswordSection.tsx — features/user/edit-profile/components
 *
 * The "كلمة المرور" section card on EditProfilePage.
 * Three password fields: current, new, confirm.
 * Inline error/success banners — feedback appears inside the card,
 * not at the page top.
 */

import React from 'react';
import shared from '../../shared/styles/user.module.css';
import AlertBanner from '../../shared/components/AlertBanner';

interface Props {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  saving: boolean;
  error: string;
  success: string;
  onCurrentChange: (v: string) => void;
  onNewChange: (v: string) => void;
  onConfirmChange: (v: string) => void;
  onSave: () => void;
}

const PasswordSection: React.FC<Props> = ({
  currentPassword, newPassword, confirmPassword, saving,
  error, success,
  onCurrentChange, onNewChange, onConfirmChange, onSave,
}) => (
  <section className={shared.sectionCard}>
    <div className={shared.sectionHead}>
      <div className={shared.sectionTitle}>🔒 كلمة المرور</div>
      <span className={shared.sectionHint}>الأمان</span>
    </div>

    <div className={shared.fieldsGrid}>
      {/* Current password — full width */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, gridColumn: '1 / -1' }}>
        <label className={shared.label}>كلمة المرور الحالية</label>
        <input
          className={shared.input}
          type="password"
          value={currentPassword}
          onChange={e => onCurrentChange(e.target.value)}
          placeholder="••••••••"
          autoComplete="current-password"
        />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <label className={shared.label}>كلمة المرور الجديدة</label>
        <input
          className={shared.input}
          type="password"
          value={newPassword}
          onChange={e => onNewChange(e.target.value)}
          placeholder="••••••••"
          autoComplete="new-password"
        />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <label className={shared.label}>تأكيد كلمة المرور</label>
        <input
          className={shared.input}
          type="password"
          value={confirmPassword}
          onChange={e => onConfirmChange(e.target.value)}
          placeholder="••••••••"
          autoComplete="new-password"
        />
      </div>
    </div>

    {/* Inline feedback — scoped to this section */}
    <AlertBanner type="error"   message={error}   />
    <AlertBanner type="success" message={success} />

    <div className={shared.sectionActions}>
      <button className={shared.btnPrimary} disabled={saving} onClick={onSave}>
        {saving
          ? <><span className={shared.spinner} />جاري التحديث...</>
          : <>تغيير كلمة المرور</>}
      </button>
    </div>
  </section>
);

export default PasswordSection;