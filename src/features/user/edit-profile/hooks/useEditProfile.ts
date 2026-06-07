/**
 * useEditProfile.ts — features/user/edit-profile/hooks
 *
 * All logic for EditProfilePage:
 *  - Profile info save (name, username, avatar upload)
 *  - Password change
 *  - Avatar file preview
 *  - Error translation from Clerk error codes to Arabic
 *  - Auto-dismiss success messages
 *
 * Returns everything the component needs — the page itself
 * stays pure composition.
 */

import { useMemo, useRef, useState } from 'react';
import { useAuth, useUser } from '@clerk/clerk-react';
import { useSession } from '../../../../hooks/useSession';
import { updateMe } from '../../../auth/updateMe';


// ─────────────────────────────────────────
// Error helpers
// ─────────────────────────────────────────

type ClerkLikeError = {
  errors?: { message?: string; longMessage?: string }[];
  message?: string;
};

function getRawMessage(error: unknown): string {
  const e = error as ClerkLikeError;
  return e.errors?.[0]?.longMessage || e.errors?.[0]?.message || e.message || 'حدث خطأ غير متوقع';
}

const ERROR_MAP: Record<string, string> = {
  'Username must be between 4 and 64 characters long.': 'يجب أن يكون اسم المستخدم بين 4 و 64 حرفاً.',
  'That username is taken. Please try another.':        'اسم المستخدم مستخدم بالفعل، جرّبي اسماً آخر.',
  'Password is incorrect':                              'كلمة المرور الحالية غير صحيحة.',
  'Password is too short':                              'كلمة المرور قصيرة جداً.',
  'Password has been found in an online data breach':   'كلمة المرور غير آمنة، يرجى اختيار كلمة مرور أخرى.',
  'Enter a valid email address.':                       'يرجى إدخال بريد إلكتروني صحيح.',
};

function translateError(err: unknown): string {
  const raw = getRawMessage(err);
  return ERROR_MAP[raw] ?? raw;
}

// ─────────────────────────────────────────
// Hook
// ─────────────────────────────────────────

export function useEditProfile() {
  const { appUser, refreshUser } = useSession();
  const { getToken } = useAuth();
  const { user: clerkUser } = useUser();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // ── Profile info fields ──
  const [name,     setName]     = useState(appUser?.name        || clerkUser?.fullName  || '');
  const [username, setUsername] = useState(clerkUser?.username  || '');

  // Preview URL — starts as current avatar, replaced by local file preview
  const [profileImage, setProfileImage] = useState(
    appUser?.profile_image || clerkUser?.imageUrl || '',
  );
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  // ── Password fields ──
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword,     setNewPassword]     = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // ── UI state ──
  const [isSavingProfile,  setIsSavingProfile]  = useState(false);
  const [isSavingSecurity, setIsSavingSecurity] = useState(false);
  const [error,            setError]            = useState('');
  const [success,          setSuccess]          = useState('');

  // Fallback avatar when no image set
  const displayAvatar = useMemo(() =>
    profileImage || `https://ui-avatars.com/api/?name=${encodeURIComponent(name || 'User')}&background=f2c4b4&color=4a2c1a`,
    [profileImage, name],
  );

  const showSuccess = (msg: string) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(''), 2500);
  };

  // ── Avatar file selection ──────────────────────────────────

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    // Show local preview immediately without waiting for upload
    const reader = new FileReader();
    reader.onloadend = () => setProfileImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  // ── Save profile info ──────────────────────────────────────

  const saveProfileInfo = async () => {
    setIsSavingProfile(true);
    setError('');
    try {
      let avatarUrl = profileImage || null;

      // Upload avatar to Clerk if a new file was selected
      if (avatarFile && clerkUser) {
        await clerkUser.setProfileImage({ file: avatarFile });
        await clerkUser.reload();
        // Brief delay for Clerk CDN propagation, then reload again
        await new Promise(res => setTimeout(res, 500));
        await clerkUser.reload();
        avatarUrl = clerkUser.imageUrl || avatarUrl;
        setProfileImage(clerkUser.imageUrl || avatarUrl || '');
        setAvatarFile(null);
      }

      await updateMe(getToken, { name, username, profile_image: avatarUrl });
      await refreshUser();
      showSuccess('تم حفظ معلومات الحساب بنجاح');
    } catch (err: unknown) {
      setError(translateError(err));
    } finally {
      setIsSavingProfile(false);
    }
  };

  // ── Change password ────────────────────────────────────────

  const savePassword = async () => {
    if (!clerkUser) return;
    setIsSavingSecurity(true);
    setError('');
    try {
      if (!newPassword || !confirmPassword) throw new Error('يرجى إدخال كلمة المرور الجديدة وتأكيدها');
      if (newPassword !== confirmPassword)   throw new Error('كلمتا المرور غير متطابقتين');

      await clerkUser.updatePassword({ currentPassword, newPassword, signOutOfOtherSessions: true });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showSuccess('تم تغيير كلمة المرور بنجاح');
    } catch (err: unknown) {
      setError(translateError(err));
    } finally {
      setIsSavingSecurity(false);
    }
  };

  return {
    // Avatar
    displayAvatar, fileInputRef, handleImageUpload,
    onUploadClick: () => fileInputRef.current?.click(),
    // Profile info
    name,     setName,
    username, setUsername,
    isSavingProfile, saveProfileInfo,
    // Password
    currentPassword, setCurrentPassword,
    newPassword,     setNewPassword,
    confirmPassword, setConfirmPassword,
    isSavingSecurity, savePassword,
    // Feedback
    error, success,
  };
}