import React, { useState, useEffect } from 'react';

import { motion } from 'framer-motion';
import {UI_STRINGS } from '../constants';
import { useSession } from '../hooks/useSession';


interface NavbarProps {
  navigate: (path: string) => void;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  currentPaletteId: string;
  onPaletteChange: (id: string) => void;
  currentPath: string;
}

// ── Colour tokens – coffee-dark (specialist/admin) vs coffee-warm (patients) ──
function getTokens(isTeal: boolean) {
  return isTeal ? {
    // ☕ Deep espresso — for specialist/admin
    primary:         '#4a2c1a',
    primaryFaint:    'rgba(74,44,26,0.08)',
    primaryHover:    'rgba(74,44,26,0.11)',
    primaryBorder:   'rgba(74,44,26,0.22)',
    bgFlat:          'rgba(251,246,240,0.65)',
    bgScrolled:      'rgba(251,246,240,0.94)',
    borderFlat:      'rgba(74,44,26,0.09)',
    shadowScrolled:  'rgba(74,44,26,0.08)',
    linkColor:       '#7a5540',
    linkActive:      '#4a2c1a',
    pipShadow:       'rgba(74,44,26,0.5)',
    avatarGrad:      'linear-gradient(135deg,#4a2c1a,#664f40)',
    indicatorGrad:   'linear-gradient(90deg,rgba(74,44,26,0.35),#4a2c1a,rgba(74,44,26,0.35))',
    indicatorShadow: 'rgba(74,44,26,0.45)',
    tabBg:           'rgba(251,246,240,0.94)',
    tabBorder:       'rgba(74,44,26,0.1)',
    tabShadow:       'rgba(74,44,26,0.07)',
    tabActive:       'rgba(74,44,26,0.1)',
    tabLabel:        '#4a2c1a',
    tabLabelMuted:   '#7a5540',
    pillBorder:      'rgba(74,44,26,0.18)',
    pillBg:          'rgba(251,246,240,0.6)',
    pillHoverBg:     'rgba(74,44,26,0.07)',
    pillHoverBorder: 'rgba(74,44,26,0.32)',
    roleColor:       '#4a2c1a',
    loginGrad:       'linear-gradient(135deg,#4a2c1a,#664f40)',
    loginShadow:     'rgba(74,44,26,0.3)',
    iconBg:          'rgba(251,246,240,0.75)',
    iconBorder:      'rgba(74,44,26,0.13)',
    iconHoverBg:     'rgba(74,44,26,0.09)',
    iconHoverBorder: 'rgba(74,44,26,0.28)',
    paletteLabel:    '#7a5540',
    paletteSel:      'rgba(74,44,26,0.11)',
    paletteHover:    'rgba(74,44,26,0.07)',
    paletteBg:       'rgba(251,246,240,0.97)',
    sepColor:        'rgba(74,44,26,0.14)',
    nameColor:       '#664f40',
  } : {
    // ☕ Warm latte — for regular patients
    primary:         '#7b4a2d',
    primaryFaint:    'rgba(123,74,45,0.07)',
    primaryHover:    'rgba(123,74,45,0.11)',
    primaryBorder:   'rgba(123,74,45,0.22)',
    bgFlat:          'rgba(253,249,244,0.65)',
    bgScrolled:      'rgba(253,249,244,0.93)',
    borderFlat:      'rgba(123,74,45,0.09)',
    shadowScrolled:  'rgba(123,74,45,0.07)',
    linkColor:       '#9E7660',
    linkActive:      '#7b4a2d',
    pipShadow:       'rgba(123,74,45,0.55)',
    avatarGrad:      'linear-gradient(135deg,#7b4a2d,#5a3520)',
    indicatorGrad:   'linear-gradient(90deg,rgba(123,74,45,0.35),#7b4a2d,rgba(123,74,45,0.35))',
    indicatorShadow: 'rgba(123,74,45,0.45)',
    tabBg:           'rgba(253,249,244,0.93)',
    tabBorder:       'rgba(123,74,45,0.1)',
    tabShadow:       'rgba(123,74,45,0.07)',
    tabActive:       'rgba(123,74,45,0.1)',
    tabLabel:        '#7b4a2d',
    tabLabelMuted:   '#9E7660',
    pillBorder:      'rgba(123,74,45,0.16)',
    pillBg:          'rgba(253,249,244,0.6)',
    pillHoverBg:     'rgba(123,74,45,0.06)',
    pillHoverBorder: 'rgba(123,74,45,0.3)',
    roleColor:       '#7b4a2d',
    loginGrad:       'linear-gradient(135deg,#7b4a2d,#5a3520)',
    loginShadow:     'rgba(123,74,45,0.3)',
    iconBg:          'rgba(253,249,244,0.7)',
    iconBorder:      'rgba(123,74,45,0.12)',
    iconHoverBg:     'rgba(123,74,45,0.09)',
    iconHoverBorder: 'rgba(123,74,45,0.26)',
    paletteLabel:    '#9E7660',
    paletteSel:      'rgba(123,74,45,0.11)',
    paletteHover:    'rgba(123,74,45,0.07)',
    paletteBg:       'rgba(253,249,244,0.97)',
    sepColor:        'rgba(123,74,45,0.14)',
    nameColor:       '#664f40',
  };
}

const Navbar: React.FC<NavbarProps> = ({
  navigate, isDarkMode,
  //  toggleDarkMode,
  // currentPaletteId, 
  // onPaletteChange, 
  currentPath,
}) => {
  // const [showPaletteMenu, setShowPaletteMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  // const paletteRef = useRef<HTMLDivElement>(null);
  const { appUser, clerkUser } = useSession();
  const isSpecialist = appUser?.role === 'specialist';
  const isAdmin      = appUser?.role === 'admin';
  const isLoggedIn   = !!clerkUser;
  const isTeal       = isSpecialist || isAdmin;           // ← key switch
  const C            = getTokens(isTeal);

  const isActive = (path: string) => {
    const normalized = currentPath.startsWith('/') ? currentPath.slice(1) : currentPath;
    return normalized === path;
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems = [
    { id: 'home',                 label: 'المكتبة',       icon: '📚' },
    { id: 'my-bookings',          label: 'جلساتي',        icon: '🗓', condition: !!appUser?.subscription_active && !isSpecialist && !isAdmin },
    { id: 'admin',                label: 'الإدارة',       icon: '⚙️',  condition: isAdmin },
    { id: 'admin/reviews',       label: "التقييمات", icon: '⭐', condition: isAdmin },
    { id: 'specialist-dashboard', label: 'الجلسات',       icon: '🗂',  condition: isSpecialist },
    { id: 'specialist/reports',   label: 'التقارير',      icon: '📋',  condition: isSpecialist },
    { id: 'specialist/schedule',  label: 'جدول المواعيد', icon: '📅',  condition: isSpecialist },
    { id: 'my-reports',           label: 'تقاريري',       icon: '📋',  condition: !!appUser?.subscription_active && !isSpecialist && !isAdmin },
    { id: 'my-journey',           label: 'رحلتي',         icon: '🌿',  condition: !!appUser?.subscription_active && !isSpecialist },
    {id: 'admin/users',            label: 'المستخدمون',    icon: '👥',  condition: isAdmin },
    { id: 'profile',              label: 'حسابي',         icon: '👤',  mobileOnly: true  , condition: isLoggedIn },
  ];

  const visibleDesktop = navItems.filter(i => i.condition !== false && !i.mobileOnly);
  const visibleMobile  = navItems.filter(i => i.condition !== false);
  const userInitial    = appUser?.name?.charAt(0) ?? '?';
  const userRole       = isSpecialist ? 'مختصة' : isAdmin ? 'مديرة' : appUser?.subscription_active ? 'مشتركة' : 'عضوة';

  // shared hover handler factories
  const hoverIn  = (el: HTMLElement, bg: string, border?: string) => { el.style.background = bg; if (border) el.style.borderColor = border; el.style.transform = 'translateY(-1px)'; };
  const hoverOut = (el: HTMLElement, bg: string, border?: string) => { el.style.background = bg; if (border) el.style.borderColor = border; el.style.transform = 'none'; };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap');

        .nbx { direction: rtl; font-family: 'Noto Naskh Arabic', serif; }

        .nbx-top {
            position: fixed;
            top: 16px;
            left: 50%;
            right: auto;
            transform: translateX(-50%);
            z-index: 50;
            direction: rtl;

            width: min(94%, 1080px);
            height: 58px;
            padding: 0 18px;

            display: none;
            align-items: center;
            justify-content: space-between;

            border-radius: 999px;
            backdrop-filter: blur(24px) saturate(1.5);
            transition: background 0.35s ease, box-shadow 0.35s ease, border-color 0.35s ease;
          }

        .nbx-logo {
            font-family: 'Amiri', serif;
            font-size: 1.55rem;
            font-weight: 700;
            line-height: 1;
            cursor: pointer;
            user-select: none;
            flex-shrink: 0;
            letter-spacing: 0.02em;
            transition: opacity 0.2s, transform 0.2s;
          }
        .nbx-logo:hover  { opacity: 0.72; }
        .nbx-logo:active { transform: scale(0.95); }

        .nbx-links { display: none; }
        @media (min-width: 768px) {
          .nbx-links { display: flex; align-items: center; gap: 4px; margin-right: 28px; }
        }

        .nbx-link {
          position: relative; padding: 8px 16px; border-radius: 100px;
          font-size: 0.9rem; font-family: 'Noto Naskh Arabic', serif;
          border: none; cursor: pointer; white-space: nowrap;
          transition: color 0.2s, background 0.2s;
          font-weight: 700;
        }

        .nbx-pip {
          position: absolute; bottom: 4px; left: 50%; transform: translateX(-50%);
          width: 4px; height: 4px; border-radius: 50%;
        }

        .nbx-right { display: flex; align-items: center; gap: 8px; }

        .nbx-icon-btn {
          width: 38px; height: 38px; border-radius: 14px;
          display: flex; align-items: center; justify-content: center;
          font-size: 1rem; cursor: pointer; flex-shrink: 0;
          transition: all 0.2s ease;
        }
        .nbx-icon-btn:active { transform: scale(0.93) !important; }

        .nbx-sep { width: 1px; height: 24px; margin: 0 4px; flex-shrink: 0; display: none; }
        @media (min-width: 768px) { .nbx-sep { display: block; } }

        /* palette panel */
        .nbx-palette-panel {
          position: absolute; top: calc(100% + 10px); left: 0;
          width: 220px; border-radius: 20px; padding: 14px 10px;
          z-index: 60; backdrop-filter: blur(24px); direction: rtl;
          box-shadow: 0 16px 48px rgba(0,0,0,0.1), 0 4px 16px rgba(0,0,0,0.06);
        }
        .nbx-palette-label {
          font-size: 9px; font-weight: 700; letter-spacing: 0.22em;
          text-transform: uppercase; padding: 0 8px 8px; display: block;
        }
        .nbx-palette-item {
          display: flex; align-items: center; justify-content: space-between;
          width: 100%; padding: 9px 10px; border-radius: 12px;
          border: none; background: none; cursor: pointer;
          font-family: 'Noto Naskh Arabic', serif; direction: rtl;
          transition: background 0.15s;
        }
        .nbx-palette-item-name { font-size: 0.8rem; font-weight: 600; }
        .nbx-palette-dots { display: flex; gap: 4px; }
        .nbx-palette-dot {
          width: 14px; height: 14px; border-radius: 50%;
          border: 1.5px solid rgba(255,255,255,0.8);
          box-shadow: 0 1px 4px rgba(0,0,0,0.15);
        }

        /* profile pill */
        .nbx-profile-pill { display: none; }
        @media (min-width: 768px) {
          .nbx-profile-pill {
            display: flex; align-items: center; gap: 10px;
            padding: 5px 5px 5px 14px; border-radius: 100px;
            cursor: pointer; transition: all 0.25s ease; margin-right: 4px;
          }
          .nbx-profile-pill:active { transform: scale(0.97) !important; }
        }
        .nbx-profile-name {
          font-size: 0.8rem; font-weight: 700; line-height: 1.2; white-space: nowrap;
        }
        .nbx-profile-role {
          font-size: 9px; font-weight: 700; text-transform: uppercase;
          letter-spacing: 0.1em; line-height: 1; margin-top: 1px;
        }
        .nbx-avatar {
          width: 32px; height: 32px; border-radius: 10px; overflow: hidden;
          display: flex; align-items: center; justify-content: center;
          font-size: 0.9rem; font-weight: 800; font-family: 'Amiri', serif;
          color: white; flex-shrink: 0;
        }

        .nbx-login-btn { display: none; }
        @media (min-width: 768px) {
          .nbx-login-btn {
            display: block; padding: 9px 20px; color: white; border: none;
            border-radius: 100px; font-size: 0.85rem;
            font-family: 'Noto Naskh Arabic', serif; font-weight: 700;
            cursor: pointer; transition: all 0.2s ease;
          }
          .nbx-login-btn:active { transform: scale(0.97) !important; }
        }
      

        @media (min-width: 768px) {
          .nbx-top {
            display: flex;
          }
        }
        /* ══════════ MOBILE BOTTOM TAB ══════════ */
        .nbx-bottom {
          display: flex; position: fixed; bottom: 0; left: 0; right: 0; z-index: 50;
          direction: rtl; backdrop-filter: blur(28px) saturate(1.8);
          // padding-bottom: env(safe-area-inset-bottom);
          padding-bottom: max(8px, env(safe-area-inset-bottom));
          transition: background 0.35s ease;
        }
        @media (min-width: 768px) { .nbx-bottom { display: none; } }

        .nbx-tab-row { display: flex; align-items: stretch; width: 100%; height: 62px; }

        .nbx-tab {
          flex: 1; display: flex; flex-direction: column; align-items: center;
          justify-content: center; gap: 3px; border: none; background: none;
          cursor: pointer; padding: 0 4px; position: relative;
          -webkit-tap-highlight-color: transparent;
          transition: transform 0.15s ease;
        }
        .nbx-tab:active { transform: scale(0.88); }

        .nbx-tab-icon-wrap {
          position: relative; width: 40px; height: 32px;
          display: flex; align-items: center; justify-content: center;
          border-radius: 12px; font-size: 1.2rem;
          transition: background 0.2s ease, transform 0.2s ease, filter 0.2s ease;
        }
        .nbx-tab.active .nbx-tab-icon-wrap {
          transform: translateY(-4px) scale(1.12);
        }
        .nbx-tab.active .nbx-tab-icon-wrap > span {
          filter: drop-shadow(0 3px 7px rgba(0,0,0,0.18));
        }
        .nbx-tab:not(.active) .nbx-tab-icon-wrap {
          filter: grayscale(0.55);
          opacity: 0.42;
        }

        .nbx-tab-label {
          font-size: 9.5px; font-weight: 700; font-family: 'Noto Naskh Arabic', serif;
          line-height: 1; white-space: nowrap; transition: color 0.2s, opacity 0.2s, font-weight 0.15s, font-size 0.15s;
        }
        .nbx-tab.active .nbx-tab-label {
          font-size: 10px; font-weight: 800; letter-spacing: -0.01em;
        }
        .nbx-tab:not(.active) .nbx-tab-label { opacity: 0.6; }

        .nbx-tab-indicator {
          position: absolute; top: -1px; left: 50%; transform: translateX(-50%);
          width: 36px; height: 3.5px; border-radius: 0 0 5px 5px;
        }

        .nbx-tab-avatar {
          width: 26px; height: 26px; border-radius: 8px; overflow: hidden;
          display: flex; align-items: center; justify-content: center;
          font-size: 0.7rem; font-weight: 800; color: white;
          transition: border 0.2s;
        }

        .nbx-login-tab-icon {   
          font-size: 1.2rem;
          opacity: 1;
          filter: none; }
      `}</style>

      <div className="nbx">

        {/* ══════════════════════ TOP BAR ══ */}
        <nav
          aria-label="القائمة العلوية"
          className="nbx-top"
          style={{
              background: scrolled
                ? "rgba(253,248,245,0.92)"
                : "rgba(253,248,245,0.62)",
              boxShadow: scrolled
                ? "0 10px 35px rgba(123,74,45,0.12)"
                : "0 6px 24px rgba(123,74,45,0.06)",
              border: "1px solid rgba(201,107,82,0.12)",
            }}
        >
          <div style={{ display: 'flex', alignItems: 'center' }}>
            <span
              className="nbx-logo"
              style={{ color: C.primary }}
              onClick={() => navigate('landing')}
              role="button"
              tabIndex={0}
              onKeyDown={e => e.key === 'Enter' && navigate('landing')}
              aria-label="الذهاب للرئيسية"
            >
              {UI_STRINGS.appName}
            </span>

            <div className="nbx-links" role="menubar">
              {visibleDesktop.map(item => {
                const active = isActive(item.id);
                return (
                  <button
                    key={item.id}
                    role="menuitem"
                    aria-current={active ? 'page' : undefined}
                    className="nbx-link"
                    style={{ color: active ? C.linkActive : C.linkColor, background: active ? C.primaryHover : 'none', fontWeight: active ? 800 : 500, fontSize: active ? '0.9rem' : '0.875rem', border: active ? `1.5px solid ${C.primaryBorder}` : '1.5px solid transparent', boxShadow: active ? `0 2px 10px ${C.primaryFaint}, inset 0 1px 0 rgba(255,255,255,0.45)` : 'none', letterSpacing: active ? '-0.01em' : 'normal' }}
                    onClick={() => navigate(item.id)}
                    onMouseEnter={e => { if (!active) { const el = e.currentTarget; el.style.background = C.primaryFaint; el.style.color = C.linkActive; } }}
                    onMouseLeave={e => { if (!active) { const el = e.currentTarget; el.style.background = 'none'; el.style.color = C.linkColor; } }}
                  >
                    {item.label}
                    {active && (
                      <motion.span
                        layoutId="nbx-underline"
                        className="nbx-pip"
                        style={{ background: C.primary, boxShadow: `0 0 6px ${C.pipShadow}` }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="nbx-right">

            {/* Palette */}
            {/* <div style={{ position: 'relative' }} ref={paletteRef}>
              <button
                className="nbx-icon-btn"
                style={{ background: C.iconBg, border: `1px solid ${C.iconBorder}` }}
                aria-expanded={showPaletteMenu}
                aria-haspopup="true"
                onClick={() => setShowPaletteMenu(v => !v)}
                title="تغيير مظهر الألوان"
                onMouseEnter={e => hoverIn(e.currentTarget as HTMLElement, C.iconHoverBg, C.iconHoverBorder)}
                onMouseLeave={e => hoverOut(e.currentTarget as HTMLElement, C.iconBg, C.iconBorder)}
              >
                🎨
              </button> */}

              {/* <AnimatePresence> */}
                {/* {showPaletteMenu && (
                  <>
                    <div style={{ position: 'fixed', inset: 0, zIndex: 55 }} onClick={() => setShowPaletteMenu(false)} />
                    <motion.div
                      className="nbx-palette-panel"
                      style={{ background: C.paletteBg, border: `1px solid ${C.iconBorder}`, zIndex: 60 }}
                      initial={{ opacity: 0, y: 8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.96 }}
                      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                      role="menu"
                    >
                      <span className="nbx-palette-label" style={{ color: C.paletteLabel }}>اختري طابعكِ</span>
                      {PALETTES.map(p => (
                        <button
                          key={p.id}
                          role="menuitem"
                          className="nbx-palette-item"
                          style={{ background: currentPaletteId === p.id ? C.paletteSel : 'none' }}
                          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = C.paletteHover; }}
                          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = currentPaletteId === p.id ? C.paletteSel : 'none'; }}
                          onClick={() => { onPaletteChange(p.id); setShowPaletteMenu(false); }}
                        >
                          <span className="nbx-palette-item-name" style={{ color: C.nameColor }}>{p.name}</span>
                          <div className="nbx-palette-dots">
                            <div className="nbx-palette-dot" style={{ backgroundColor: p.primary }} />
                            <div className="nbx-palette-dot" style={{ backgroundColor: p.accent }} />
                          </div>
                        </button>
                      ))}
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div> */}

            {/* Theme toggle */}
            {/* <button
              className="nbx-icon-btn"
              style={{ background: C.iconBg, border: `1px solid ${C.iconBorder}` }}
              onClick={toggleDarkMode}
              aria-label={isDarkMode ? 'التحويل للوضع النهاري' : 'التحويل للوضع الليلي'}
              onMouseEnter={e => hoverIn(e.currentTarget as HTMLElement, C.iconHoverBg)}
              onMouseLeave={e => hoverOut(e.currentTarget as HTMLElement, C.iconBg)}
            >
              <motion.span
                key={isDarkMode ? 'sun' : 'moon'}
                initial={{ rotate: -30, opacity: 0, scale: 0.7 }}
                animate={{ rotate: 0, opacity: 1, scale: 1 }}
                transition={{ duration: 0.25 }}
              >
                {isDarkMode ? '☀️' : '🌙'}
              </motion.span>
            </button> */}

            <div className="nbx-sep" style={{ background: C.sepColor }} />

            {clerkUser ? (
              <button
                className="nbx-profile-pill"
                style={{ border: `1px solid ${C.pillBorder}`, background: C.pillBg }}
                onClick={() => navigate('profile')}
                aria-label="الملف الشخصي"
                onMouseEnter={e => hoverIn(e.currentTarget as HTMLElement, C.pillHoverBg, C.pillHoverBorder)}
                onMouseLeave={e => hoverOut(e.currentTarget as HTMLElement, C.pillBg, C.pillBorder)}
              >
                <div style={{ textAlign: 'right' }}>
                  <div className="nbx-profile-name" style={{ color: isDarkMode ? '#f0e8e4' : C.nameColor }}>{appUser?.name}</div>
                  <div className="nbx-profile-role" style={{ color: C.roleColor }}>{userRole}</div>
                </div>
                <div className="nbx-avatar" style={{ background: C.avatarGrad }}>
                  {appUser?.profile_image
                    ? <img src={appUser.profile_image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : userInitial}
                </div>
              </button>
            ) : (
              <button
                className="nbx-login-btn"
                style={{ background: C.loginGrad, boxShadow: `0 4px 16px ${C.loginShadow}` }}
                onClick={() => navigate('auth')}
                onMouseEnter={e => { hoverIn(e.currentTarget as HTMLElement, C.loginGrad); (e.currentTarget as HTMLElement).style.boxShadow = `0 6px 22px ${C.loginShadow}`; }}
                onMouseLeave={e => { hoverOut(e.currentTarget as HTMLElement, C.loginGrad); (e.currentTarget as HTMLElement).style.boxShadow = `0 4px 16px ${C.loginShadow}`; }}
              >
                {UI_STRINGS.login}
              </button>
            )}
          </div>
        </nav>

        {/* ══════════════════════ MOBILE BOTTOM TAB ══ */}
        <nav
          aria-label="قائمة التنقل السفلية"
          className="nbx-bottom"
          style={{
            background:  isDarkMode ? (isTeal ? 'rgba(10,30,28,0.93)' : 'rgba(20,11,8,0.93)') : C.tabBg,
            borderTop:   `1px solid ${C.tabBorder}`,
            boxShadow:   `0 -8px 32px ${C.tabShadow}`,
          }}
        >
          <div className="nbx-tab-row" role="tablist">
            {visibleMobile.map(item => {
              const active       = isActive(item.id);
              const isProfileTab = item.id === 'profile';
              return (
                <button
                  key={item.id}
                  role="tab"
                  aria-selected={active}
                  aria-label={item.label}
                  className={`nbx-tab${active ? ' active' : ''}`}
                  onClick={() => navigate(item.id)}
                >
                  {active && (
                    <motion.div
                      layoutId="nbx-tab-indicator"
                      className="nbx-tab-indicator"
                      style={{ background: C.indicatorGrad, boxShadow: `0 0 8px ${C.indicatorShadow}` }}
                    />
                  )}

                  <div
                    className="nbx-tab-icon-wrap"
                    style={{ background: active ? C.tabActive : 'transparent' }}
                  >
                    {isProfileTab && appUser ? (
                      <div
                        className="nbx-tab-avatar"
                        style={{
                          background: C.avatarGrad,
                          ...(active ? { border: `1.5px solid ${C.primary}`, boxShadow: `0 0 6px ${C.primaryBorder}` } : {}),
                        }}
                      >
                        {appUser.profile_image
                          ? <img src={appUser.profile_image} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" />
                          : userInitial}
                      </div>
                    ) : (
                      <span>{item.icon}</span>
                    )}
                  </div>

                  <span className="nbx-tab-label" style={{ color: active ? C.tabLabel : C.tabLabelMuted }}>
                    {item.label}
                  </span>
                </button>
              );
            })}

            {!clerkUser && (
              <button
                  className={`nbx-tab${isActive('auth') ? ' active' : ''}`}
                  onClick={() => navigate('auth')}
                  aria-label="دخول"
                >
                <div className="nbx-tab-icon-wrap">
                  <span className="nbx-login-tab-icon">🔐</span>
                </div>
                <span className="nbx-tab-label" style={{ color: isActive('auth') ? C.tabLabel : C.tabLabelMuted }}>دخول</span>
              </button>
            )}
          </div>
        </nav>

      </div>
    </>
  );
};

export default Navbar;