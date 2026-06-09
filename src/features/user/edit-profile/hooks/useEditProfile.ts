/**
 * useEditProfile.ts — features/user/edit-profile/hooks
 */

import { useMemo, useRef, useState } from 'react';
import { useAuth, useUser } from '@clerk/clerk-react';
import { useSession } from '../../../../hooks/useSession';
import { updateMe } from '../../../auth/updateMe';
import { CLERK_ERRORS } from '../../../../constants';

// ─────────────────────────────────────────
// Error helpers
// ─────────────────────────────────────────

type ClerkLikeError = {
  errors?: { message?: string; longMessage?: string }[];
  message?: string;
};

type ZodIssue = {
  path?: string[];
  message?: string;
};

/* Zod messages from the API schema */
const BACKEND_ERRORS: Record<string, string> = {
  'String must contain at least 4 character(s)': 'يجب أن يكون اسم المستخدم 4 أحرف على الأقل.',
  'String must contain at least 1 character(s)': 'لا يمكن ترك هذا الحقل فارغاً.',
  'String must contain at most 64 character(s)': 'يجب أن يكون اسم المستخدم 64 حرفاً على الأكثر.',
  'Invalid email':                                'يرجى إدخال بريد إلكتروني صحيح.',
};

/**
 * Translate any error to a user-facing Arabic string.
 *
 * Priority order:
 *  1. Clerk error object  → { errors:[{ longMessage, message }] }
 *  2. Backend JSON wrap   → { success:false, error: "..." }
 *     2a. error is a Zod issues array  → translate via BACKEND_ERRORS
 *     2b. error is a plain string      → translate via CLERK_ERRORS or BACKEND_ERRORS
 *  3. Plain Error.message              → translate via CLERK_ERRORS or BACKEND_ERRORS
 */
function translateError(err: unknown): string {
  const e = err as ClerkLikeError;

  /* ── 1. Clerk SDK error object ── */
  const clerkMsg = e.errors?.[0]?.longMessage || e.errors?.[0]?.message;
  if (clerkMsg) {
    return CLERK_ERRORS[clerkMsg] ?? clerkMsg;
  }

  const msg = e.message || '';
  if (!msg) return 'حدث خطأ غير متوقع';

  /* ── 2. Try to unwrap backend JSON: {"success":false,"error":"..."} ── */
  try {
    const outer = JSON.parse(msg) as { error?: string };
    const inner = outer?.error ?? msg;

    /* 2a. Inner is a Zod issues array */
    try {
      const issues = JSON.parse(inner) as ZodIssue[];
      if (Array.isArray(issues) && issues.length > 0) {
        const zodMsg = issues[0].message ?? '';
        return BACKEND_ERRORS[zodMsg] ?? CLERK_ERRORS[zodMsg] ?? zodMsg;
      }
    } catch { /* not an array */ }

    /* 2b. Inner is a plain string — check all translation maps */
    const plain = typeof inner === 'string' ? inner.trim() : '';
    if (plain) {
      return CLERK_ERRORS[plain] ?? BACKEND_ERRORS[plain] ?? plain;
    }
  } catch { /* msg was not JSON */ }

  /* ── 3. Plain Error.message ── */
  return CLERK_ERRORS[msg] ?? BACKEND_ERRORS[msg] ?? msg;
}

// ─────────────────────────────────────────
// Hook
// ─────────────────────────────────────────

export function useEditProfile() {
  const { appUser, refreshUser } = useSession();
  const { getToken } = useAuth();
  const { user: clerkUser } = useUser();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name,     setName]     = useState(appUser?.name        || clerkUser?.fullName  || '');
  const [username, setUsername] = useState(clerkUser?.username  || '');
  const [profileImage, setProfileImage] = useState(
    appUser?.profile_image || clerkUser?.imageUrl || '',
  );
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword,     setNewPassword]     = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [isSavingProfile,  setIsSavingProfile]  = useState(false);
  const [isSavingSecurity, setIsSavingSecurity] = useState(false);

  const [profileError,    setProfileError]    = useState('');
  const [profileSuccess,  setProfileSuccess]  = useState('');
  const [passwordError,   setPasswordError]   = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  const displayAvatar = useMemo(() =>
    profileImage || `https://ui-avatars.com/api/?name=${encodeURIComponent(name || 'User')}&background=f2c4b4&color=4a2c1a`,
    [profileImage, name],
  );

  const showProfileSuccess = (msg: string) => {
    setProfileSuccess(msg);
    setTimeout(() => setProfileSuccess(''), 2500);
  };

  const showPasswordSuccess = (msg: string) => {
    setPasswordSuccess(msg);
    setTimeout(() => setPasswordSuccess(''), 2500);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setProfileImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  const saveProfileInfo = async () => {
    setIsSavingProfile(true);
    setProfileError('');
    try {
      let avatarUrl = profileImage || null;

      if (avatarFile && clerkUser) {
        await clerkUser.setProfileImage({ file: avatarFile });
        await clerkUser.reload();
        await new Promise(res => setTimeout(res, 500));
        await clerkUser.reload();
        avatarUrl = clerkUser.imageUrl || avatarUrl;
        setProfileImage(clerkUser.imageUrl || avatarUrl || '');
        setAvatarFile(null);
      }

      await updateMe(getToken, { name, username, profile_image: avatarUrl });
      await refreshUser();
      showProfileSuccess('تم حفظ معلومات الحساب بنجاح ✓');
    } catch (err: unknown) {
      setProfileError(translateError(err));
    } finally {
      setIsSavingProfile(false);
    }
  };

  const savePassword = async () => {
    if (!clerkUser) return;
    setIsSavingSecurity(true);
    setPasswordError('');
    try {
      if (!newPassword || !confirmPassword)
        throw new Error('يرجى إدخال كلمة المرور الجديدة وتأكيدها');
      if (newPassword !== confirmPassword)
        throw new Error('كلمتا المرور غير متطابقتين');

      await clerkUser.updatePassword({ currentPassword, newPassword, signOutOfOtherSessions: true });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showPasswordSuccess('تم تغيير كلمة المرور بنجاح ✓');
    } catch (err: unknown) {
      setPasswordError(translateError(err));
    } finally {
      setIsSavingSecurity(false);
    }
  };

  return {
    displayAvatar, fileInputRef, handleImageUpload,
    onUploadClick: () => fileInputRef.current?.click(),
    name,     setName,
    username, setUsername,
    isSavingProfile, saveProfileInfo,
    profileError, profileSuccess,
    currentPassword, setCurrentPassword,
    newPassword,     setNewPassword,
    confirmPassword, setConfirmPassword,
    isSavingSecurity, savePassword,
    passwordError, passwordSuccess,
  };
}