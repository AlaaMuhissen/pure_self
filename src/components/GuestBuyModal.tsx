// import { useNavigate } from "react-router-dom";


// interface GuestBuyModalProps {
//   isOpen: boolean;
//   onClose: () => void;
//   contentTitle: string;
//   onAskWhatsApp: () => void;
// }

// export function GuestBuyModal({
//   isOpen,
//   onClose,
//   contentTitle,
//   onAskWhatsApp,
// }: GuestBuyModalProps) {
//   const router = useNavigate();

//   if (!isOpen) return null;

//   const handleSignUp = () => {
//     onClose();
//     router("/auth"); // adjust to your auth route
//   };

//   const handleAsk = () => {
//     onClose();
//     onAskWhatsApp();
//   };

//   return (
//     <div
//       className="gbm-overlay"
//       role="dialog"
//       aria-modal="true"
//       aria-label="تسجيل الدخول مطلوب"
//       onClick={(e) => e.target === e.currentTarget && onClose()}
//     >
//       <div className="gbm-card" dir="rtl">
//         {/* Icon */}
//         <div className="gbm-icon">🔐</div>

//         {/* Title */}
//         <h2 className="gbm-title">يلزمكِ تسجيل الدخول</h2>

//         {/* Body */}
//         <p className="gbm-body">
//           للحصول على هذا المحتوى
//           <span className="gbm-content-name">«{contentTitle}»</span>
//           يجب أن يكون لديكِ حساب على المنصة.
//         </p>

//         {/* Choices */}
//         <div className="gbm-actions">
//           {/* Choice 2 — primary CTA */}
//           <button className="gbm-btn gbm-btn-primary" onClick={handleSignUp}>
//             <span className="gbm-btn-icon">✨</span>
//             إنشاء حساب جديد
//           </button>

//           {/* Choice 3 — WhatsApp inquiry */}
//           <button className="gbm-btn gbm-btn-whatsapp" onClick={handleAsk}>
//             <span className="gbm-btn-icon">💬</span>
//             أريد الاستفسار عن المحتوى
//           </button>

//           {/* Choice 1 — dismiss */}
//           <button className="gbm-btn gbm-btn-ghost" onClick={onClose}>
//             لا شكراً، ربما لاحقاً
//           </button>
//         </div>
//       </div>

//       <style>{`
//         .gbm-overlay {
//           position: fixed;
//           inset: 0;
//           background: rgba(0, 0, 0, 0.55);
//           backdrop-filter: blur(6px);
//           display: flex;
//           align-items: center;
//           justify-content: center;
//           z-index: 9999;
//           padding: 1rem;
//           animation: gbm-fade-in 0.2s ease;
//         }

//         @keyframes gbm-fade-in {
//           from { opacity: 0; }
//           to   { opacity: 1; }
//         }

//         .gbm-card {
//           background: #fff;
//           border-radius: 24px;
//           padding: 2.5rem 2rem 2rem;
//           max-width: 400px;
//           width: 100%;
//           text-align: center;
//           box-shadow: 0 24px 60px rgba(0,0,0,0.18);
//           animation: gbm-slide-up 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
//           font-family: "Tajawal", "Cairo", sans-serif;
//         }

//         @keyframes gbm-slide-up {
//           from { opacity: 0; transform: translateY(28px) scale(0.96); }
//           to   { opacity: 1; transform: translateY(0)   scale(1); }
//         }

//         .gbm-icon {
//           font-size: 3rem;
//           margin-bottom: 1rem;
//           display: block;
//         }

//         .gbm-title {
//           font-size: 1.45rem;
//           font-weight: 800;
//           color: #1a1a2e;
//           margin: 0 0 0.75rem;
//         }

//         .gbm-body {
//           font-size: 0.975rem;
//           color: #555;
//           line-height: 1.7;
//           margin: 0 0 1.75rem;
//         }

//         .gbm-content-name {
//           display: block;
//           font-weight: 700;
//           color: #1a1a2e;
//           margin-top: 0.35rem;
//           font-size: 1rem;
//         }

//         .gbm-actions {
//           display: flex;
//           flex-direction: column;
//           gap: 0.75rem;
//         }

//         .gbm-btn {
//           width: 100%;
//           border: none;
//           border-radius: 14px;
//           padding: 0.85rem 1.25rem;
//           font-size: 1rem;
//           font-weight: 700;
//           font-family: inherit;
//           cursor: pointer;
//           display: flex;
//           align-items: center;
//           justify-content: center;
//           gap: 0.5rem;
//           transition: transform 0.15s ease, box-shadow 0.15s ease, opacity 0.15s;
//         }

//         .gbm-btn:hover  { transform: translateY(-2px); opacity: 0.93; }
//         .gbm-btn:active { transform: translateY(0);    opacity: 1; }

//         .gbm-btn-icon {
//           font-size: 1.1rem;
//         }

//         /* Primary — sign up */
//         .gbm-btn-primary {
//           background: linear-gradient(135deg, #6c63ff, #a78bfa);
//           color: #fff;
//           box-shadow: 0 6px 20px rgba(108, 99, 255, 0.35);
//         }

//         /* WhatsApp */
//         .gbm-btn-whatsapp {
//           background: linear-gradient(135deg, #25d366, #128c7e);
//           color: #fff;
//           box-shadow: 0 6px 20px rgba(37, 211, 102, 0.3);
//         }

//         /* Ghost — dismiss */
//         .gbm-btn-ghost {
//           background: transparent;
//           color: #999;
//           font-weight: 500;
//           font-size: 0.9rem;
//           padding: 0.5rem;
//         }

//         .gbm-btn-ghost:hover {
//           color: #555;
//           transform: none;
//           opacity: 1;
//         }
//       `}</style>
//     </div>
//   );
// }