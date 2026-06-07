/**
 * EmailSection.tsx — features/user/edit-profile/components
 *
 * Flow:
 *  idle → entering email → [reverify if Clerk requires step-up] → verifying OTP → done
 *
 * Reverification — correct Clerk v5 API (verified from @clerk/types source):
 *   session.startVerification({ level: 'first_factor' })
 *   session.attemptFirstFactorVerification({ strategy: 'password', password })
 */

import React, { useState, useRef } from 'react';
import { useUser, useSession } from '@clerk/clerk-react';
import type { EmailAddressResource } from '@clerk/types';
import styles from '../edit-profile.module.css';
import shared from '../../shared/styles/user.module.css';

type Step = 'idle' | 'entering' | 'reverify' | 'verifying' | 'done';

interface ClerkError {
  errors?: { code?: string; message: string }[];
}
function clerkMsg(err: unknown, fallback: string): string {
  const e = err as ClerkError;
  return e?.errors?.[0]?.message ?? fallback;
}
function isReverifyErr(err: unknown): boolean {
  const e = err as ClerkError;
  return e?.errors?.some((x) => x.code === 'session_reverification_required') ?? false;
}

const EmailSection: React.FC = () => {
  const { user, isLoaded } = useUser();
  const { session }        = useSession();

  const currentEmail = user?.primaryEmailAddress?.emailAddress ?? null;
  const hasEmail     = Boolean(currentEmail);

  const [step, setStep]           = useState<Step>('idle');
  const [newEmail, setNewEmail]   = useState('');
  const [otp, setOtp]             = useState('');
  const [password, setPassword]   = useState('');
  const [showPwd, setShowPwd]     = useState(false);
  const [pending, setPending]     = useState<EmailAddressResource | null>(null);
  const [error, setError]         = useState('');
  const [pwdError, setPwdError]   = useState('');
  const [saving, setSaving]       = useState(false);
  const [verifying, setVerifying] = useState(false);

  const pwdRef = useRef<HTMLInputElement>(null);

  if (!isLoaded || !user || !session) return null;

  const handleReset = () => {
    setStep('idle'); setNewEmail(''); setOtp('');
    setPassword(''); setPending(null);
    setError(''); setPwdError('');
  };

  /* ── Step 1: try createEmailAddress; on 403 → show password card ── */
  const handleSendCode = async () => {
    setError('');
    if (!newEmail.trim()) { setError('يرجى إدخال البريد الإلكتروني.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail.trim())) {
      setError('صيغة البريد الإلكتروني غير صحيحة.'); return;
    }
    setSaving(true);
    try {
      const created = await user.createEmailAddress({ email: newEmail.trim() });
      await created.prepareVerification({ strategy: 'email_code' });
      setPending(created);
      setStep('verifying');
    } catch (err) {
      if (isReverifyErr(err)) {
        setStep('reverify');
        setTimeout(() => pwdRef.current?.focus(), 80);
      } else {
        setError(clerkMsg(err, 'حدث خطأ. حاولي مرة أخرى.'));
      }
    } finally {
      setSaving(false);
    }
  };

  /* ── Step 2: elevate session with password, then retry ── */
  const handleReverify = async () => {
    setPwdError('');
    if (!password.trim()) { setPwdError('يرجى إدخال كلمة المرور.'); return; }

    setVerifying(true);
    try {
      // Verified API from @clerk/types:
      // startVerification takes { level: 'first_factor' | 'second_factor' | 'multi_factor' }
      // attemptFirstFactorVerification takes PasswordAttempt = { strategy: 'password', password: string }
      await session.startVerification({ level: 'first_factor' });
      await session.attemptFirstFactorVerification({ strategy: 'password', password: password.trim() });

      // Session is now elevated — retry
      const created = await user.createEmailAddress({ email: newEmail.trim() });
      await created.prepareVerification({ strategy: 'email_code' });
      setPending(created);
      setPassword('');
      setStep('verifying');
    } catch (err) {
      setPwdError(clerkMsg(err, 'كلمة المرور غير صحيحة. حاولي مرة أخرى.'));
    } finally {
      setVerifying(false);
    }
  };

  /* ── Step 3: verify OTP → promote to primary ── */
  const handleVerify = async () => {
    setError('');
    if (!otp.trim()) { setError('يرجى إدخال رمز التحقق.'); return; }
    if (!pending) return;
    setSaving(true);
    try {
      const result = await pending.attemptVerification({ code: otp.trim() });
      if (result.verification.status === 'verified') {
        await user.update({ primaryEmailAddressId: result.id });
        const stale = user.emailAddresses.filter((e) => e.id !== result.id);
        await Promise.all(stale.map((e) => e.destroy()));
        await user.reload();
        setStep('done');
      } else {
        setError('رمز التحقق غير صحيح.');
      }
    } catch (err) {
      setError(clerkMsg(err, 'رمز التحقق غير صحيح.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className={shared.sectionCard}>

      <div className={shared.sectionHeader}>
        <div>
          <h2 className={shared.sectionTitle}>
            {hasEmail ? '✉️ تغيير البريد الإلكتروني' : '✉️ إضافة بريد إلكتروني'}
          </h2>
          <p className={shared.sectionHint}>
            {hasEmail
              ? 'يمكنكِ تغيير البريد المرتبط بحسابك. سيُرسَل رمز تحقق إلى العنوان الجديد.'
              : 'لم تُضيفي بريدًا بعد. أضيفي بريدًا لتأمين حسابك واستعادته عند الحاجة.'}
          </p>
        </div>
      </div>

      {hasEmail && step === 'idle' && (
        <div className={styles.currentEmailBadge}>
          <span className={styles.currentEmailLabel}>البريد الحالي</span>
          <span className={styles.currentEmailValue}>{currentEmail}</span>
        </div>
      )}

      {/* idle */}
      {step === 'idle' && (
        <button type="button" className={shared.btnPrimary} onClick={() => setStep('entering')}>
          {hasEmail ? '✏️  تغيير البريد' : '➕  إضافة بريد إلكتروني'}
        </button>
      )}

      {/* entering email */}
      {step === 'entering' && (
        <div className={styles.fieldGroup}>
          <label className={styles.label}>
            {hasEmail ? 'البريد الإلكتروني الجديد' : 'البريد الإلكتروني'}
          </label>
          <input
            type="email" className={styles.input} placeholder="example@domain.com"
            value={newEmail} onChange={(e) => setNewEmail(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSendCode()}
            dir="ltr" autoFocus disabled={saving}
          />
          {error && <p className={styles.fieldError}>{error}</p>}
          <div className={shared.sectionActions}>
            <button type="button" className={shared.btnPrimary} onClick={handleSendCode} disabled={saving}>
              {saving ? '⏳ جارٍ الإرسال…' : 'إرسال رمز التحقق'}
            </button>
            <button type="button" className={styles.ghostBtn} onClick={handleReset} disabled={saving}>إلغاء</button>
          </div>
        </div>
      )}

      {/* reverification */}
      {step === 'reverify' && (
        <div className={styles.reverifyCard}>
          <div className={styles.reverifyIcon}>🔐</div>
          <h3 className={styles.reverifyTitle}>تأكيد الهوية</h3>
          <p className={styles.reverifyDesc}>
            لحماية حسابك، يرجى إدخال كلمة المرور الحالية قبل تغيير البريد الإلكتروني.
          </p>
          <div className={styles.fieldGroup}>
            <label className={styles.label}>كلمة المرور الحالية</label>
            <div className={styles.passwordWrapper}>
              <input
                ref={pwdRef}
                type={showPwd ? 'text' : 'password'}
                className={styles.input}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleReverify()}
                disabled={verifying}
                dir="ltr"
              />
              <button
                type="button" className={styles.pwdToggle}
                onClick={() => setShowPwd((v) => !v)}
                tabIndex={-1}
              >
                {showPwd ? '🙈' : '👁️'}
              </button>
            </div>
            {pwdError && <p className={styles.fieldError}>{pwdError}</p>}
          </div>
          <div className={styles.actionRow}>
            <button type="button" className={styles.primaryBtn} onClick={handleReverify} disabled={verifying}>
              {verifying ? '⏳ جارٍ التحقق…' : 'تأكيد'}
            </button>
            <button type="button" className={styles.ghostBtn} onClick={handleReset} disabled={verifying}>إلغاء</button>
          </div>
        </div>
      )}

      {/* verifying OTP */}
      {step === 'verifying' && (
        <div className={styles.fieldGroup}>
          <p className={styles.verifyHint}>
            📬 تم إرسال رمز التحقق إلى <strong dir="ltr">{newEmail}</strong>
          </p>
          <label className={styles.label}>رمز التحقق (6 أرقام)</label>
          <input
            type="text" inputMode="numeric" maxLength={6}
            className={`${styles.input} ${styles.otpInput}`}
            placeholder="● ● ● ● ● ●"
            value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
            onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
            dir="ltr" autoFocus disabled={saving}
          />
          {error && <p className={styles.fieldError}>{error}</p>}
          <div className={styles.actionRow}>
            <button type="button" className={styles.primaryBtn} onClick={handleVerify} disabled={saving}>
              {saving ? '⏳ جارٍ التحقق…' : 'تأكيد الرمز'}
            </button>
            <button type="button" className={styles.ghostBtn} disabled={saving}
              onClick={() => {
                pending?.destroy().catch(() => {});
                setPending(null); setStep('entering'); setOtp(''); setError('');
              }}>
              إعادة الإرسال
            </button>
            <button type="button" className={styles.ghostBtn} onClick={handleReset} disabled={saving}>إلغاء</button>
          </div>
        </div>
      )}

      {/* done */}
      {step === 'done' && (
        <div className={styles.successInline}>
          <span className={styles.successInlineIcon}>✅</span>
          <div>
            <p className={styles.successInlineTitle}>تم التحديث بنجاح!</p>
            <p className={styles.successInlineDesc}>البريد الجديد: <strong dir="ltr">{newEmail}</strong></p>
          </div>
          <button type="button" className={styles.ghostBtn} onClick={handleReset}>تغيير مرة أخرى</button>
        </div>
      )}

    </section>
  );
};

export default EmailSection;