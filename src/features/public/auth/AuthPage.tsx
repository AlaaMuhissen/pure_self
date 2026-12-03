/**
 * AuthPage.tsx — features/public/auth
 *
 * Login / signup page. Pure composition — all logic in useAuthPage.
 *
 * Tree:
 *   AuthPage
 *   ├── useAuthPage        — Clerk auth, form state, error translation
 *   ├── useForgotPassword  — Clerk reset-password flow (3 steps)
 *   ├── AmbientBackground  (shared) — auth variant orbs + particles
 *   ├── Tab switcher       — دخول / تسجيل جديد
 *   ├── Form               — username, password, name fields
 *   ├── ForgotPassword     — inline view: identifier → OTP → new password → done
 *   ├── Social auth row    — Google + Facebook
 *   └── Error banner
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Wordmark from '../../../shared/brand/Wordmark';

import AmbientBackground       from '../shared/components/AmbientBackground';
import { useAuthPage }         from './hooks/useAuthPage';
import { useForgotPassword }   from './hooks/useForgotPassword';

import shared from '../shared/styles/public.module.css';
import styles  from './auth.module.css';

/* ── Slide variants — card content fades left/right on view change ── */
const slideVariants = {
  enter:  { opacity: 0, x: 28  },
  center: { opacity: 1, x: 0   },
  exit:   { opacity: 0, x: -28 },
};

const AuthPage: React.FC = () => {
  const p  = useAuthPage();
  const fp = useForgotPassword();

  /* Whether the forgot-password view is active */
  const showForgot = fp.step !== 'identifier' || p.showForgot;

  return (
    <div className={styles.root}>
      <AmbientBackground variant="auth" />

      <motion.div
        className={styles.card}
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0,  scale: 1    }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* ── Logo + subtitle ── */}
        <div style={{ textAlign: 'center' }}>
          <div className={styles.logo}><Wordmark size="md" /></div>
          <AnimatePresence mode="wait">
            <motion.p
              key={showForgot ? 'forgot' : p.isLogin ? 'login' : 'signup'}
              className={styles.subtitle}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
            >
              {showForgot
                ? 'سنساعدكِ في استعادة حسابك 🔑'
                : p.isLogin
                  ? 'أهلاً بعودتكِ ثانية 🌿'
                  : 'ابدئي رحلتكِ معنا اليوم ✦'}
            </motion.p>
          </AnimatePresence>
        </div>

        <AnimatePresence mode="wait">

          {/* ══════════════════════════════════════════
              FORGOT PASSWORD VIEW
          ══════════════════════════════════════════ */}
          {showForgot && (
            <motion.div
              key="forgot-view"
              variants={slideVariants}
              initial="enter" animate="center" exit="exit"
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className={styles.form}
            >

              {/* ── Step: identifier ── */}
              {fp.step === 'identifier' && (
                <div className={styles.field}>
                  <label className={styles.label}>اسم المستخدمة أو البريد الإلكتروني</label>
                  <input
                    className={styles.input}
                    type="text"
                    autoFocus
                    placeholder="username أو email@example.com"
                    value={fp.identifier}
                    onChange={e => fp.setIdentifier(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && fp.handleSendCode()}
                    dir="ltr"
                    autoCapitalize="none"
                  />
                </div>
              )}

              {/* ── Step: OTP code ── */}
              {fp.step === 'code' && (
                <div className={styles.field}>
                  <p className={styles.forgotHint}>
                    📬 تم إرسال رمز مكوّن من 6 أرقام إلى البريد الإلكتروني المرتبط بحسابك.
                  </p>
                  <label className={styles.label}>رمز التحقق</label>
                  <input
                    className={`${styles.input} ${styles.otpInput}`}
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    autoFocus
                    placeholder="● ● ● ● ● ●"
                    value={fp.code}
                    onChange={e => fp.setCode(e.target.value.replace(/\D/g, ''))}
                    onKeyDown={e => e.key === 'Enter' && fp.handleVerifyCode()}
                    dir="ltr"
                  />
                </div>
              )}

              {/* ── Step: new password ── */}
              {fp.step === 'new_password' && (
                <>
                  <div className={styles.field}>
                    <label className={styles.label}>كلمة المرور الجديدة</label>
                    <div className={styles.inputWrap}>
                      <input
                        className={`${styles.input} ${styles.inputWithToggle}`}
                        type={fp.showPwd ? 'text' : 'password'}
                        autoFocus
                        placeholder="8 أحرف على الأقل"
                        value={fp.newPassword}
                        onChange={e => fp.setNewPassword(e.target.value)}
                        autoComplete="new-password"
                        dir="ltr"
                      />
                      <button
                        type="button" className={styles.pwToggle}
                        onClick={() => fp.setShowPwd(v => !v)}
                        aria-label={fp.showPwd ? 'إخفاء' : 'إظهار'}
                      >
                        {fp.showPwd ? '🙈' : '👁'}
                      </button>
                    </div>
                  </div>
                  <div className={styles.field}>
                    <label className={styles.label}>تأكيد كلمة المرور</label>
                    <input
                      className={styles.input}
                      type={fp.showPwd ? 'text' : 'password'}
                      placeholder="••••••••"
                      value={fp.confirmPwd}
                      onChange={e => fp.setConfirmPwd(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && fp.handleResetPassword()}
                      autoComplete="new-password"
                      dir="ltr"
                    />
                  </div>
                </>
              )}

              {/* ── Step: done ── */}
              {fp.step === 'done' && (
                <div className={styles.forgotDone}>
                  <span className={styles.forgotDoneIcon}>✅</span>
                  <p className={styles.forgotDoneText}>تم تغيير كلمة المرور بنجاح! جاري تسجيل الدخول…</p>
                </div>
              )}

              {/* Error */}
              <AnimatePresence>
                {fp.error && (
                  <motion.div
                    className={styles.errorBanner}
                    initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.25 }}
                  >
                    {fp.error}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Action buttons */}
              {fp.step !== 'done' && (
                <div className={styles.forgotActions}>
                  <motion.button
                    type="button"
                    className={styles.submitBtn}
                    disabled={fp.loading}
                    whileTap={{ scale: 0.97 }}
                    onClick={
                      fp.step === 'identifier'    ? fp.handleSendCode
                      : fp.step === 'code'        ? fp.handleVerifyCode
                      : fp.handleResetPassword
                    }
                  >
                    {fp.loading
                      ? <><span className={shared.spinner} /><span>جاري التحميل...</span></>
                      : fp.step === 'identifier'  ? 'إرسال رمز التحقق'
                        : fp.step === 'code'      ? 'تأكيد الرمز'
                        : 'تغيير كلمة المرور'
                    }
                  </motion.button>

                  <button
                    type="button"
                    className={styles.backToLoginBtn}
                    onClick={() => { fp.reset(); p.setShowForgot(false); }}
                  >
                    ← العودة لتسجيل الدخول
                  </button>
                </div>
              )}

            </motion.div>
          )}

          {/* ══════════════════════════════════════════
              NORMAL LOGIN / SIGNUP VIEW
          ══════════════════════════════════════════ */}
          {!showForgot && (
            <motion.div
              key="auth-view"
              variants={slideVariants}
              initial="enter" animate="center" exit="exit"
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            >
              {/* Tab switcher */}
              <div className={styles.tabs}>
                <button
                  className={`${styles.tab} ${p.isLogin ? styles.tabActive : ''}`}
                  onClick={() => p.switchTab(true)}
                >
                  دخول
                </button>
                <button
                  className={`${styles.tab} ${!p.isLogin ? styles.tabActive : ''}`}
                  onClick={() => p.switchTab(false)}
                >
                  تسجيل جديد
                </button>
              </div>

              {/* Form */}
              <form className={styles.form} onSubmit={p.handleSubmit}>
                <div id="clerk-captcha" />

                {/* Name — signup only */}
                <AnimatePresence mode="wait">
                  {!p.isLogin && (
                    <motion.div
                      key="name-field"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.28 }}
                      className={styles.field}
                    >
                      <label className={styles.label}>الاسم بالكامل</label>
                      <input
                        className={styles.input}
                        type="text"
                        required
                        value={p.name}
                        onChange={e => p.setName(e.target.value)}
                        placeholder="مثال: نورة أحمد"
                      />
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Username */}
                <div className={styles.field}>
                  <div className={styles.labelRow}>
                    <label className={styles.label}>اسم المستخدمة</label>
                    {p.usernameError && <span className={styles.fieldError}>{p.usernameError}</span>}
                  </div>
                  <input
                    className={`${styles.input} ${p.usernameError ? styles.inputError : ''}`}
                    type="text"
                    required
                    value={p.username}
                    onChange={e => p.setUsername(e.target.value)}
                    placeholder="username"
                    autoComplete="username"
                    autoCapitalize="none"
                  />
                </div>

                {/* Password */}
                <div className={styles.field}>
                  <div className={styles.labelRow}>
                    <label className={styles.label}>كلمة المرور</label>
                    {p.passwordError && <span className={styles.fieldError}>{p.passwordError}</span>}
                  </div>
                  <div className={styles.inputWrap}>
                    <input
                      className={`${styles.input} ${styles.inputWithToggle} ${p.passwordError ? styles.inputError : ''}`}
                      type={p.showPassword ? 'text' : 'password'}
                      required
                      value={p.password}
                      onChange={e => p.setPassword(e.target.value)}
                      placeholder="••••••••"
                      autoComplete={p.isLogin ? 'current-password' : 'new-password'}
                    />
                    <button
                      type="button"
                      className={styles.pwToggle}
                      onClick={() => p.setShowPassword(v => !v)}
                      aria-label={p.showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                    >
                      {p.showPassword ? '🙈' : '👁'}
                    </button>
                  </div>
                </div>

                {/* Forgot password link — login only */}
                <AnimatePresence>
                  {p.isLogin && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className={styles.forgotRow}
                    >
                      <button
                        type="button"
                        className={styles.forgotLink}
                        onClick={() => p.setShowForgot(true)}
                      >
                        نسيتِ كلمة المرور؟
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Submit */}
                <motion.button
                  type="submit"
                  className={styles.submitBtn}
                  disabled={p.loading}
                  whileTap={{ scale: 0.97 }}
                >
                  {p.loading
                    ? <><span className={shared.spinner} /><span>جاري التحميل...</span></>
                    : p.isLogin ? 'تسجيل الدخول' : 'إنشاء حساب'
                  }
                </motion.button>
              </form>

              {/* Social login */}
              <div>
                <div className={styles.divider} style={{ marginBottom: 12 }}>
                  <div className={styles.dividerLine} />
                  <span className={styles.dividerText}>أو سجّلي بـ</span>
                  <div className={styles.dividerLine} />
                </div>
                <div className={styles.socialRow}>
                  <button type="button" className={styles.socialBtn} onClick={() => p.handleSocialAuth('oauth_google')}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                    </svg>
                    Google
                  </button>
                  <button type="button" className={styles.socialBtn} onClick={() => p.handleSocialAuth('oauth_facebook')}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="#1877F2">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                    </svg>
                    Facebook
                  </button>
                </div>
              </div>

              {/* Error */}
              <AnimatePresence>
                {p.error && (
                  <motion.div
                    className={styles.errorBanner}
                    initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.25 }}
                  >
                    {p.error}
                  </motion.div>
                )}
              </AnimatePresence>

            </motion.div>
          )}

        </AnimatePresence>
      </motion.div>
    </div>
  );
};

export default AuthPage;