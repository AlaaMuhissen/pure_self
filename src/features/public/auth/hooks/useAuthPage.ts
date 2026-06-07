/**
 * useAuthPage.ts — features/public/auth/hooks
 *
 * All logic for AuthPage:
 *  - Login / signup form state
 *  - Clerk sign-in + sign-up handlers
 *  - Social OAuth (Google, Facebook)
 *  - Clerk error → Arabic translation
 *  - Redirect to /home when already signed in
 *
 * Returns everything the component needs — the component
 * itself stays pure composition.
 */

import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, useSignIn, useSignUp, useUser } from '@clerk/clerk-react';

// ─────────────────────────────────────────
// Error translation
// ─────────────────────────────────────────

const CLERK_ERRORS: Record<string, string> = {
  'Username must be between 4 and 64 characters long.':
    'يجب أن يكون اسم المستخدم بين 4 و 64 حرفاً.',
  'Password is too short':
    'كلمة المرور قصيرة جداً.',
  'Password has been found in an online data breach':
    'كلمة المرور غير آمنة، يرجى اختيار كلمة مرور أخرى.',
  'Password has been found in an online data breach. For account safety, please use a different password.':
    'كلمة المرور غير آمنة، يرجى اختيار كلمة مرور أخرى.',
  'That username is taken. Please try another.':
    'اسم المستخدم مستخدم بالفعل.',
  'Password is incorrect. Try again, or use another method.':
    'كلمة المرور غير صحيحة. جربي مرة أخرى، أو استخدمي طريقة أخرى.',
  "Couldn't find your account.":
    'تعذر العثور على حسابك. يرجى التحقق من اسم المستخدم أو البريد الإلكتروني وإعادة المحاولة.',
  'Identifier is invalid':
    'اسم المستخدم أو كلمة المرور غير صحيحة.',
  'Password is incorrect':
    'كلمة المرور غير صحيحة.',
  'Session already exists':
    'يوجد تسجيل دخول بالفعل.',
  'Please enter a valid username':
    'يرجى إدخال اسم مستخدم صحيح.',
  'Form param password is required':
    'كلمة المرور مطلوبة.',
  'Form param username is required':
    'اسم المستخدم مطلوب.',
};

function translateClerkError(message: string): string {
  return CLERK_ERRORS[message] ?? message;
}

// ─────────────────────────────────────────
// Hook
// ─────────────────────────────────────────

export function useAuthPage() {
  const navigate = useNavigate();

  const { signIn, isLoaded: signInLoaded, setActive } = useSignIn();
  const { signUp, isLoaded: signUpLoaded }            = useSignUp();
  const { isSignedIn }   = useAuth();
  const { user: clerkUser } = useUser();

  const isLoaded   = signInLoaded && signUpLoaded;
  const handledRef = useRef(false); // prevents double-redirect in strict mode

  // ── Form state ──
  const [isLogin,       setIsLogin]       = useState(true);
  const [username,      setUsername]      = useState('');
  const [password,      setPassword]      = useState('');
  const [name,          setName]          = useState('');
  const [showPassword,  setShowPassword]  = useState(false);
  const [loading,       setLoading]       = useState(false);
  const [error,         setError]         = useState('');
  const [usernameError, setUsernameError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [showForgot, setShowForgot] = useState(false);

  // Redirect if already signed in — guarded by ref to avoid double fire
  useEffect(() => {
    if (!isSignedIn || !clerkUser) return;
    if (handledRef.current) return;
    handledRef.current = true;
    navigate('/home', { replace: true });
  }, [isSignedIn, clerkUser, navigate]);

  // ── Submit handler ──────────────────────────────────────

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setUsernameError(''); setPasswordError('');
    setLoading(true);

    try {
      if (!isLoaded) { setError('Clerk is loading... try again'); return; }

      if (isLogin) {
        const res = await signIn!.create({ identifier: username, password });
        if (res.status === 'complete') {
          await setActive!({ session: res.createdSessionId });
        } else {
          setError('Login needs more steps.');
        }
      } else {
        const res = await signUp!.create({
          username:  username.trim(),
          password,
          firstName: name.trim().split(' ')[0],
          lastName:  name.trim().split(' ').slice(1).join(' ') || '',
        });
        if (res.status === 'complete') {
          await setActive!({ session: res.createdSessionId });
        } else {
          setError('Signup needs more steps.');
        }
      }
    } catch (err: unknown) {
      // Clerk errors arrive as { errors: [{ message, meta, code }] }
      type ClerkErr = { errors?: { message?: string; meta?: { paramName?: string }; code?: string }[] };
      const ce = err as ClerkErr;
      const first = ce.errors?.[0];
      const translated = translateClerkError(first?.message ?? 'حدث خطأ غير متوقع');

      if (first?.meta?.paramName === 'username' || first?.code?.includes('username')) {
        setUsernameError(translated);
      } else if (first?.meta?.paramName === 'password' || first?.code?.includes('password')) {
        setPasswordError(translated);
      } else {
        setError(translated);
      }
    } finally {
      setLoading(false);
    }
  };

  // ── Social OAuth ────────────────────────────────────────

  const handleSocialAuth = async (strategy: 'oauth_google' | 'oauth_facebook') => {
    setError('');
    const origin              = window.location.origin;
    const redirectUrl         = `${origin}/sso-callback`;
    const redirectUrlComplete = `${origin}/home`;
    try {
      if (isLogin) {
        await signIn?.authenticateWithRedirect({ strategy, redirectUrl, redirectUrlComplete });
      } else {
        await signUp?.authenticateWithRedirect({ strategy, redirectUrl, redirectUrlComplete });
      }
    } catch (err: unknown) {
      setError((err as Error).message ?? 'فشل تسجيل الدخول عبر الشبكات الاجتماعية');
    }
  };

  // ── Tab switch ──────────────────────────────────────────

  const switchTab = (toLogin: boolean) => {
    setIsLogin(toLogin);
    setShowForgot(false);
    setError(''); setUsernameError(''); setPasswordError('');
  };

  return {
    isLogin, username, password, name, showPassword,
    loading, error, usernameError, passwordError, showForgot,
    setUsername, setPassword, setName,
    setShowPassword,
    switchTab, setShowForgot, handleSubmit, handleSocialAuth,
  };
}