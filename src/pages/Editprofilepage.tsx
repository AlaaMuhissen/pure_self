import React, { useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useAuth, useUser } from "@clerk/clerk-react";
import { useSession } from "../hooks/useSession";
import { updateMe } from "../features/auth/updateMe";

type ClerkLikeError = {
  errors?: { message?: string; longMessage?: string; code?: string }[];
  message?: string;
};

function getErrorMessage(error: unknown) {
  const e = error as ClerkLikeError;
  return (
    e.errors?.[0]?.longMessage ||
    e.errors?.[0]?.message ||
    e.message ||
    "حدث خطأ غير متوقع"
  );
}

function translateClerkError(message: string) {
  const map: Record<string, string> = {
    "Username must be between 4 and 64 characters long.":
      "يجب أن يكون اسم المستخدم بين 4 و 64 حرفاً.",
    "That username is taken. Please try another.":
      "اسم المستخدم مستخدم بالفعل، جرّبي اسماً آخر.",
    "Password is incorrect":
      "كلمة المرور الحالية غير صحيحة.",
    "Password is too short":
      "كلمة المرور قصيرة جداً.",
    "Password has been found in an online data breach":
      "كلمة المرور غير آمنة، يرجى اختيار كلمة مرور أخرى.",
    "Enter a valid email address.":
      "يرجى إدخال بريد إلكتروني صحيح.",
  };

  return map[message] || message;
}

const EditProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { appUser, refreshUser } = useSession();
  const { getToken } = useAuth();
  const { user: clerkUser } = useUser();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(appUser?.name || clerkUser?.fullName || "");
  const [username, setUsername] = useState(clerkUser?.username || "");
  

  const [profileImage, setProfileImage] = useState(
    appUser?.profile_image || clerkUser?.imageUrl || ""
  );
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  // const [selectedPaletteId, setSelectedPaletteId] = useState(
  //   appUser?.theme || "rose"
  // );

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  
  
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSavingSecurity, setIsSavingSecurity] = useState(false);


  // const [email, setEmail] = useState(
  //   clerkUser?.primaryEmailAddress?.emailAddress || appUser?.email || ""
  // );
  // const [emailVerificationCode, setEmailVerificationCode] = useState("");
  // const [pendingEmailId, setPendingEmailId] = useState<string | null>(null);
  // const [isVerifyingEmail, setIsVerifyingEmail] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const displayAvatar = useMemo(() => {
    return (
      profileImage ||
      `https://ui-avatars.com/api/?name=${encodeURIComponent(
        name || "User"
      )}&background=f2c4b4&color=4a2c1a`
    );
  }, [profileImage, name]);

  const showMessage = (msg: string) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(""), 2500);
  };

  const showError = (err: unknown) => {
    setError(translateClerkError(getErrorMessage(err)));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAvatarFile(file);

    const reader = new FileReader();
    reader.onloadend = () => {
      setProfileImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

 const saveProfileInfo = async () => {
  setIsSavingProfile(true);
  setError("");

  try {
    let avatarUrlToSave = profileImage || null;

    if (avatarFile && clerkUser) {
      await clerkUser.setProfileImage({ file: avatarFile });
      await clerkUser.reload();
      // Wait a tick for Clerk to settle, then grab the fresh URL
      await new Promise((res) => setTimeout(res, 500));
      await clerkUser.reload(); // reload again after the delay
      avatarUrlToSave = clerkUser.imageUrl || avatarUrlToSave;
      // Also update the local preview to the Clerk URL
      setProfileImage(clerkUser.imageUrl || avatarUrlToSave || "");
      setAvatarFile(null); // clear the file so we don't re-upload
    }

    await updateMe(getToken, {
      name,
      username,
      profile_image: avatarUrlToSave,
    });

    await refreshUser();
    showMessage("تم حفظ معلومات الحساب بنجاح");
  } catch (err: unknown) {
    showError(err);
  } finally {
    setIsSavingProfile(false);
  }
};

// const sendEmailVerification = async () => {
//   if (!clerkUser) return;
//   setIsVerifyingEmail(true);
//   setError("");

//   try {
//     // Clean up any stale unverified emails first
//     const stale = clerkUser.emailAddresses.find(
//       (e) =>
//         e.verification?.status !== "verified" &&
//         e.id !== clerkUser.primaryEmailAddressId
//     );
//     if (stale) await stale.destroy();

//     const createdEmail = await clerkUser.createEmailAddress({
//       email: email.trim(),
//     });

//     await createdEmail.prepareVerification({ strategy: "email_code" });

//     setPendingEmailId(createdEmail.id);
//     showMessage("تم إرسال رمز التحقق إلى البريد الجديد");
//   } catch (err: unknown) {
//     showError(err);
//   } finally {
//     setIsVerifyingEmail(false);
//   }
// };

// const verifyNewEmail = async () => {
//   if (!clerkUser || !pendingEmailId) return;
//   setIsVerifyingEmail(true);
//   setError("");

//   try {
//     const targetEmail = clerkUser.emailAddresses.find(
//       (e) => e.id === pendingEmailId
//     );

//     if (!targetEmail) {
//       throw new Error("لم يتم العثور على البريد الجديد");
//     }

//     await targetEmail.attemptVerification({
//       code: emailVerificationCode.trim(),
//     });

//     await clerkUser.update({
//       primaryEmailAddressId: pendingEmailId,
//     });

//     // Remove old email addresses
//     const oldEmails = clerkUser.emailAddresses.filter(
//       (e) => e.id !== pendingEmailId
//     );
//     await Promise.all(oldEmails.map((e) => e.destroy()));

//     await clerkUser.reload();
//     await updateMe(getToken, { email: email.trim() });
//     await refreshUser();

//     setPendingEmailId(null);
//     setEmailVerificationCode("");
//     showMessage("تم تغيير البريد الإلكتروني بنجاح");
//   } catch (err: unknown) {
//     showError(err);
//   } finally {
//     setIsVerifyingEmail(false);
//   }
// };

// const cancelEmailChange = async () => {
//   if (!clerkUser || !pendingEmailId) return;

//   try {
//     const stale = clerkUser.emailAddresses.find(
//       (e) => e.id === pendingEmailId
//     );
//     if (stale) await stale.destroy();
//   } catch {
//     // ignore
//   } finally {
//     setPendingEmailId(null);
//     setEmailVerificationCode("");
//   }
// };

  // const sendEmailVerification = async () => {
  //   if (!clerkUser) return;

  //   setIsVerifyingEmail(true);
  //   setError("");

  //   try {
  //     const createdEmail = await clerkUser.createEmailAddress({
  //       email: email.trim(),
  //     });

  //     await createdEmail.prepareVerification({
  //       strategy: "email_code",
  //     });

  //     setPendingEmailId(createdEmail.id);
  //     showMessage("تم إرسال رمز التحقق إلى البريد الجديد");
  //   } catch (err: unknown) {
  //     showError(err);
  //   } finally {
  //     setIsVerifyingEmail(false);
  //   }
  // };
  // const verifyNewEmail = async () => {
  //   if (!clerkUser || !pendingEmailId) return;

  //   setIsVerifyingEmail(true);
  //   setError("");

  //   try {
  //     const targetEmail = clerkUser.emailAddresses.find(
  //       (item) => item.id === pendingEmailId
  //     );

  //     if (!targetEmail) {
  //       throw new Error("لم يتم العثور على البريد الجديد");
  //     }

  //     await targetEmail.attemptVerification({
  //       code: emailVerificationCode.trim(),
  //     });

  //     await clerkUser.update({
  //       primaryEmailAddressId: pendingEmailId,
  //     });

  //     await clerkUser.reload();

  //     await updateMe(getToken, { email });

  //     await refreshUser();

  //     setPendingEmailId(null);
  //     setEmailVerificationCode("");
  //     showMessage("تم تغيير البريد الإلكتروني بنجاح");
  //   } catch (err: unknown) {
  //     showError(err);
  //   } finally {
  //     setIsVerifyingEmail(false);
  //   }
  // };

  const savePassword = async () => {
    if (!clerkUser) return;

    setIsSavingSecurity(true);
    setError("");

    try {
      if (!newPassword || !confirmPassword) {
        throw new Error("يرجى إدخال كلمة المرور الجديدة وتأكيدها");
      }

      if (newPassword !== confirmPassword) {
        throw new Error("كلمتا المرور غير متطابقتين");
      }

      await clerkUser.updatePassword({
        currentPassword,
        newPassword,
        signOutOfOtherSessions: true,
      });

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      showMessage("تم تغيير كلمة المرور بنجاح");
    } catch (err: unknown) {
      showError(err);
    } finally {
      setIsSavingSecurity(false);
    }
  };

  // const resetPalette = async () => {
  //   setSelectedPaletteId("rose");
  //   setError("");

  //   try {
  //     await updateMe(getToken, {
  //       palette_id: "rose",
  //     });

  //     await refreshUser();
  //     showMessage("تم حذف تخصيص الألوان والعودة للوضع الافتراضي");
  //   } catch (err: unknown) {
  //     showError(err);
  //   }
  // };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap');

        .ep-root {
          direction: rtl;
          font-family: 'Noto Naskh Arabic', serif;
          min-height: 100dvh;
          background:
            radial-gradient(circle at 85% 10%, rgba(138,96,73,0.22), transparent 32%),
            radial-gradient(circle at 10% 35%, rgba(217,184,174,0.24), transparent 34%),
            #FFF7F2;

          padding: clamp(18px, 8vw, 100px) clamp(14px, 4vw, 24px);
          
          padding-bottom: max(env(safe-area-inset-bottom, 0px), 110px);
          margin: 0 auto;
        }

        @media (max-width: 640px) {
          .ep-root {
            padding-top: 28px;
          }
        }

        .ep-shell {
          width: min(100%, 980px);
          margin: 0 auto;
          display: grid;
          grid-template-columns: 320px 1fr;
          gap: 18px;
          align-items: start;
        }

        @media (max-width: 860px) {
          .ep-shell {
            grid-template-columns: 1fr;
          }
        }

        .ep-side-card,
        .ep-main-card,
        .ep-section-card {
          background: rgba(255,255,255,0.88);
          border: 1px solid rgba(138,96,73,0.09);
          box-shadow:
            0 6px 32px rgba(138,96,73,0.08),
            0 1px 4px rgba(0,0,0,0.035);

          backdrop-filter: blur(18px);
        }

        .ep-side-card {
          border-radius: 30px;
          overflow: hidden;
          position: sticky;
          top: 90px;
        }

        @media (max-width: 860px) {
          .ep-side-card {
            position: relative;
            top: 0;
          }
        }

        .ep-cover {
          height: 120px;
          background:
          linear-gradient(
            135deg,
            #7e5646 0%,
            #B89088 52%,
            #FFF7F2 100%
          );
          position: relative;
          overflow: hidden;
        }

        .ep-cover::after {
          content: '';
          position: absolute;
          inset: 0;
          opacity: 0.18;
          background-image:
                      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='16' viewBox='0 0 20 16'%3E%3Cpath d='M10 8 C8 4 2 0 1 3 C0 6 6 8 10 8 C14 8 20 6 19 3 C18 0 12 4 10 8Z' fill='white' opacity='0.9'/%3E%3Cpath d='M10 8 C8 11 2 16 1 13 C0 10 6 8 10 8 C14 8 20 10 19 13 C18 16 12 11 10 8Z' fill='white' opacity='0.6'/%3E%3C/svg%3E"),
                      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='10' viewBox='0 0 20 16'%3E%3Cpath d='M10 8 C8 4 2 0 1 3 C0 6 6 8 10 8 C14 8 20 6 19 3 C18 0 12 4 10 8Z' fill='white' opacity='0.9'/%3E%3Cpath d='M10 8 C8 11 2 16 1 13 C0 10 6 8 10 8 C14 8 20 10 19 13 C18 16 12 11 10 8Z' fill='white' opacity='0.6'/%3E%3C/svg%3E");
          background-size: 28px 28px, 42px 42px;
      }

        .ep-avatar-wrap {
          margin-top: -48px;
          display: flex;
          justify-content: center;
          position: relative;
          z-index: 2;
        }

        .ep-avatar-ring {
          width: 104px;
          height: 104px;
          border-radius: 30px;
          border: 4px solid white;
          overflow: hidden;
          background: #FFF7F2;
          box-shadow: 0 10px 28px rgba(140,106,93,0.24);
          position: relative;
        }

        .ep-avatar-ring img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .ep-upload-floating {
          position: absolute;
          bottom: -8px;
          left: calc(50% - 52px);
          transform: translateX(-50%);
          width: 38px;
          height: 38px;
          border-radius: 999px;
          border: 2px solid white;
           background:
          linear-gradient(
            135deg,
            #7e5646,
            #B89088
          );
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          box-shadow: 0 6px 16px rgba(138,96,73,0.35);
        }

        .ep-side-body {
          padding: 22px;
          text-align: center;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .ep-name {
          font-family: 'Amiri', serif;
          font-size: 1.45rem;
          font-weight: 700;
          color: #664f40;
          line-height: 1.15;
        }

        .ep-username {
          font-size: 0.82rem;
          color: #B89088;
          font-weight: 700;
        }

        .ep-upload-btn,
        .ep-small-btn {
          border: 1.5px solid rgba(140,106,93,0.16);
          background: rgba(255,247,242,0.8);
          color: #7e5646;
          border-radius: 14px;
          padding: 11px 14px;
          font-family: 'Noto Naskh Arabic', serif;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .ep-upload-btn:hover,
        .ep-small-btn:hover {
          background: rgba(138,96,73,0.07);
          color: #7e5646;
          border-color: rgba(138,96,73,0.3);
        }

        .ep-main-card {
          border-radius: 30px;
          padding: clamp(18px, 4vw, 28px);
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .ep-page-head {
          display: flex;
          justify-content: space-between;
          gap: 14px;
          align-items: flex-start;
          margin-bottom: 4px;
        }

        .ep-title {
          font-family: 'Amiri', serif;
          font-size: clamp(1.6rem, 5vw, 2.35rem);
          color: #664f40;
          line-height: 1.1;
          margin: 0;
        }

        .ep-subtitle {
          margin: 6px 0 0;
          color: #B89088;
          font-size: 0.88rem;
          line-height: 1.6;
        }

        .ep-back-btn {
          border: none;
          background: rgba(138,96,73,0.08);
          color: #7e5646;
          width: 42px;
          height: 42px;
          border-radius: 16px;
          cursor: pointer;
          font-size: 1rem;
          flex-shrink: 0;
        }

        .ep-section-card {
          border-radius: 24px;
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .ep-section-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .ep-section-title {
          display: flex;
          align-items: center;
          gap: 9px;
          font-family: 'Amiri', serif;
          font-size: 1.15rem;
          font-weight: 700;
          color: #664f40;
        }

        .ep-section-hint {
          color: #B89088;
          font-size: 0.76rem;
          font-weight: 700;
        }

        .ep-fields-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 14px;
        }

        @media (max-width: 640px) {
          .ep-fields-grid {
            grid-template-columns: 1fr;
          }
        }

        .ep-field {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .ep-field.full {
          grid-column: 1 / -1;
        }

        .ep-label {
          font-size: 0.75rem;
          font-weight: 800;
          color: #7e5646;
          padding-right: 4px;
        }

        .ep-input {
          width: 100%;
          box-sizing: border-box;
          padding: 14px 16px;
          border-radius: 16px;
          border: 1.5px solid rgba(140,106,93,0.13);
          background: rgba(255,247,242,0.66);
          font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.92rem;
          color: #664f40;
          font-weight: 600;
          outline: none;
          direction: rtl;
          transition: all 0.22s ease;
        }

        .ep-input:focus {
          border-color: rgba(140,106,93,0.45);
          background: white;
          box-shadow: 0 0 0 4px rgba(138,96,73,0.08);
        }

        .ep-input::placeholder {
          color: #B89088;
          font-weight: 400;
        }

        .ep-palette-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 10px;
        }

        @media (max-width: 640px) {
          .ep-palette-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        .ep-palette-btn {
          padding: 14px 10px;
          border-radius: 18px;
          border: 2px solid transparent;
          background: rgba(253,248,245,0.6);
          cursor: pointer;
          transition: all 0.22s ease;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 8px;
          font-family: 'Noto Naskh Arabic', serif;
        }

        .ep-palette-btn.selected {
          border-color: #7e5646;
          background: rgba(138,96,73,0.07);
          box-shadow: 0 2px 12px rgba(138,96,73,0.12);
        }

        .ep-palette-dots {
          display: flex;
          gap: 4px;
        }

        .ep-palette-dot {
          width: 14px;
          height: 14px;
          border-radius: 50%;
          border: 1.5px solid rgba(255,255,255,0.8);
          box-shadow: 0 1px 4px rgba(0,0,0,0.12);
        }

        .ep-palette-name {
          font-size: 0.72rem;
          font-weight: 800;
          color: #6b4a3e;
        }

        .ep-actions {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
        }

        .ep-primary-btn,
        .ep-danger-btn,
        .ep-outline-btn {
          border-radius: 16px;
          padding: 14px 18px;
          border: none;
          font-family: 'Noto Naskh Arabic', serif;
          font-weight: 800;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          transition: all 0.22s ease;
        }

        .ep-primary-btn {
           background:
            linear-gradient(
              135deg,
              #7e5646 0%,
              #B89088 100%
            );
          color: white;
          box-shadow: 0 8px 24px  0 8px 24px rgba(140,106,93,0.26);
        }

        .ep-primary-btn:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 10px 30px rgba(140,106,93,0.36);
        }

        .ep-primary-btn:disabled,
        .ep-danger-btn:disabled,
        .ep-outline-btn:disabled {
          opacity: 0.55;
          cursor: not-allowed;
          transform: none;
        }

        .ep-outline-btn {
          background: rgba(253,248,245,0.76);
          color: #7e5646;
          border: 1.5px solid rgba(140,106,93,0.16);
        }

        .ep-danger-btn {
          background: rgba(239,68,68,0.06);
          color: #dc2626;
          border: 1.5px solid rgba(239,68,68,0.16);
        }

        .ep-alert {
          padding: 12px 16px;
          border-radius: 16px;
          font-size: 0.84rem;
          font-weight: 700;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .ep-alert.error {
          background: rgba(239,68,68,0.06);
          border: 1px solid rgba(239,68,68,0.15);
          color: #dc2626;
        }

        .ep-alert.success {
          background: rgba(16,185,129,0.08);
          border: 1px solid rgba(16,185,129,0.16);
          color: #059669;
        }

        .ep-spinner {
          width: 17px;
          height: 17px;
          border: 2.5px solid rgba(255,255,255,0.3);
          border-top-color: white;
          border-radius: 50%;
          animation: ep-spin 0.7s linear infinite;
        }

        @keyframes ep-spin {
          to { transform: rotate(360deg); }
        }

        @media (max-width: 640px) {
          .ep-main-card,
          .ep-side-card {
            border-radius: 24px;
          }

          .ep-page-head {
            align-items: center;
          }

          .ep-section-card {
            padding: 16px;
          }

          .ep-actions {
            position: sticky;
            bottom: 0;
            z-index: 20;
            background: rgba(255,255,255,0.82);
            backdrop-filter: blur(18px);
            border-radius: 20px;
            padding: 10px;
            border: 1px solid rgba(138,96,73,0.08);
          }

          .ep-primary-btn,
          .ep-outline-btn,
          .ep-danger-btn {
            flex: 1;
            min-width: 130px;
          }
        }
      `}</style>

      <div className="ep-root">
        <div className="ep-shell">
          <motion.aside
            className="ep-side-card"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
          >
            <div className="ep-cover" />

            <div className="ep-avatar-wrap">
              <div className="ep-avatar-ring">
                <img src={displayAvatar} alt={name || "profile"} />
              </div>

              <button
                type="button"
                className="ep-upload-floating"
                onClick={() => fileInputRef.current?.click()}
                title="رفع صورة"
              >
                📷
              </button>
            </div>

            <div className="ep-side-body">
              <div>
                <div className="ep-name">{name || "حسابي"}</div>
                <div className="ep-username">
                  {username ? `@${username}` : "بدون اسم مستخدم"}
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={handleImageUpload}
              />

              <button
                type="button"
                className="ep-upload-btn"
                onClick={() => fileInputRef.current?.click()}
              >
                رفع صورة جديدة
              </button>
            </div>
          </motion.aside>

          <motion.main
            className="ep-main-card"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.05 }}
          >
            <div className="ep-page-head">
              <div>
                <h1 className="ep-title">إعدادات الحساب</h1>
                <p className="ep-subtitle">
                  عدّلي معلوماتكِ الشخصية، الأمان، والمظهر بطريقة سهلة وآمنة.
                </p>
              </div>

              <button
                type="button"
                className="ep-back-btn"
                onClick={() => navigate("/profile")}
              >
                ←
              </button>
            </div>

            <AnimatePresence>
              {error && (
                <motion.div
                  className="ep-alert error"
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <span>⚠️</span>
                  {error}
                </motion.div>
              )}

              {success && (
                <motion.div
                  className="ep-alert success"
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <span>✓</span>
                  {success}
                </motion.div>
              )}
            </AnimatePresence>

            <section className="ep-section-card">
              <div className="ep-section-head">
                <div className="ep-section-title">👤 المعلومات الشخصية</div>
                <span className="ep-section-hint">الاسم واسم المستخدم</span>
              </div>

              <div className="ep-fields-grid">
                <div className="ep-field">
                  <label className="ep-label">الاسم المفضل</label>
                  <input
                    className="ep-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="كيف نحب أن نناديكِ؟"
                    autoComplete="name"
                  />
                </div>

                <div className="ep-field">
                  <label className="ep-label">اسم المستخدم</label>
                  <input
                    className="ep-input"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="username"
                    autoComplete="username"
                    autoCapitalize="none"
                  />
                </div>
              </div>

              <div className="ep-actions">
                <button
                  type="button"
                  className="ep-primary-btn"
                  disabled={isSavingProfile}
                  onClick={saveProfileInfo}
                >
                  {isSavingProfile ? (
                    <>
                      <span className="ep-spinner" />
                      جاري الحفظ...
                    </>
                  ) : (
                    <>💾 حفظ المعلومات</>
                  )}
                </button>
              </div>
            </section>

            {/* <section className="ep-section-card">
              <div className="ep-section-head">
                <div className="ep-section-title">📧 البريد الإلكتروني</div>
                <span className="ep-section-hint">يحتاج تحقق</span>
              </div>

              <div className="ep-fields-grid">
                <div className="ep-field full">
                  <label className="ep-label">البريد الإلكتروني</label>
                  <input
                    className="ep-input"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@email.com"
                    autoComplete="email"
                    inputMode="email"
                    disabled={!!pendingEmailId}
                  />
                </div>

                {pendingEmailId && (
                  <div className="ep-field full">
                    <label className="ep-label">رمز التحقق</label>
                    <input
                      className="ep-input"
                      value={emailVerificationCode}
                      onChange={(e) => setEmailVerificationCode(e.target.value)}
                      placeholder="اكتبي الرمز الذي وصلكِ"
                    />
                  </div>
                )}
              </div>

              <div className="ep-actions">
                {!pendingEmailId ? (
                  <button
                    type="button"
                    className="ep-primary-btn"
                    disabled={isVerifyingEmail}
                    onClick={sendEmailVerification}
                  >
                    {isVerifyingEmail ? (
                      <>
                        <span className="ep-spinner" />
                        جاري الإرسال...
                      </>
                    ) : (
                      <>إرسال رمز التحقق</>
                    )}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      className="ep-primary-btn"
                      disabled={isVerifyingEmail}
                      onClick={verifyNewEmail}
                    >
                      {isVerifyingEmail ? (
                        <>
                          <span className="ep-spinner" />
                          جاري التحقق...
                        </>
                      ) : (
                        <>تأكيد البريد الجديد</>
                      )}
                    </button>

                    <button
                      type="button"
                      className="ep-outline-btn"
                      disabled={isVerifyingEmail}
                      onClick={cancelEmailChange}
                    >
                      إلغاء
                    </button>
                  </>
                )}
              </div>
            </section> */}

            <section className="ep-section-card">
              <div className="ep-section-head">
                <div className="ep-section-title">🔒 كلمة المرور</div>
                <span className="ep-section-hint">الأمان</span>
              </div>

              <div className="ep-fields-grid">
                <div className="ep-field full">
                  <label className="ep-label">كلمة المرور الحالية</label>
                  <input
                    className="ep-input"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                  />
                </div>

                <div className="ep-field">
                  <label className="ep-label">كلمة المرور الجديدة</label>
                  <input
                    className="ep-input"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="new-password"
                  />
                </div>

                <div className="ep-field">
                  <label className="ep-label">تأكيد كلمة المرور</label>
                  <input
                    className="ep-input"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="new-password"
                  />
                </div>
              </div>

              <div className="ep-actions">
                <button
                  type="button"
                  className="ep-primary-btn"
                  disabled={isSavingSecurity}
                  onClick={savePassword}
                >
                  {isSavingSecurity ? (
                    <>
                      <span className="ep-spinner" />
                      جاري التحديث...
                    </>
                  ) : (
                    <>تغيير كلمة المرور</>
                  )}
                </button>
              </div>
            </section>

            {/* <section className="ep-section-card">
              <div className="ep-section-head">
                <div className="ep-section-title">🎨 المظهر</div>
                <span className="ep-section-hint">ألوان الحساب</span>
              </div>

              <div className="ep-palette-grid">
                {PALETTES.map((palette) => (
                  <motion.button
                    key={palette.id}
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => setSelectedPaletteId(palette.id)}
                    className={`ep-palette-btn${
                      selectedPaletteId === palette.id ? " selected" : ""
                    }`}
                  >
                    <div className="ep-palette-dots">
                      <div
                        className="ep-palette-dot"
                        style={{ backgroundColor: palette.primary }}
                      />
                      <div
                        className="ep-palette-dot"
                        style={{ backgroundColor: palette.accent }}
                      />
                    </div>
                    <span className="ep-palette-name">{palette.name}</span>
                  </motion.button>
                ))}
              </div>

              <div className="ep-actions">
                <button
                  type="button"
                  className="ep-primary-btn"
                  disabled={isSavingProfile}
                  onClick={saveProfileInfo}
                >
                  حفظ المظهر
                </button>

                <button
                  type="button"
                  className="ep-outline-btn"
                  onClick={resetPalette}
                >
                  حذف تخصيص الألوان
                </button>
              </div>
            </section> */}

            <section className="ep-section-card">
              <div className="ep-section-head">
                <div className="ep-section-title">⚠️ المنطقة الحساسة</div>
                <span className="ep-section-hint">إجراءات الحساب</span>
              </div>

              <p style={{ margin: 0, color: "#9E7660", lineHeight: 1.7 }}>
                يمكنكِ الرجوع دون حفظ، أو التواصل مع الإدارة لحذف الحساب بالكامل.
              </p>

              <div className="ep-actions">
                <button
                  type="button"
                  className="ep-outline-btn"
                  onClick={() => navigate("/profile")}
                >
                  رجوع للملف الشخصي
                </button>
              </div>
            </section>
          </motion.main>
        </div>
      </div>
    </>
  );
};

export default EditProfilePage;