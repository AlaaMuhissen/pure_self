import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useAuth, useSignIn, useSignUp, useUser } from "@clerk/clerk-react";
import { UI_STRINGS } from "../constants";

function translateClerkError(message: string) {
  const errors: Record<string, string> = {
    "Username must be between 4 and 64 characters long.":
      "يجب أن يكون اسم المستخدم بين 4 و 64 حرفاً.",

    "Password is too short":
      "كلمة المرور قصيرة جداً.",

    "Password has been found in an online data breach":
      "كلمة المرور غير آمنة، يرجى اختيار كلمة مرور أخرى.",

    "That username is taken. Please try another.":
      "اسم المستخدم مستخدم بالفعل.",

    "Password is incorrect. Try again, or use another method.":
      "كلمة المرور غير صحيحة. جربي مرة أخرى، أو استخدمي طريقة أخرى.",

     "Password has been found in an online data breach. For account safety, please use a different password.":
      "كلمة المرور غير آمنة، يرجى اختيار كلمة مرور أخرى.",
     "Couldn't find your account.":
      "تعذر العثور على حسابك. يرجى التحقق من اسم المستخدم أو البريد الإلكتروني وإعادة المحاولة.",

    "Identifier is invalid":
      "اسم المستخدم أو كلمة المرور غير صحيحة.",

    "Password is incorrect":
      "كلمة المرور غير صحيحة.",

    "Session already exists":
      "يوجد تسجيل دخول بالفعل.",

    "Please enter a valid username":
      "يرجى إدخال اسم مستخدم صحيح.",

    "Form param password is required":
      "كلمة المرور مطلوبة.",

    "Form param username is required":
      "اسم المستخدم مطلوب.",
  };

  return errors[message] || message;
}

const AuthPage: React.FC = () => {
  const navigate = useNavigate();

  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [usernameError, setUsernameError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const { signIn, isLoaded: signInLoaded, setActive } = useSignIn();
  const { signUp, isLoaded: signUpLoaded } = useSignUp();
  const { isSignedIn } = useAuth();
  const { user: clerkUser } = useUser();


  const isLoaded = signInLoaded && signUpLoaded;
  const handledRef = useRef(false);
  const orbs = [
    {
      top: "8%",
      left: "60%",
      w: "55vw",
      h: "55vw",
      color: "rgba(140,106,93,0.22)",
      dur: 22,
      delay: 0
    },
    {
      top: "55%",
      left: "-10%",
      w: "60vw",
      h: "60vw",
      color: "rgba(217,184,174,0.18)",
      dur: 28,
      delay: 4
    },
    {
      top: "70%",
      left: "55%",
      w: "40vw",
      h: "40vw",
      color: "rgba(217,184,174,0.15)",
      dur: 18,
      delay: 8
    },
  ];

  const particles = [
    { top: "22%", left: "12%", size: 5, delay: 0, dur: 14 },
    { top: "65%", left: "78%", size: 7, delay: 3, dur: 19 },
    { top: "38%", left: "88%", size: 4, delay: 6, dur: 16 },
    { top: "82%", left: "25%", size: 6, delay: 1.5, dur: 21 },
    { top: "15%", left: "50%", size: 3, delay: 9, dur: 13 },
  ];
  
  useEffect(() => {
    if (!isSignedIn || !clerkUser) return;
    if (handledRef.current) return;
    handledRef.current = true;
    const primaryEmail = clerkUser.primaryEmailAddress?.emailAddress ?? "";
    const role = primaryEmail.toLowerCase().includes("admin") ? "admin" : "user";
    console.log("User is signed in:", { id: clerkUser.id, email: primaryEmail, role });
    navigate("/home", { replace: true });
  }, [isSignedIn, clerkUser, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (!isLoaded) { setError("Clerk is loading... try again"); return; }
      if (isLogin) {
        const res = await signIn!.create({ identifier: username, password });
        if (res.status === "complete") {
          await setActive!({ session: res.createdSessionId });
        } else {
          setError("Login needs more steps.");
        }
     } else {
        const res = await signUp!.create({
          username: username.trim(),
          password,
          firstName: name.trim().split(" ")[0],
          lastName: name.trim().split(" ").slice(1).join(" ") || "",
        });

        if (res.status === "complete") {
          await setActive!({ session: res.createdSessionId });
        } else {
          setError("Signup needs more steps.");
        }
      }
    } catch (err: unknown) {
      const clerkError = err as {
        errors?: {
          message?: string;
          meta?: { paramName?: string };
          code?: string;
        }[];
      };

      const firstError = clerkError.errors?.[0];

      const translated =
        translateClerkError(firstError?.message || "حدث خطأ غير متوقع");

      if (
        firstError?.meta?.paramName === "username" ||
        firstError?.code?.includes("username")
      ) {
        setUsernameError(translated);
      }
      else if (
        firstError?.meta?.paramName === "password" ||
        firstError?.code?.includes("password")
      ) {
        setPasswordError(translated);
      }
      else {
        setError(translated);
      }
    } finally {
      setLoading(false);
    }
  };


  const handleSocialAuth = async (strategy: "oauth_google" | "oauth_facebook") => {
    setError("");
    const origin = window.location.origin;
    const redirectUrl = `${origin}/sso-callback`;
    const redirectUrlComplete = `${origin}/home`;
    try {
      if (isLogin) {
        await signIn?.authenticateWithRedirect({ strategy, redirectUrl, redirectUrlComplete });
      } else {
        await signUp?.authenticateWithRedirect({ strategy, redirectUrl, redirectUrlComplete });
      }
    } catch (err: unknown) {
      setError((err as Error).message || "فشل تسجيل الدخول عبر الشبكات الاجتماعية");
    }
  };

  return (
    <>
     <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap');
        :root {
          --rose:       #8C6A5D;
          --rose-light: #D9B8AE;
          --rose-pale:  #FFF7F2;
          --rose-mid:   #D9B8AE;
          --cream:      #FFF7F2;
          --text-dark:  #2d1f1a;
          --text-mid:   #8C6A5D;
          --text-soft:  #D9B8AE;
        }
        .ap-root {
          direction: rtl;
          font-family: 'Noto Naskh Arabic', serif;
          min-height: 100dvh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: clamp(12px, 4vw, 40px) clamp(12px, 4vw, 20px);
          padding-top: max(env(safe-area-inset-top), clamp(12px, 4vw, 40px));
          padding-bottom: max(env(safe-area-inset-bottom), 24px);
          position: relative;
          background: var(--cream);
          overflow: hidden;
        }

        /* ── Ambient blobs ── */
        .ap-blob {
          position: fixed;
          border-radius: 50%;
          filter: blur(80px);
          pointer-events: none;
          z-index: 0;
        }

        /* ── Card ── */
        .ap-card {
          position: relative;
          z-index: 10;
          width: 95%;
          max-width: 440px;
          background: rgba(255,255,255,0.92);
          border: 1px solid rgba(123,74,45,0.1);
          border-radius: 28px;
          padding: clamp(20px, 5vw, 44px) clamp(18px, 5vw, 40px);
          box-shadow:
           0 8px 30px rgba(140,106,93,0.35),
           0 2px 8px rgba(140,106,93,0.2);
          backdrop-filter: blur(20px);
          display: flex;
          flex-direction: column;
          gap: clamp(16px, 3vw, 24px);
        }

        @media (max-height: 700px) {
          .ap-card { gap: 12px; padding: 18px; }
          .ap-logo { font-size: 2rem !important; }
          .ap-subtitle { display: none; }
        }

        /* ── Logo + heading ── */
        .ap-logo {
          font-family: 'Amiri', serif;
          font-size: clamp(2.2rem, 9vw, 3.2rem);
          font-weight: 700;
          color: #4a2c1a;
          line-height: 1;
          text-align: center;
          letter-spacing: 0.02em;
        }

        .ap-subtitle {
          font-size: 0.88rem;
          color: #D9B8AE;
          text-align: center;
          line-height: 1.6;
          margin-top: 4px;
        }

        /* ── Tab switcher ── */
        .ap-tabs {
          display: flex;
          background: rgba(74,44,26,0.07);
          border-radius: 16px;
          padding: 4px;
          gap: 4px;
        }

        .ap-tab {
          flex: 1;
          padding: 10px;
          border-radius: 13px;
          border: none;
          background: none;
          font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.88rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.22s ease;
          color: #D9B8AE;
        }

        .ap-tab.active {
          background: white;
          color: #4a2c1a;
          box-shadow: 0 2px 12px rgba(74,44,26,0.1);
        }

        /* ── Form ── */
        .ap-form { display: flex; flex-direction: column; gap: 12px; }
        .ap-field { display: flex; flex-direction: column; gap: 5px; }

        .ap-label {
          font-size: 0.9rem;
          font-weight: 700;
          color: #D9B8AE;
          letter-spacing: 0.04em;
          padding-right: 4px;
        }

        .ap-input-wrap { position: relative; width: 100%; }
        .ap-input.with-toggle {width: 100%;}
        .ap-input {
          padding: 13px 16px;
          with: 100%;
          box-sizing: border-box;
          border-radius: 14px;
          border: 1.5px solid rgba(74,44,26,0.12);
          background: rgba(253,249,244,0.7);
          font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.92rem;
          color: #2d1a0e;
          outline: none;
          transition: all 0.22s ease;
          direction: rtl;
          -webkit-appearance: none;
        }

        .ap-input:focus {
          border-color: rgba(123,74,45,0.45);
          background: white;
          box-shadow: 0 0 0 4px rgba(74,44,26,0.07);
        }

        .ap-input::placeholder { color: #c8a898; }
        .ap-input.with-toggle { padding-left: 48px; }

        .ap-pw-toggle {
          position: absolute;
          left: 14px;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          cursor: pointer;
          color: #D9B8AE;
          font-size: 1rem;
          padding: 4px;
          transition: color 0.2s ease;
          line-height: 1;
        }
        .ap-pw-toggle:hover { color: #7b4a2d; }

        /* ── Divider ── */
        .ap-divider { display: flex; align-items: center; gap: 12px; }

        .ap-divider-line {
          flex: 1; height: 1px;
          background: rgba(74,44,26,0.1);
        }

        .ap-divider-text {
          font-size: 9px; font-weight: 700;
          letter-spacing: 0.2em; text-transform: uppercase;
          color: #b09080;
        }

        /* ── Buttons ── */
          .ap-btn-primary {
          width: 100%;
          padding: 18px 32px;
          background: linear-gradient(135deg, var(--rose) 0%, #D9B8AE 100%);
          color: #FFF7F2;
          border: none;
          border-radius: 100px;
          font-size: clamp(1rem, 4vw, 1.15rem);
          font-family: 'Amiri', 'Noto Naskh Arabic', serif;
          font-weight: 700;
          cursor: pointer;
          box-shadow:  0 8px 30px rgba(140,106,93,0.35),0 2px 8px rgba(140,106,93,0.2);
          transition: box-shadow 0.3s ease, transform 0.2s ease;
          position: relative;
          overflow: hidden;
        }

        .ap-btn-primary::after {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(135deg, rgba(255,255,255,0.15) 0%, transparent 60%);
          border-radius: inherit;
          pointer-events: none;
        }

        .ap-btn-primary:hover {
           box-shadow:
              0 12px 40px rgba(140,106,93,0.45),
              0 4px 12px rgba(140,106,93,0.25);
        }

        /* ── Social buttons ── */
        .ap-social-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }

        .ap-social-btn {
          padding: 12px 8px; background: white;
          border: 1.5px solid rgba(74,44,26,0.12);
          border-radius: 13px;
          font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.8rem; font-weight: 700; color: #4a2c1a;
          cursor: pointer; transition: all 0.2s ease;
          display: flex; align-items: center; justify-content: center; gap: 7px;
          box-shadow: 0 1px 6px rgba(0,0,0,0.04);
        }
        .ap-social-btn:hover {
          border-color: rgba(74,44,26,0.28);
          background: rgba(253,249,244,0.9);
          box-shadow: 0 4px 12px rgba(74,44,26,0.1);
        }

        /* ── Error ── */
        .ap-error {
          padding: 11px 14px; border-radius: 13px;
          background: rgba(239,68,68,0.06); border: 1px solid rgba(239,68,68,0.15);
          color: #dc2626; font-size: 0.82rem; font-weight: 600;
          text-align: center; line-height: 1.5;
        }

        /* ── Spinner ── */
        .ap-spinner {
          width: 18px; height: 18px;
          border: 2.5px solid rgba(255,255,255,0.3); border-top-color: white;
          border-radius: 50%; animation: ap-spin 0.7s linear infinite; flex-shrink: 0;
        }
        @media (max-width: 400px) {
          .ap-spinner { width: 16px; height: 16px; }
          .ap-input.with-toggle { min-height: 44px; }
          .ap-root { padding: 10px 20px ;  }
        @keyframes ap-spin { to { transform: rotate(360deg); } }

        .ap-label-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 6px;
        }

        .ap-field-error {
          font-size: 0.7rem;
          color: #dc2626;
          font-weight: 700;
          line-height: 1.3;
        }

        .ap-input.error {
          border-color: #ef4444 !important;
          background: rgba(239,68,68,0.03);
          box-shadow: 0 0 0 3px rgba(239,68,68,0.08);
        }
      `}</style>

      <div className="ap-root">
        <div style={{ position: "fixed", inset: 0, pointerEvents: "none", overflow: "hidden", zIndex: 0 }}>
          {orbs.map((orb, i) => (
              <motion.div
                key={i}
                animate={{
                  scale: [1, 1.12, 0.94, 1],
                  x: [0, i % 2 === 0 ? 35 : -35, i % 2 === 0 ? -18 : 18, 0],
                  y: [0, -25, 18, 0],
                }}
                transition={{ duration: orb.dur, repeat: Infinity, ease: "easeInOut", delay: orb.delay }}
                style={{
                  position: "absolute",
                  top: orb.top,
                  left: orb.left,
                  width: orb.w,
                  height: orb.h,
                  background: orb.color,
                  borderRadius: "50%",
                  filter: "blur(80px)",
                }}
              />
            ))}

            {particles.map((p, i) => (
              <motion.div
                key={i}
                animate={{
                  opacity: [0, 0.5, 0.3, 0.5, 0],
                  y: [0, -80, -180, -290, -400],
                  x: [0, 40, -20, 30, 0],
                }}
                transition={{ duration: p.dur, repeat: Infinity, delay: p.delay }}
                style={{
                  position: "absolute",
                  top: p.top,
                  left: p.left,
                  width: p.size,
                  height: p.size,
                  borderRadius: "50%",
                  background: "radial-gradient(circle, rgba(140,106,93,0.6),rgba(217,184,174,0.2)",
                }}
              />
            ))}
          </div>
        {/* Main card */}
        <motion.div
          className="ap-card"
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Logo + subtitle */}
          <div style={{ textAlign: "center" }}>
            <div className="ap-logo">{UI_STRINGS.appName}</div>
            <p className="ap-subtitle">
              {isLogin ? "أهلاً بعودتكِ ثانية 🌿" : "ابدئي رحلتكِ معنا اليوم ✦"}
            </p>
          </div>

          {/* Tab switcher */}
          <div className="ap-tabs">
            <button
              className={`ap-tab${isLogin ? " active" : ""}`}
              onClick={() => { setIsLogin(true); setError(""); }}
            >
              دخول
            </button>
            <button
              className={`ap-tab${!isLogin ? " active" : ""}`}
              onClick={() => { setIsLogin(false); setError(""); }}
            >
              تسجيل جديد
            </button>
          </div>

          {/* Form */}
          <form className="ap-form" onSubmit={handleSubmit}>
            <div id="clerk-captcha" />
            <AnimatePresence mode="wait">
              {!isLogin && (
                <motion.div
                  key="name-field"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.28 }}
                  className="ap-field"
                >
                  <label className="ap-label">الاسم بالكامل</label>
                  <input
                    className="ap-input"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثال: نورة أحمد"
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <div className="ap-field">
              <div className="ap-label-row">
                <label className="ap-label">اسم المستخدمة</label>

                {usernameError && (
                  <span className="ap-field-error">
                    {usernameError}
                  </span>
                )}
              </div>
              <input
                className={`ap-input ${usernameError ? "error" : ""}`}
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="username"
                autoComplete="username"
                autoCapitalize="none"
              />
            </div>

            <div className="ap-field">
              <div className="ap-label-row">
                <label className="ap-label">كلمة المرور</label>

                {passwordError && (
                  <span className="ap-field-error">
                    {passwordError}
                  </span>
                )}
              </div>
             <div className="ap-input-wrap">
              <input
                  className={`ap-input with-toggle ${passwordError ? "error" : ""}`}
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete={isLogin ? "current-password" : "new-password"}
                />
                <button
                  type="button"
                  className="ap-pw-toggle"
                  onClick={() => setShowPassword(v => !v)}
                  aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                >
                  {showPassword ? "🙈" : "👁"}
                </button>
              </div>
            </div>

            {/* Submit */}
            <motion.button
              type="submit"
              className="ap-btn-primary"
              disabled={loading}
              whileTap={{ scale: 0.97 }}
              style={{ marginTop: 4  }}
            >
              {loading ? (
                <><span className="ap-spinner" /><span>جاري التحميل...</span></>
              ) : isLogin ? "تسجيل الدخول" : "إنشاء حساب"}
            </motion.button>
          </form>


          {/* Social login */}
          <div>
            <div className="ap-divider" style={{ marginBottom: 12 }}>
              <div className="ap-divider-line" />
              <span className="ap-divider-text">أو سجّلي بـ</span>
              <div className="ap-divider-line" />
            </div>
            <div className="ap-social-row">
              <button
                type="button"
                className="ap-social-btn"
                onClick={() => handleSocialAuth("oauth_google")}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                Google
              </button>
              <button
                type="button"
                className="ap-social-btn"
                onClick={() => handleSocialAuth("oauth_facebook")}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="#1877F2">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
                Facebook
              </button>
            </div>
          </div>

          {/* Error */}
          <AnimatePresence>
            {error && (
              <motion.div
                className="ap-error"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25 }}
              >
                {error}
              </motion.div>
            )}
          </AnimatePresence>

        </motion.div>
      </div>
    </>
  );
};

export default AuthPage;