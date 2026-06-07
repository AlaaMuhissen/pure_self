/**
 * useForgotPassword.ts — features/public/auth/hooks
 *
 * Clerk reset-password flow (username OR email as identifier):
 *
 *  Step 1 — "identifier"
 *    signIn.create({ strategy: 'reset_password_email_code', identifier })
 *    → Clerk sends a 6-digit code to the email linked to that account
 *
 *  Step 2 — "code"
 *    signIn.attemptFirstFactor({ strategy: 'reset_password_email_code', code })
 *    → verifies the code; on success status becomes 'needs_new_password'
 *
 *  Step 3 — "new_password"
 *    signIn.resetPassword({ password, signOutOfOtherSessions: true })
 *    → sets the new password and completes sign-in
 *    → call setActive({ session: signIn.createdSessionId }) to log user in
 */

import { useState } from 'react';
import { useSignIn } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';

export type ForgotStep = 'identifier' | 'code' | 'new_password' | 'done';

interface ClerkError {
  errors?: { code?: string; message: string }[];
}
function clerkMsg(err: unknown, fallback: string): string {
  const e = err as ClerkError;
  return e?.errors?.[0]?.message ?? fallback;
}

export function useForgotPassword() {
  const { signIn, isLoaded, setActive } = useSignIn();
  const navigate = useNavigate();

  const [step, setStep]               = useState<ForgotStep>('identifier');
  const [identifier, setIdentifier]   = useState('');
  const [code, setCode]               = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPwd, setConfirmPwd]   = useState('');
  const [showPwd, setShowPwd]         = useState(false);
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState('');

  const reset = () => {
    setStep('identifier');
    setIdentifier(''); setCode('');
    setNewPassword(''); setConfirmPwd('');
    setError('');
  };

  /* ── Step 1: send reset code ── */
  const handleSendCode = async () => {
    setError('');
    if (!identifier.trim()) { setError('يرجى إدخال اسم المستخدمة أو البريد الإلكتروني.'); return; }
    if (!isLoaded || !signIn) return;

    setLoading(true);
    try {
      await signIn.create({
        strategy: 'reset_password_email_code',
        identifier: identifier.trim(),
      });
      setStep('code');
    } catch (err) {
      setError(clerkMsg(err, 'لم يتم العثور على الحساب. تحققي من المعلومات.'));
    } finally {
      setLoading(false);
    }
  };

  /* ── Step 2: verify code ── */
  const handleVerifyCode = async () => {
    setError('');
    if (!code.trim()) { setError('يرجى إدخال رمز التحقق.'); return; }
    if (!isLoaded || !signIn) return;

    setLoading(true);
    try {
      const result = await signIn.attemptFirstFactor({
        strategy: 'reset_password_email_code',
        code: code.trim(),
      });
      if (result.status === 'needs_new_password') {
        setStep('new_password');
      } else {
        setError('رمز التحقق غير صحيح. حاولي مرة أخرى.');
      }
    } catch (err) {
      setError(clerkMsg(err, 'رمز التحقق غير صحيح.'));
    } finally {
      setLoading(false);
    }
  };

  /* ── Step 3: set new password ── */
  const handleResetPassword = async () => {
    setError('');
    if (!newPassword.trim()) { setError('يرجى إدخال كلمة المرور الجديدة.'); return; }
    if (newPassword.length < 8)  { setError('كلمة المرور يجب أن تكون 8 أحرف على الأقل.'); return; }
    if (newPassword !== confirmPwd) { setError('كلمتا المرور غير متطابقتين.'); return; }
    if (!isLoaded || !signIn) return;

    setLoading(true);
    try {
      const result = await signIn.resetPassword({
        password: newPassword,
        signOutOfOtherSessions: true,
      });
      if (result.status === 'complete') {
        await setActive({ session: result.createdSessionId });
        setStep('done');
        setTimeout(() => navigate('/'), 1400);
      }
    } catch (err) {
      setError(clerkMsg(err, 'حدث خطأ أثناء تغيير كلمة المرور. حاولي مرة أخرى.'));
    } finally {
      setLoading(false);
    }
  };

  return {
    step, identifier, setIdentifier,
    code, setCode,
    newPassword, setNewPassword,
    confirmPwd, setConfirmPwd,
    showPwd, setShowPwd,
    loading, error,
    handleSendCode, handleVerifyCode, handleResetPassword,
    reset,
  };
}