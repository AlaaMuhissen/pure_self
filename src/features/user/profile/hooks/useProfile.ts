/**
 * useProfile.ts — features/user/profile/hooks
 *
 * All logic for ProfilePage:
 *  - Auth guard (redirect to /auth if not logged in)
 *  - Subscription and WhatsApp actions
 *  - Cancel popup state
 *  - Logout
 *  - Quick links list (filtered by role)
 *
 * Returns everything the component needs to render —
 * the component itself stays pure composition.
 */

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useClerk } from '@clerk/clerk-react';
import { useSession } from '../../../../hooks/useSession';

const ADMIN_WHATSAPP = import.meta.env.VITE_ADMIN_WHATSAPP_NUMBER;

/** Opens WhatsApp with a pre-filled message. */
function sendWhatsApp(msg: string) {
  window.open(`https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(msg)}`, '_blank');
}

export function useProfile() {
  const navigate  = useNavigate();
  const { signOut } = useClerk();
  const { clerkUser, refreshUser, isAdmin, isSpecialist, appUser } = useSession();

  const [showCancelPopup, setShowCancelPopup] = useState(false);

  // Auth guard — redirect unauthenticated users
  useEffect(() => {
    if (!clerkUser) navigate('/auth', { replace: true });
  }, [clerkUser, navigate]);

  const isSubscribed  = !!appUser?.subscription_active;

  // The identifier we include in WhatsApp messages so the admin knows who it is
  const userIdentifier =
    clerkUser?.fullName   ||
    clerkUser?.username   ||
    appUser?.email        ||
    'مستخدمة';

  // ── Subscription actions ────────────────────────────────────

  const handleSubscribe = (plan: 'monthly' | 'annual') => {
    const planLabel = plan === 'monthly' ? 'الشهري (49 د)' : 'السنوي (399 د)';
    sendWhatsApp(
      `مرحباً 🌸\nأريد الاشتراك في الخطة ${planLabel}.\nالاسم: ${userIdentifier}\nأرجو مساعدتي في إتمام عملية الدفع. شكراً جزيلاً!`,
    );
  };

  const handleCancelSubscription = () => {
    setShowCancelPopup(true);
    sendWhatsApp(
      `مرحباً،\nأرغب في إلغاء اشتراكي الحالي.\nالاسم: ${userIdentifier}\nأرجو المساعدة في ذلك. شكراً.`,
    );
  };

  const handleContactSupport = () => {
    setShowCancelPopup(true);
    sendWhatsApp(
      `مرحباً،\nأحتاج إلى مساعدة.\nالاسم: ${userIdentifier}\nأرجو التوضيح. شكراً.`,
    );
  };

  // ── Logout ─────────────────────────────────────────────────

  const handleLogout = async () => {
    await signOut();
    await refreshUser();
    navigate('/', { replace: true });
  };

  // ── Quick links — conditionally shown based on role ─────────

  const quickLinks = [
    { label: 'تعديل الملف الشخصي',   icon: '✏️', onClick: () => navigate('/edit-profile') },
    { label: 'تعديل الملف المهني',    icon: '🪞', condition: isSpecialist, onClick: () => navigate('/specialist/profile') },
    { label: 'تعديل الصفحة الرئيسية', icon: '🎨', condition: isAdmin,      onClick: () => navigate('/admin/landing') },
    { label: 'تواصل مع الدعم',        icon: '💬', onClick: handleContactSupport },
  ].filter(l => l.condition === undefined || l.condition);

  return {
    clerkUser, appUser,
    isAdmin, isSpecialist, isSubscribed,
    showCancelPopup, setShowCancelPopup,
    quickLinks,
    handleSubscribe, handleCancelSubscription, handleLogout,
  };
}