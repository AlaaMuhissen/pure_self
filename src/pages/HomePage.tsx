import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useSession } from "../hooks/useSession";
import type { ContentType } from "../types";
import { UI_STRINGS } from "../constants";
import { useAuth } from "@clerk/clerk-react";
import { apiFetch } from "../lib/api";


const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { contentLibrary: library, appUser } = useSession();

  const [activeFilter, setActiveFilter] = useState<ContentType | "ALL">("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const filters: { label: string; value: ContentType | "ALL"; icon: string }[] = [
    { label: "الكل",              value: "ALL",     icon: "✦"  },
    { label: UI_STRINGS.sessions, value: "session", icon: "🧘‍♀️" },
    { label: UI_STRINGS.videos,   value: "video",   icon: "🎬" },
    { label: UI_STRINGS.books,    value: "book",    icon: "📖" },
    { label: UI_STRINGS.articles, value: "article", icon: "📝" },
  ];

  const filteredLibrary = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return library.filter((item) => {
      const matchesFilter = activeFilter === "ALL" || item.type === activeFilter;
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        (item.description ?? "").toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [library, activeFilter, searchQuery]);

  const iconPath    = "M48 48L0 48L48 0L48 48Z";
  const safePath    = iconPath ?? "M0 0";
//   const isSubscribed = !!appUser && (appUser.subscription_active || appUser.role === "admin");
//   const isAdmin      = appUser?.role === "admin";
//   const isSpecialist = appUser?.role === "specialist";
  const hasGlobalAccess =
  !!appUser && (appUser.subscription_active || appUser.role === "admin" || appUser.role === "specialist");
  const isSessionFilter = activeFilter === "session";
  const [contentAccess, setContentAccess] = useState<Record<string, boolean>>({});

  const typeLabel = (type: ContentType) =>
    filters.find((f) => f.value === type)?.label ?? type;
  const { getToken } = useAuth();


      useEffect(() => {
      let cancelled = false;

      async function loadAccess() {
        if (!appUser || library.length === 0) return;

        const token = await getToken().catch(() => null);
        if (!token) return;

        const entries = await Promise.all(
          library.map(async (item) => {
            try {
              const res = await apiFetch<{ access?: boolean }>(`/content/${item.id}`, {
                headers: {
                  Authorization: `Bearer ${token}`,
                },
              });

              return [item.id, res.access === true] as const;
            } catch {
              return [item.id, false] as const;
            }
          })
        );

        if (!cancelled) {
          setContentAccess(Object.fromEntries(entries));
        }
      }

      loadAccess();

      return () => {
        cancelled = true;
      };
    }, [appUser, library, getToken]);
  const renderTypeEffect = (type: ContentType) => {
    switch (type) {
      case "video":
        return (
          <>
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: "100%" }}
              transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
              className="absolute inset-y-0 w-20 bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12 pointer-events-none"
            />
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <motion.div
                animate={{ scale: [1, 1.1, 1], opacity: [0.5, 0.8, 0.5] }}
                transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                className="w-14 h-14 bg-black/30 backdrop-blur-sm rounded-full flex items-center justify-center border border-white/30"
              >
                <div className="w-0 h-0 border-t-[8px] border-t-transparent border-r-[14px] border-r-white border-b-[8px] border-b-transparent translate-x-1 rotate-180" />
              </motion.div>
            </div>
            <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
              <motion.div
                initial={{ width: "0%" }}
                animate={{ width: "35%" }}
                className="h-full bg-brand-primary shadow-[0_0_8px_var(--color-primary)]"
              />
            </div>
          </>
        );
      case "book":
        return (
          <>
            <motion.div
              className="absolute bottom-0 right-0 w-12 h-12 pointer-events-none"
              initial={{ opacity: 0.5 }}
              whileHover={{ opacity: 1 }}
            >
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none" className="drop-shadow-lg">
                <path d={safePath} fill="white" fillOpacity="0.1" />
                <motion.path
                  d={safePath}
                  stroke="white"
                  strokeOpacity="0.3"
                  animate={{ d: ["M48 0L24 24L48 48","M48 0L30 30L48 48","M48 0L24 24L48 48"] }}
                  transition={{ repeat: Infinity, duration: 4 }}
                />
              </svg>
            </motion.div>
            <div className="absolute inset-y-0 right-0 w-4 bg-gradient-to-l from-black/20 to-transparent" />
          </>
        );
      case "article":
        return (
          <div className="absolute top-4 left-4 pointer-events-none">
            <motion.div
              animate={{ y: [0, -3, 0] }}
              transition={{ repeat: Infinity, duration: 3 }}
              className="bg-brand-secondary/90 dark:bg-brand-primary/20 backdrop-blur-md px-2 py-1 rounded-lg border border-brand-primary/20 flex items-center gap-1.5"
            >
              <span className="w-1.5 h-1.5 bg-brand-primary rounded-full animate-pulse" />
              <span className="text-[9px] font-black text-brand-primary uppercase tracking-tighter">Read Mode</span>
            </motion.div>
          </div>
        );
      case "session":
        return (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <motion.div
              animate={{ scale: [1, 1.4], opacity: [0.3, 0] }}
              transition={{ repeat: Infinity, duration: 2, ease: "easeOut" }}
              className="w-20 h-20 bg-green-400/30 rounded-full"
            />
            <div className="absolute top-4 left-4 flex items-center gap-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500" />
              </span>
              <span className="text-[10px] font-black text-white bg-green-500/90 backdrop-blur-sm px-2 py-0.5 rounded-lg tracking-widest uppercase shadow-sm">
                Live
              </span>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap');
        :root {
          --rose:       #8A6049;
          --rose-light: #D7B8A3;
          --rose-pale:  #FAF4EE;
          --rose-mid:   #EDD8D0;
          --cream:       #FFF7F2; /* #FFF7F2 */
          --sand: #FAF4EE;
          --text-dark:  #664f40;
          --text-mid:   #7e5646;
          --text-soft:  #B89088;
        }
        .hp-root {
          direction: rtl;
          font-family: 'Noto Naskh Arabic', serif;
          min-height: 100dvh;
          overflow-x: hidden;
          background : var(--cream);
          
        }

        /* ── Page wrapper ── */
        .hp-page {
          max-width: 1280px;
          background : var(--cream);
          margin: 0 auto;
          padding: clamp(24px, 5vw, 48px) clamp(16px, 4vw, 32px);
          padding-bottom: calc(120px + env(safe-area-inset-bottom, 0px)); /* space for mobile tab bar */
          padding-top: 64px; /* space for navbar */
        }

        /* ── Hero header ── */
        .hp-hero {
          display: flex;
          flex-direction: column;
          // gap: 6px;
          margin-bottom: 28px;
        }

        .hp-hero-eyebrow {
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.15em;
          text-transform: uppercase;
          color: var (--text-soft);
          opacity: 0.7;
        }

        .hp-hero-title {
          font-family: 'Amiri', serif;
          font-size: clamp(2.2rem, 8vw, 4rem);
          font-weight: 700;
          color: var(--text-dark);
          line-height: 0.5;
          letter-spacing: 0.01em;
        }

        .dark .hp-hero-title { color: #FFF7F2; }

        .hp-hero-sub {
          font-size: clamp(0.9rem, 3vw, 1.05rem);
          color: #B89088;
          line-height: 0.7;
          // margin-top: 4px;
        }

        /* ── Search bar ── */
        .hp-search-wrap {
          position: relative;
          margin-bottom: 24px;
        }

        .hp-search {
          width: 90%;
          padding: 16px 52px 16px 22px;
          font-size: 1rem;
          // min-height: 52px;
          border-radius: 20px;
          border: 1.5px solid rgba(138,96,73,0.15);
          background: rgba(255,255,255,0.85);
          backdrop-filter: blur(12px);
          font-family: 'Noto Naskh Arabic', serif;
          color: #3D2218;
          outline: none;
          box-shadow: 0 2px 16px rgba(138,96,73,0.06);
          transition: border-color 0.25s ease, box-shadow 0.25s ease;
          direction: rtl;
        }

        .dark .hp-search {
          background: rgba(30,18,14,0.7);
          color: #FFF7F2;
          border-color: rgba(255,255,255,0.07);
        }

        .hp-search:focus {
          border-color: rgba(140,106,93,0.45);
          box-shadow: 0 0 0 4px rgba(138,96,73,0.08), 0 2px 16px rgba(138,96,73,0.08);
        }

        .hp-search::placeholder { color: #B89088; }

        .hp-search-icon {
          position: absolute;
          right: 18px;
          top: 50%;
          transform: translateY(-50%);
          color: var (--text-soft);
          opacity: 0.45;
          pointer-events: none;
          transition: opacity 0.2s ease;
        }

        .hp-search-wrap:focus-within .hp-search-icon { opacity: 0.9; }

        /* ── Filter chips ── */
        .hp-filters-scroll {
          display: flex;
          gap: 12px;
          padding-inline: 4px; /* space from edges */
          overflow-x: auto;
          padding-bottom: 4px;
          margin-bottom: 32px;
          scrollbar-width: none;
          -ms-overflow-style: none;
          scroll-snap-type: x mandatory;
        }

        .hp-filters-scroll::-webkit-scrollbar { display: none; }

        .hp-chip {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 12px 18px;              /* taller */
          font-size: 0.9rem;               /* slightly bigger */
          min-height: 44px;                /* 👈 mobile touch target */
          border-radius: 999px;
          font-size: 0.82rem;
          font-weight: 700;
          font-family: 'Noto Naskh Arabic', serif;
          white-space: nowrap;
          border: 1.5px solid transparent;
          cursor: pointer;
          transition: all 0.22s ease;
          flex-shrink: 0;
          scroll-snap-align: start;
        }

        .hp-chip.inactive {
          background: rgba(255,255,255,0.7);
          border-color: rgba(138,96,73,0.12);
          color: #B89088;
        }

        .dark .hp-chip.inactive {
          background: rgba(255,255,255,0.05);
          border-color: rgba(255,255,255,0.07);
          color: #B89088;
        }

        .hp-chip.inactive:hover {
          background: rgba(138,96,73,0.07);
          border-color: rgba(138,96,73,0.25);
          color: var (--text-soft);
        }

        .hp-chip.active {
          background: linear-gradient(135deg, #7e5646 0%, #B89088 100%);
          border-color: transparent;
          color: white;
          box-shadow: 0 4px 16px rgba(138,96,73,0.3);
        }

        .hp-chip-icon { font-size: 0.9rem; line-height: 1; }

        /* ── Results count bar ── */
        .hp-results-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 20px;
          padding: 0 2px;
        }

        .hp-results-count {
          font-size: 0.8rem;
          font-weight: 600;
          color: #B89088;
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .hp-results-count strong {
          font-size: 1.05rem;
          font-weight: 800;
          color: var (--text-soft);
          font-family: 'Amiri', serif;
        }

        /* ── Grid ── */
        .hp-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 18px;
        }

        @media (min-width: 520px) {
          .hp-grid { grid-template-columns: repeat(2, 1fr); gap: 20px; }
        }

        @media (min-width: 900px) {
          .hp-grid { grid-template-columns: repeat(3, 1fr); gap: 24px; }
        }

        @media (min-width: 1200px) {
          .hp-grid { grid-template-columns: repeat(4, 1fr); }
        }
        @media (max-width: 600px) {
          .hp-chip {
             padding: 9px 13px;
             font-size: 0.7rem;
  
          }
          .hp-filters-scroll{
             margin-bottom: 18px;
          }

          .hp-results-count{
            font-size: 0.7rem;
          }
          .hp-results-count strong{
            font-size: 0.85rem;
          }
          .hp-search-wrap{
            width: 85%;
          }
        }
        @media (max-width: 600px) {
          .hp-page {
            padding: 30px 14px 120px;
          }

          .hp-hero-title {
            font-size: 2.4rem;
          }

          .hp-hero-sub {
            font-size: 0.95rem;
          }
        }

        /* ── Card ── */
        .hp-card {
          background: rgba(255,255,255,0.92);
          border: 1px solid rgba(138,96,73,0.08);
          border-radius: 24px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          cursor: pointer;
          box-shadow: 0 2px 12px rgba(138,96,73,0.05);
          transition: box-shadow 0.35s ease, transform 0.25s ease, border-color 0.25s ease;
          backdrop-filter: blur(8px);
          position: relative;
        }

        .dark .hp-card {
          background: rgba(35,20,15,0.85);
          border-color: rgba(255,255,255,0.05);
        }

        .hp-card:hover {
          box-shadow: 0 16px 48px rgba(140,106,93,0.13), 0 4px 16px rgba(0,0,0,0.07);
          border-color: rgba(138,96,73,0.2);
        }

        /* ── Card image ── */
        .hp-card-img-wrap {
          position: relative;
          aspect-ratio: 16 / 8;
          overflow: hidden;
          background: rgba(138,96,73,0.08);
        }

        .hp-card-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.9s ease;
        }

        .hp-card:hover .hp-card-img { transform: scale(1.07); }

        /* ── Type badge ── */
        .hp-type-badge {
          position: absolute;
          top: 12px;
          right: 12px;
          z-index: 10;
          padding: 5px 12px;
          border-radius: 100px;
          font-size: 9px;
          font-weight: 700;
          font-family: 'Noto Naskh Arabic', serif;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          background: rgba(255,247,242,0.92);
          color: var (--text-soft);
          border: 1px solid rgba(138,96,73,0.2);
          backdrop-filter: blur(12px);
          box-shadow: 0 2px 8px rgba(0,0,0,0.08);
        }

        .dark .hp-type-badge {
          background: rgba(20,10,6,0.85);
          border-color: rgba(255,255,255,0.1);
        }

        /* ── Card body ── */
        .hp-card-body {
          padding: 18px 18px 16px;
          display: flex;
          flex-direction: column;
          // gap: 8px;
          flex: 1;
        }

        .hp-card-title {
          font-family: 'Amiri', serif;
          font-size: 1.1rem;
          font-weight: 700;
          color: #3D2218;
          line-height: 1;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
          transition: color 0.2s ease;
        }

        .dark .hp-card-title { color: #FFF7F2; }
        .hp-card:hover .hp-card-title { color: var (--text-soft); }

        .hp-card-desc {
          font-size: 0.82rem;
          color: #B89088;
          line-height: 1.65;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
          flex: 1;
        }

        .dark .hp-card-desc { color: var (--text-soft); }

        /* ── Card footer ── */
        .hp-card-footer {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          padding: 12px 18px 16px;
          border-top: 1px solid rgba(138,96,73,0.07);
          margin-top: auto;
        }

        .dark .hp-card-footer { border-color: rgba(255,255,255,0.05); }

        .hp-price-label {
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.15em;
          text-transform: uppercase;
          color: #B89088;
          margin-bottom: 3px;
        }

        .hp-price-value {
          font-size: 0.9rem;
          font-weight: 800;
          color: var (--text-soft);
          font-family: 'Amiri', serif;
          display: flex;
          align-items: center;
          gap: 5px;
        }

        .hp-price-free {
          color: #16a34a;
        }

        .hp-price-session {
          color: var (--text-soft);
        }

        /* ── Arrow CTA ── */
        .hp-card-arrow {
          width: 40px;
          height: 40px;
          border-radius: 12px;
          background: rgba(138,96,73,0.08);
          border: 1px solid rgba(138,96,73,0.15);
          display: flex;
          align-items: center;
          justify-content: center;
          color: #7e5646;
          font-size: 1rem;
          transition: background 0.2s ease, transform 0.2s ease;
          flex-shrink: 0;
        }

        .hp-card:hover .hp-card-arrow {
          background: rgba(138,96,73,0.14);
          transform: translateX(-3px);
        }

        /* ── Empty state ── */
        .hp-empty {
          grid-column: 1 / -1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 16px;
          padding: 80px 24px;
          text-align: center;
        }

        .hp-empty-icon {
          font-size: 3.5rem;
          opacity: 0.35;
        }

        .hp-empty-title {
          font-family: 'Amiri', serif;
          font-size: 1.4rem;
          font-weight: 700;
          color: #3D2218;
          opacity: 0.5;
        }

        .dark .hp-empty-title { color: #FFF7F2; }

        .hp-empty-sub {
          font-size: 0.875rem;
          color: #B89088;
          opacity: 0.6;
          max-width: 28ch;
          line-height: 1.7;
        }
      `}</style>

      <div className="hp-root">
        <div className="hp-page">

          {/* ── Hero Header ── */}
          <motion.div
            className="hp-hero"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="hp-hero-eyebrow">اكتشفي · تعلّمي · انمي</span>
            <h2 className="hp-hero-title">مكتبة أنا</h2>
            <p className="hp-hero-sub">رحلتكِ لاكتشاف الذات تبدأ من هنا...</p>
          </motion.div>

          {/* ── Search ── */}
          <motion.div
            className="hp-search-wrap"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <input
              type="text"
              className="hp-search"
              placeholder="ابحثي عن موضوع يهمكِ..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <span className="hp-search-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </span>
          </motion.div>

          {/* ── Filter chips ── */}
          <motion.div
            className="hp-filters-scroll"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18, duration: 0.6 }}
          >
            {filters.map((f) => (
              <motion.button
                key={f.value}
                whileTap={{ scale: 0.93 }}
                onClick={() => setActiveFilter(f.value)}
                className={`hp-chip ${activeFilter === f.value ? "active" : "inactive"}`}
              >
                <span className="hp-chip-icon">{f.icon}</span>
                {f.label}
              </motion.button>
            ))}
          </motion.div>

          {/* ── Results bar ── */}
          <div className="hp-results-bar">
            <div className="hp-results-count">
              <strong>{filteredLibrary.length}</strong>
              <span>
                {searchQuery
                  ? `نتيجة للبحث عن "${searchQuery}"`
                  : activeFilter === "ALL"
                  ? "محتوى متاح"
                  : filters.find(f => f.value === activeFilter)?.label}
              </span>
            </div>
          </div>

          {/* ── Cards grid ── */}
          <div className="hp-grid">
            <AnimatePresence mode="popLayout">
              {filteredLibrary.length === 0 ? (
                <motion.div
                  key="empty"
                  className="hp-empty"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <div className="hp-empty-icon">🔍</div>
                  <div className="hp-empty-title">لا توجد نتائج</div>
                  <p className="hp-empty-sub">جربي كلمة بحث مختلفة أو اختاري فئة أخرى</p>
                </motion.div>
              ) : (
                filteredLibrary.map((item, idx) => {
                  const hasItemAccess =
                    hasGlobalAccess ||
                    contentAccess[item.id] === true ||
                    item.is_free === true;
                    return(
                      <motion.div
                        layout
                        key={item.id}
                        initial={{ opacity: 0, scale: 0.94, y: 16 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.94 }}
                        transition={{ delay: idx * 0.04, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                        whileHover={{ y: -6 }}
                        whileTap={{ scale: 0.97 }}
                        className="hp-card"
                        onClick={() => navigate(`/content/${item.id}`)}
                      >
                        {/* Image */}
                        <div className="hp-card-img-wrap">
                          <img
                            className="hp-card-img"
                            src={item.image_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(item.title)}`}
                            alt={item.title}
                            loading="lazy"
                            onError={(e) => {
                              e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(item.title)}`;
                            }}
                          />
                          <div className="absolute inset-0 overflow-hidden">
                            {renderTypeEffect(item.type)}
                          </div>
                          <div className="hp-type-badge">
                            {typeLabel(item.type)}
                          </div>
                        </div>

                        {/* Body */}
                        <div className="hp-card-body">
                          <h3 className="hp-card-title">{item.title}</h3>
                          <p className="hp-card-desc">{item.description}</p>
                        </div>

                        {/* Footer */}
                        <div className="hp-card-footer">
                          <div>
                            <div className="hp-price-label">
                              {isSessionFilter ? "تكلفة الجلسة" : "السعر"}
                            </div>
                            <div className="hp-price-value">
                             {(hasItemAccess && item.type !== "session") || item.is_free ? (
                                <span className="hp-price-free">متاح ✓</span>
                              ) : item.type === "session" ? (
                                <span className="hp-price-session">احجزي الآن ←</span>
                              ) : (
                                <span>{item.price ?? 0} {UI_STRINGS.dollar}</span>
                              )}
                            </div>
                          </div>

                          <div className="hp-card-arrow">←</div>
                        </div>
                      </motion.div>
                    )
                })
              )}
            </AnimatePresence>
          </div>

        </div>
      </div>
    </>
  );
};

export default HomePage;