/**
 * useNavbar.ts — components/navbar/hooks
 *
 * All logic for the Navbar:
 *  - Scroll state (top bar shadow on scroll)
 *  - User role derivation
 *  - Nav items list (role-filtered)
 *  - Active route check
 *  - Colour token set (espresso for admin/specialist, latte for users)
 *
 * Nothing here renders anything — purely state and derived values.
 */

import { useEffect, useMemo, useState } from 'react';
import { useSession } from '../../../../hooks/useSession';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface NavItem {
  id:          string;
  label:       string;
  icon:        string;
  mobileOnly?: boolean;
}

export interface NavTokens {
  primary:           string;
  primaryFaint:      string;
  primaryHover:      string;
  primaryBorder:     string;
  bgFlat:            string;
  bgScrolled:        string;
  border:            string;
  shadowScrolled:    string;
  linkColor:         string;
  linkActive:        string;
  pipShadow:         string;
  avatarGrad:        string;
  indicatorGrad:     string;
  indicatorShadow:   string;
  tabBg:             string;
  tabBorder:         string;
  tabShadow:         string;
  tabActive:         string;
  tabLabel:          string;
  tabLabelMuted:     string;
  pillBorder:        string;
  pillBg:            string;
  pillHoverBg:       string;
  pillHoverBorder:   string;
  roleColor:         string;
  loginGrad:         string;
  loginShadow:       string;
  sepColor:          string;
  nameColor:         string;
}

// ─── Colour token sets ────────────────────────────────────────────────────────

/** Deep espresso — specialist / admin */
const ESPRESSO: NavTokens = {
  primary:           '#4f151b',
  primaryFaint:      'rgba(79, 21, 27,0.08)',
  primaryHover:      'rgba(79, 21, 27,0.11)',
  primaryBorder:     'rgba(79, 21, 27,0.22)',
  bgFlat:            'rgba(249, 239, 236,0.65)',
  bgScrolled:        'rgba(249, 239, 236,0.94)',
  border:            'rgba(79, 21, 27,0.09)',
  shadowScrolled:    'rgba(79, 21, 27,0.08)',
  linkColor:         '#752a31',
  linkActive:        '#4f151b',
  pipShadow:         'rgba(79, 21, 27,0.5)',
  avatarGrad:        'linear-gradient(135deg,#4f151b,#612c31)',
  indicatorGrad:     'linear-gradient(90deg,rgba(79, 21, 27,0.35),#4f151b,rgba(79, 21, 27,0.35))',
  indicatorShadow:   'rgba(79, 21, 27,0.45)',
  tabBg:             'rgba(249, 239, 236,0.94)',
  tabBorder:         'rgba(79, 21, 27,0.1)',
  tabShadow:         'rgba(79, 21, 27,0.07)',
  tabActive:         'rgba(79, 21, 27,0.1)',
  tabLabel:          '#4f151b',
  tabLabelMuted:     '#752a31',
  pillBorder:        'rgba(79, 21, 27,0.18)',
  pillBg:            'rgba(249, 239, 236,0.6)',
  pillHoverBg:       'rgba(79, 21, 27,0.07)',
  pillHoverBorder:   'rgba(79, 21, 27,0.32)',
  roleColor:         '#4f151b',
  loginGrad:         'linear-gradient(135deg,#4f151b,#612c31)',
  loginShadow:       'rgba(79, 21, 27,0.3)',
  sepColor:          'rgba(79, 21, 27,0.14)',
  nameColor:         '#612c31',
};

/** Warm latte — regular patients */
const LATTE: NavTokens = {
  primary:           '#711e26',
  primaryFaint:      'rgba(113, 30, 38,0.07)',
  primaryHover:      'rgba(113, 30, 38,0.11)',
  primaryBorder:     'rgba(113, 30, 38,0.22)',
  bgFlat:            'rgba(252, 242, 239,0.65)',
  bgScrolled:        'rgba(252, 242, 239,0.93)',
  border:            'rgba(113, 30, 38,0.09)',
  shadowScrolled:    'rgba(113, 30, 38,0.07)',
  linkColor:         '#945558',
  linkActive:        '#711e26',
  pipShadow:         'rgba(113, 30, 38,0.55)',
  avatarGrad:        'linear-gradient(135deg,#711e26,#52161c)',
  indicatorGrad:     'linear-gradient(90deg,rgba(113, 30, 38,0.35),#711e26,rgba(113, 30, 38,0.35))',
  indicatorShadow:   'rgba(113, 30, 38,0.45)',
  tabBg:             'rgba(252, 242, 239,0.93)',
  tabBorder:         'rgba(113, 30, 38,0.1)',
  tabShadow:         'rgba(113, 30, 38,0.07)',
  tabActive:         'rgba(113, 30, 38,0.1)',
  tabLabel:          '#711e26',
  tabLabelMuted:     '#7f333a',
  pillBorder:        'rgba(113, 30, 38,0.16)',
  pillBg:            'rgba(252, 242, 239,0.6)',
  pillHoverBg:       'rgba(113, 30, 38,0.06)',
  pillHoverBorder:   'rgba(113, 30, 38,0.3)',
  roleColor:         '#711e26',
  loginGrad:         'linear-gradient(135deg,#711e26,#52161c)',
  loginShadow:       'rgba(113, 30, 38,0.3)',
  sepColor:          'rgba(113, 30, 38,0.14)',
  nameColor:         '#612c31',
};

// ─── Nav items definition ─────────────────────────────────────────────────────
// Defined outside the hook so this array is never recreated on re-render.
// `condition` is resolved inside the hook against live role/subscription data.

type RawItem = NavItem & { condition?: (ctx: NavContext) => boolean };

interface NavContext {
  isAdmin:      boolean;
  isSpecialist: boolean;
  isLoggedIn:   boolean;
  isSubscribed: boolean;
}

const ALL_ITEMS: RawItem[] = [
  { id: 'home',                 label: 'المكتبة',        icon: '📚' },
  { id: 'community',            label: 'المجتمع',        icon: '🌸',  condition: c => !c.isAdmin },
  { id: 'my-bookings',          label: 'جلساتي',         icon: '🗓',  condition: c => c.isSubscribed && !c.isSpecialist && !c.isAdmin },
  { id: 'admin',                label: 'الإدارة',        icon: '⚙️',  condition: c => c.isAdmin },
  { id: 'admin/reviews',        label: 'التقييمات',      icon: '⭐',  condition: c => c.isAdmin },
  { id: 'admin/users',          label: 'المستخدمون',     icon: '👥',  condition: c => c.isAdmin },
  { id: 'admin/community',      label: 'المجتمع',        icon: '🌸',  condition: c => c.isAdmin },
  { id: 'specialist-dashboard', label: 'الجلسات',        icon: '🗂',  condition: c => c.isSpecialist },
  { id: 'specialist/reports',   label: 'التقارير',       icon: '📋',  condition: c => c.isSpecialist },
  { id: 'specialist/schedule',  label: 'جدول المواعيد',  icon: '📅',  condition: c => c.isSpecialist },
  { id: 'my-reports',           label: 'تقاريري',        icon: '📋',  condition: c => c.isSubscribed && !c.isSpecialist && !c.isAdmin },
  { id: 'my-journey',           label: 'رحلتي',          icon: '🌿',  condition: c => c.isSubscribed && !c.isSpecialist },
  { id: 'profile',              label: 'حسابي',          icon: '👤',  mobileOnly: true, condition: c => c.isLoggedIn },
];

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useNavbar(currentPath: string) {
  const { appUser, clerkUser } = useSession();

  const isAdmin      = appUser?.role === 'specialist' ? false : appUser?.role === 'admin';
  const isSpecialist = appUser?.role === 'specialist';
  const isLoggedIn   = !!clerkUser;
  const isSubscribed = !!appUser?.subscription_active;

  const ctx: NavContext = { isAdmin, isSpecialist, isLoggedIn, isSubscribed };

  // Colour tokens — espresso for staff, latte for patients
  const tokens: NavTokens = isAdmin || isSpecialist ? ESPRESSO : LATTE;

  // Scroll state — for top bar shadow + background opacity
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Active route — normalise leading slash before comparing
  const isActive = (id: string) => {
    const path = currentPath.startsWith('/') ? currentPath.slice(1) : currentPath;
    return path === id;
  };

  // Filtered nav items
  const desktopItems = useMemo(
    () => ALL_ITEMS.filter(i => !i.mobileOnly && (i.condition ? i.condition(ctx) : true)),
    [isAdmin, isSpecialist, isLoggedIn, isSubscribed],
  );

  const mobileItems = useMemo(
    () => ALL_ITEMS.filter(i => i.condition ? i.condition(ctx) : true),
    [isAdmin, isSpecialist, isLoggedIn, isSubscribed],
  );

  // Derived display values
  const userInitial = appUser?.name?.charAt(0) ?? '?';
  const userRole    = isSpecialist ? 'مختصة'
    : isAdmin          ? 'مديرة'
    : isSubscribed     ? 'مشتركة'
    : 'عضوة';

  return {
    tokens, scrolled, isActive, isLoggedIn,
    desktopItems, mobileItems,
    appUser, userInitial, userRole,
  };
}