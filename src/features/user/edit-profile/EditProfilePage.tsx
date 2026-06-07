/**
 * EditProfilePage.tsx — features/user/edit-profile
 *
 * Account settings page. Two-column layout:
 *  - Left: sticky side card with live avatar + name preview
 *  - Right: main card with section cards for each setting area
 *
 * No logic here — everything lives in useEditProfile.
 *
 * Tree:
 *   EditProfilePage
 *   ├── useEditProfile      — all form state + save handlers
 *   ├── ProfileCover        (shared) — edit variant (centered + upload)
 *   ├── AlertBanner         (shared) — error / success feedback
 *   ├── ProfileInfoSection  — name + username
 *   ├── EmailSection        — change or add email (Clerk-powered, with OTP)
 *   ├── PasswordSection     — change password
 *   └── DangerSection       — back + account deletion note
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

import { useEditProfile }    from './hooks/useEditProfile';
import ProfileCover          from '../shared/components/ProfileCover';
import AlertBanner           from '../shared/components/AlertBanner';
import ProfileInfoSection    from './components/ProfileInfoSection';
import EmailSection          from './components/EmailSection';
import PasswordSection       from './components/PasswordSection';
import DangerSection         from './components/DangerSection';

import styles from './edit-profile.module.css';

const EditProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const p = useEditProfile();

  return (
    <div className={styles.root}>
      <div className={styles.shell}>

        {/* ══ Side card — avatar + name preview ══ */}
        <motion.aside
          className={styles.sideCard}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          {/* Cover with centered editable avatar */}
          <ProfileCover
            src={p.displayAvatar}
            initial={p.name?.charAt(0) ?? '؟'}
            variant="edit"
            onUpload={p.onUploadClick}
          />

          {/* Hidden file input — triggered by upload button */}
          <input
            ref={p.fileInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={p.handleImageUpload}
          />

          <div className={styles.sideBody}>
            <div>
              <div className={styles.sideName}>{p.name || 'حسابي'}</div>
              <div className={styles.sideUsername}>
                {p.username ? `@${p.username}` : 'بدون اسم مستخدم'}
              </div>
            </div>
            <button type="button" className={styles.uploadBtn} onClick={p.onUploadClick}>
              رفع صورة جديدة
            </button>
          </div>
        </motion.aside>

        {/* ══ Main card — settings sections ══ */}
        <motion.main
          className={styles.mainCard}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.05 }}
        >
          {/* Page header */}
          <div className={styles.pageHead}>
            <div>
              <h1 className={styles.pageTitle}>إعدادات الحساب</h1>
              <p className={styles.pageSubtitle}>
                عدّلي معلوماتكِ الشخصية، الأمان، والمظهر بطريقة سهلة وآمنة.
              </p>
            </div>
            <button type="button" className={styles.backBtn} onClick={() => navigate('/profile')}>
              ←
            </button>
          </div>

          {/* Feedback banners */}
          <AlertBanner type="error"   message={p.error}   />
          <AlertBanner type="success" message={p.success} />

          {/* Profile info */}
          <ProfileInfoSection
            name={p.name}
            username={p.username}
            saving={p.isSavingProfile}
            onNameChange={p.setName}
            onUsernameChange={p.setUsername}
            onSave={p.saveProfileInfo}
          />

          {/* Email — change or add via Clerk (self-contained, no hook needed) */}
          <EmailSection />

          {/* Password */}
          <PasswordSection
            currentPassword={p.currentPassword}
            newPassword={p.newPassword}
            confirmPassword={p.confirmPassword}
            saving={p.isSavingSecurity}
            onCurrentChange={p.setCurrentPassword}
            onNewChange={p.setNewPassword}
            onConfirmChange={p.setConfirmPassword}
            onSave={p.savePassword}
          />

          {/* Danger zone */}
          <DangerSection />

        </motion.main>
      </div>
    </div>
  );
};

export default EditProfilePage;