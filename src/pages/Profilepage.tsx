import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useClerk } from "@clerk/clerk-react";
import { AnimatePresence, motion } from "framer-motion";
import { UI_STRINGS } from "../constants";
import { useSession } from "../hooks/useSession";



const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { signOut } = useClerk();
  const [showCancelPopup, setShowCancelPopup] = useState(false);
  const { clerkUser, refreshUser, isAdmin, isSpecialist, appUser } = useSession();

  useEffect(() => {
    if (!clerkUser) {
      navigate("/auth", { replace: true });
    }
  }, [clerkUser, navigate]);

  if (!clerkUser) {
    return null;
  }



  const handleEditProfile = () => navigate("/edit-profile");
  const handleEditSpecialistProfile = () => navigate("/specialist/profile");
  const handleEditLandingPageContent = () => navigate("/admin/landing")
  const handleLogout = async () => {
    await signOut();
    await refreshUser();
    navigate("/", { replace: true });
  };

  const isSubscribed = !!appUser?.subscription_active;

  const ADMIN_WHATSAPP_NUMBER = import.meta.env.VITE_ADMIN_WHATSAPP_NUMBER;
   // replace with actual number
    const sendWhatsApp = (msg: string) => {
      window.open(
        `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`,
        "_blank"
      );
    };

    // get user identity for the message
    const userIdentifier =
      clerkUser?.fullName ||
      clerkUser?.username ||
      appUser?.email ||
      "مستخدمة";

    const handleSubscribe = (plan: "monthly" | "annual") => {
      const planLabel = plan === "monthly" ? "الشهري (49 د)" : "السنوي (399 د)";
      sendWhatsApp(
        `مرحباً 🌸\nأريد الاشتراك في الخطة ${planLabel}.\nالاسم: ${userIdentifier}\nأرجو مساعدتي في إتمام عملية الدفع. شكراً جزيلاً!`
      );
    };

    const handleCancelSubscription = () => {
      setShowCancelPopup(true);
      sendWhatsApp(
        `مرحباً،\nأرغب في إلغاء اشتراكي الحالي.\nالاسم: ${userIdentifier}\nأرجو المساعدة في ذلك. شكراً.`
      );
    };

    const handleContactSupport = () => {
      setShowCancelPopup(true);
      sendWhatsApp(
        `مرحباً،\nأحتاج إلى مساعدة.\nالاسم: ${userIdentifier}\nأرجو التوضيح. شكراً.`
      );
    };

    
    const quickLinks = [
      { label: "تعديل الملف الشخصي", icon: "✏️", onClick: handleEditProfile  },
      { label: "تعديل الملف المهني", icon: "🪞", condition: isSpecialist, onClick: handleEditSpecialistProfile},
      { label: "تعديل الصفحة الرئيسية", icon: "🎨", condition: isAdmin, onClick: handleEditLandingPageContent },
      { label: "تواصل مع الدعم", icon: "💬", onClick: handleContactSupport }]
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap');

        .pfp-root {
          direction: rtl;
          font-family: 'Noto Naskh Arabic', serif;
          min-height: 100dvh;
          background: #FFF7F2;
          padding: clamp(20px, 5vw, 90px) clamp(16px, 4vw, 24px);
          padding-bottom: max(env(safe-area-inset-bottom, 0px), 100px);
         
          margin: 0 auto;
        }

        /* ── Main card ── */
        .pfp-card {
          background: rgba(255,255,255,0.92);

          border: 1px solid rgba(138,96,73,0.09);

          border-radius: 28px;
          overflow: hidden;

          box-shadow:
            0 4px 32px rgba(138,96,73,0.07),
            0 1px 4px rgba(0,0,0,0.04);

          backdrop-filter: blur(16px);
        }

        /* ── Cover + avatar hero ── */
       .pfp-cover {
          position: relative;
          height: clamp(90px, 15vw, 120px);
          overflow: visible;
          z-index: 2;
        }

        .pfp-cover-bg {
          position: absolute;
          inset: 0;
        }

        .pfp-cover-bg.rose {
          background:
            linear-gradient(
              135deg,
              #B89088 0%,
              #7e5646 50%,
              #FFF7F2 100%
            );
        }

        .pfp-cover-bg.teal {
          background:
            linear-gradient(
              135deg,
              #B89088 0%,
              #7e5646 50%,
              #FFF7F2 100%
            );
        }

        .pfp-cover-dots {
          position: absolute;
          inset: 0;
          opacity: 0.15;

          background-image:
            url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='16' viewBox='0 0 20 16'%3E%3Cpath d='M10 8 C8 4 2 0 1 3 C0 6 6 8 10 8 C14 8 20 6 19 3 C18 0 12 4 10 8Z' fill='white' opacity='0.9'/%3E%3Cpath d='M10 8 C8 11 2 16 1 13 C0 10 6 8 10 8 C14 8 20 10 19 13 C18 16 12 11 10 8Z' fill='white' opacity='0.6'/%3E%3C/svg%3E"),
            url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='10' viewBox='0 0 20 16'%3E%3Cpath d='M10 8 C8 4 2 0 1 3 C0 6 6 8 10 8 C14 8 20 6 19 3 C18 0 12 4 10 8Z' fill='white' opacity='0.9'/%3E%3Cpath d='M10 8 C8 11 2 16 1 13 C0 10 6 8 10 8 C14 8 20 10 19 13 C18 16 12 11 10 8Z' fill='white' opacity='0.6'/%3E%3C/svg%3E");

          background-size: 64px 52px, 36px 30px;
          background-position: 0 0, 22px 18px;
        }

        /* ── Avatar ── */
        .pfp-avatar-wrap {
          position: absolute;
          bottom: -36px;
          right: clamp(20px, 5vw, 32px);
          z-index: 5;
          
        }
       
        .pfp-avatar {
          width: 76px;
          height: 76px;
    
          position: relative;
          z-index: 6;
          border-radius: 22px;

          border: 3px solid white;

          box-shadow:
            0 6px 24px rgba(138,96,73,0.2);

          overflow: hidden;

          background: #FFF7F2;

          display: flex;
          align-items: center;
          justify-content: center;

          font-family: 'Amiri', serif;
          font-size: 1.8rem;
          font-weight: 700;

          color: #7e5646;
         
        }

        .pfp-avatar.teal {
          color: #7e5646;
        }

        .pfp-avatar img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        /* ── Profile identity ── */
        .pfp-identity {
          padding: clamp(52px, 8vw, 60px) clamp(20px, 5vw, 32px) 0;

          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .pfp-name {
          font-family: 'Amiri', serif;
          font-size: clamp(1.4rem, 5vw, 2rem);
          font-weight: 700;
          color: #664f40;
          line-height: 1.1;
          right: clamp(20px, 5vw, 32px);
        }

        .pfp-email {
          font-size: 0.82rem;
          color: #B89088;
          font-weight: 500;
        }

        .pfp-badge-row {
          display: flex;
          align-items: center;
          gap: 8px;

          margin-top: 8px;

          flex-wrap: wrap;
        }

        .pfp-badge {
          display: inline-flex;
          align-items: center;
          gap: 5px;

          padding: 5px 14px;
          border-radius: 100px;

          font-size: 0.7rem;
          font-weight: 700;

          letter-spacing: 0.06em;
          text-transform: uppercase;
        }

        .pfp-badge.subscribed {
          background: rgba(138,96,73,0.1);

          color: #7e5646;

          border: 1px solid rgba(138,96,73,0.2);
        }

        .pfp-badge.limited {
          background: rgba(217,184,174,0.1);

          color: #B89088;

          border: 1px solid rgba(217,184,174,0.2);
        }

        .pfp-badge.specialist {
          background: rgba(138,96,73,0.1);

          color: #7e5646;

          border: 1px solid rgba(138,96,73,0.2);
        }

        .pfp-badge.admin {
          background: rgba(217,184,174,0.1);

          color: #7e5646;

          border: 1px solid rgba(217,184,174,0.2);
        }

        .pfp-badge-dot {
          width: 6px;
          height: 6px;

          border-radius: 50%;

          flex-shrink: 0;
        }

        /* ── Content grid ── */
        .pfp-body {
          padding: clamp(20px, 5vw, 32px);

          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .pfp-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 14px;
        }

        @media (min-width: 560px) {
          .pfp-grid {
            grid-template-columns: 1fr 1fr;
          }
        }

        /* ── Section card ── */
        .pfp-section {
          border-radius: 20px;
          overflow: hidden;

          border: 1px solid rgba(138,96,73,0.09);

          background: rgba(255,247,242,0.5);
        }

        .pfp-section.teal-tint {
          background: rgba(255,247,242,0.6);

          border-color: rgba(138,96,73,0.1);
        }

        .pfp-section-head {
          padding: 14px 18px;

          border-bottom: 1px solid rgba(138,96,73,0.07);

          display: flex;
          align-items: center;
          gap: 8px;
        }

        .pfp-section-head.teal {
          border-color: rgba(138,96,73,0.07);
        }

        .pfp-section-title {
          font-family: 'Amiri', serif;
          font-size: 0.95rem;
          font-weight: 700;
          color: #664f40;
        }

        .pfp-section-body {
          padding: 16px 18px;

          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        /* ── Subscription CTA ── */
        .pfp-sub-hint {
          font-size: 0.82rem;
          color: #7e5646;
          line-height: 1.65;
        }

        .pfp-sub-active {
          font-size: 0.82rem;
          font-weight: 700;

          display: flex;
          align-items: center;
          gap: 6px;
        }

        .pfp-sub-active.green {
          color: #7e5646;
        }

        .pfp-sub-active.teal {
          color: #7e5646;
        }

        .pfp-btn-primary {
          width: 100%;
          padding: 13px;

          background:
            linear-gradient(
              135deg,
              #7e5646 0%,
              #B89088 100%
            );

          color: white;

          border: none;
          border-radius: 14px;

          font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.88rem;
          font-weight: 700;

          cursor: pointer;

          box-shadow:
            0 4px 16px rgba(138,96,73,0.28);

          transition: all 0.22s ease;

          position: relative;
          overflow: hidden;

          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
        }

        .pfp-btn-primary::after {
          content: '';
          position: absolute;
          inset: 0;

          background:
            linear-gradient(
              135deg,
              rgba(255,255,255,0.12) 0%,
              transparent 60%
            );

          pointer-events: none;
        }

        .pfp-btn-primary:hover {
          box-shadow:
            0 6px 22px rgba(140,106,93,0.38);

          transform: translateY(-1px);
        }

        .pfp-btn-outline {
          width: 100%;
          padding: 12px;

          background: rgba(255,247,242,0.8);

          color: #7e5646;

          border: 1.5px solid rgba(138,96,73,0.2);

          border-radius: 14px;

          font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.85rem;
          font-weight: 700;

          cursor: pointer;

          transition: all 0.2s ease;

          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
        }

        .pfp-btn-outline:hover {
          background: rgba(138,96,73,0.06);

          border-color: rgba(138,96,73,0.32);
        }

        .pfp-cancel-link {
          background: none;
          border: none;

          cursor: pointer;

          font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.75rem;

          color: #B89088;

          font-weight: 600;

          text-align: center;

          transition: color 0.18s ease;

          padding: 4px;

          text-decoration: underline;
          text-underline-offset: 3px;
        }

        .pfp-cancel-link:hover {
          color: #ef4444;
        }

        .pfp-teal-note {
          font-size: 0.72rem;
          font-weight: 700;

          letter-spacing: 0.14em;
          text-transform: uppercase;

          color: #7e5646;

          opacity: 0.7;
        }

        /* ── Quick links ── */
        .pfp-links-list {
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .pfp-link-row {
          display: flex;
          align-items: center;
          justify-content: space-between;

          padding: 11px 12px;

          border-radius: 12px;

          border: none;
          background: none;

          cursor: pointer;

          font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.88rem;
          font-weight: 600;

          color: #7e5646;

          transition: all 0.18s ease;

          width: 100%;
          text-align: right;

          -webkit-tap-highlight-color: transparent;
        }

        .pfp-link-row:hover {
          background: rgba(138,96,73,0.06);

          color: #7e5646;
        }

        .pfp-link-left {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .pfp-link-icon {
          width: 30px;
          height: 30px;

          border-radius: 9px;

          background: rgba(138,96,73,0.07);

          border: 1px solid rgba(138,96,73,0.1);

          display: flex;
          align-items: center;
          justify-content: center;

          font-size: 0.9rem;

          flex-shrink: 0;

          transition: background 0.18s ease;
        }

        .pfp-link-row:hover .pfp-link-icon {
          background: rgba(138,96,73,0.12);
        }

        .pfp-link-arrow {
          font-size: 0.85rem;
          color: #B89088;

          transition: transform 0.18s ease;
        }

        .pfp-link-row:hover .pfp-link-arrow {
          transform: translateX(-3px);
        }

        /* ── Divider ── */
        .pfp-divider {
          height: 1px;
          background: rgba(138,96,73,0.07);
        }

        /* ── Logout ── */
        .pfp-logout-wrap {
          padding: clamp(16px, 4vw, 24px) clamp(20px, 5vw, 32px);

          border-top: 1px solid rgba(138,96,73,0.07);

          display: flex;
          justify-content: center;
        }

        .pfp-logout-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;

          padding: 12px 28px;

          border-radius: 14px;

          background: rgba(239,68,68,0.05);

          border: 1.5px solid rgba(239,68,68,0.15);

          color: #ef4444;

          font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.88rem;
          font-weight: 700;

          cursor: pointer;

          transition: all 0.2s ease;
        }

        .pfp-logout-btn:hover {
          background: rgba(239,68,68,0.08);

          border-color: rgba(239,68,68,0.3);
        }

        .pfp-logout-btn:active {
          transform: scale(0.97);
        }
      `}</style>

      <div className="pfp-root">
        <motion.div
          className="pfp-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        >

          {/* ── Cover + Avatar ── */}
          <div className="pfp-cover">
            <div className={`pfp-cover-bg `} />
            <div className="pfp-cover-dots" />
            <div className="pfp-avatar-wrap">
              <div className={`pfp-avatar`}>
                {appUser?.profile_image
                  ? <img src={appUser.profile_image} alt={appUser.name || "مستخدم"} />
                  : appUser?.name?.charAt(0) ?? "؟"}
              </div>
            </div>
          </div>

          {/* ── Identity ── */}
          <div className="pfp-identity">
            <div className="pfp-name">{appUser?.name}</div>
            <div className="pfp-email">{appUser?.email}</div>
            <div className="pfp-badge-row">
              {isSpecialist ? (
                <span className="pfp-badge specialist">
                  <span className="pfp-badge-dot" style={{ background: "#0d9488" }} />
                  مختصة أنا
                </span>
              ) : isAdmin ? (
                <span className="pfp-badge admin">
                  <span className="pfp-badge-dot" style={{ background: "#6366f1" }} />
                  مديرة
                </span>
              ) : isSubscribed ? (
                <span className="pfp-badge subscribed">
                  <span className="pfp-badge-dot" style={{ background: "#10b981", animation: "ps-pulse 2s ease-in-out infinite" }} />
                  مشتركة فعالة
                </span>
              ) : (
                <span className="pfp-badge limited">عضوية محدودة</span>
              )}
            </div>
          </div>

          {/* ── Body ── */}
          <div className="pfp-body">
            <div className="pfp-grid">

              {/* Subscription / account status */}
              <div className={`pfp-section$`}>
                <div className={`pfp-section-head`}>
                  <span style={{ fontSize: "1rem" }}>{isSpecialist || isAdmin ? "🧑‍⚕️" : isSubscribed ? "✅" : "💎"}</span>
                  <span className="pfp-section-title">تفاصيل الحساب</span>
                </div>
                <div className="pfp-section-body">
                  {!isSubscribed && !isSpecialist && !isAdmin? (
                    <>
                      <p className="pfp-sub-hint">أنتِ حالياً على الخطة المجانية. اشتركي لتصلي لجميع الدورات والكتب.</p>
                      <button className="pfp-btn-primary" onClick={() => handleSubscribe("monthly")}>
                        <span>⚡</span> اشتراك شهري — 49 د
                      </button>
                      <button className="pfp-btn-outline" onClick={() => handleSubscribe("annual")}>
                        <span>🌟</span> اشتراك سنوي — 399 د
                      </button>
                    </>
                  ) : (
                    <>
                      <div className={`pfp-sub-active`}>
                        <span>{(isSpecialist || isAdmin) ? "🟢" : "✓"}</span>
                        {(isSpecialist || isAdmin)
                          ? "ملفكِ المهني نشط ويظهر للمستخدمين"
                          : "اشتراككِ فعال ويتم تجديده تلقائياً"}
                      </div>
                      {!isSpecialist && !isAdmin && (
                          <button
                            className="pfp-cancel-link"
                            onClick={handleCancelSubscription}
                          >
                            إلغاء الاشتراك
                          </button>
                        )}
                   <AnimatePresence>
                      {showCancelPopup && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.92, y: 20 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.92, y: 10 }}
                          transition={{ duration: 0.22 }}
                          style={{
                            position: "fixed",
                            inset: 0,
                            zIndex: 999,
                            background: "rgba(45,31,26,0.18)",
                            backdropFilter: "blur(8px)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: "20px",
                          }}
                          onClick={() => setShowCancelPopup(false)}
                        >
                          <div
                            onClick={(e) => e.stopPropagation()}
                            style={{
                              width: "min(92vw, 360px)",
                              background: "rgba(255,255,255,0.96)",
                              borderRadius: "28px",
                              padding: "24px",
                              boxShadow: "0 20px 50px rgba(123,74,45,0.18)",
                              border: "1px solid rgba(201,107,82,0.12)",
                              direction: "rtl",
                              position: "relative",
                              fontFamily: "'Noto Naskh Arabic', serif",
                            }}
                          >
                            {/* Close button */}
                            <button
                              onClick={() => setShowCancelPopup(false)}
                              style={{
                                position: "absolute",
                                top: "14px",
                                left: "14px",
                                width: "38px",
                                height: "38px",
                                borderRadius: "999px",
                                border: "1px solid rgba(201,107,82,0.14)",
                                background: "rgba(253,248,245,0.9)",
                                cursor: "pointer",
                                fontSize: "1rem",
                                color: "#8a6055",
                              }}
                            >
                              ✕
                            </button>

                            <div
                              style={{
                                fontSize: "2.4rem",
                                marginBottom: "14px",
                                textAlign: "center",
                              }}
                            >
                              ✅
                            </div>

                            <h3
                              style={{
                                margin: 0,
                                textAlign: "center",
                                color: "#664f40",
                                fontSize: "1.2rem",
                                fontWeight: 700,
                                marginBottom: "10px",
                              }}
                            >
                              تم إلغاء الاشتراك
                            </h3>

                            <p
                              style={{
                                margin: 0,
                                textAlign: "center",
                                color: "#9E7660",
                                fontSize: "0.92rem",
                                lineHeight: 1.7,
                              }}
                            >
                              يمكنكِ العودة والاشتراك مرة أخرى في أي وقت 🌷
                            </p>

                            <button
                              onClick={() => setShowCancelPopup(false)}
                              style={{
                                marginTop: "22px",
                                width: "100%",
                                border: "none",
                                borderRadius: "16px",
                                padding: "14px",
                                background: "linear-gradient(135deg,#c96b52,#b85940)",
                                color: "white",
                                fontWeight: 700,
                                cursor: "pointer",
                                fontFamily: "'Noto Naskh Arabic', serif",
                                boxShadow: "0 8px 24px rgba(201,107,82,0.25)",
                              }}
                            >
                              حسناً
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                      {isSpecialist && (
                        <div className="pfp-teal-note">التحقق من البيانات متاح عبر لوحة التحكم</div>
                      )}
                    </>
                  )}
                </div>
              </div>

              {/* Quick links */}
              <div className="pfp-section">
                <div className="pfp-section-head">
                  <span style={{ fontSize: "1rem" }}>⚙️</span>
                  <span className="pfp-section-title">إعدادات سريعة</span>
                </div>
                <div className="pfp-section-body" style={{ padding: "10px 10px" }}>
                  <div className="pfp-links-list">
                    {quickLinks
                      .filter((link) => link.condition === undefined || link.condition)
                      .map((link, i) => (
                      <React.Fragment key={i}>
                        <motion.button
                          className="pfp-link-row"
                          onClick={link.onClick}
                          whileTap={{ scale: 0.97 }}
                        >
                          <div className="pfp-link-left">
                            <div className="pfp-link-icon">{link.icon}</div>
                            <span>{link.label}</span>
                          </div>
                          <span className="pfp-link-arrow">←</span>
                        </motion.button>
                        {i < quickLinks.length - 1 && (
                          <div style={{ height: 1, background: "rgba(201,107,82,0.05)", margin: "0 12px" }} />
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              </div>

            </div>
          </div>

          {/* ── Logout ── */}
          <div className="pfp-logout-wrap">
            <motion.button
              className="pfp-logout-btn"
              onClick={handleLogout}
              whileTap={{ scale: 0.96 }}
            >
              <span>🚪</span> {UI_STRINGS.logout}
            </motion.button>
          </div>

        </motion.div>
      </div>
    </>
  );
};

export default ProfilePage;