import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from "@clerk/clerk-react";
import { useSession } from '../hooks/useSession';


type ContinueItem = {
  content_id: string;
  status: 'not_started' | 'in_progress' | 'completed';
  progress_percent: number;
  last_position_seconds: number | null;
  last_reading_location: string | null;
  updated_at: string;
  type: string;
  title: string;
  description?: string | null;
  image_url?: string | null;
  is_free?: boolean;
  is_published?: boolean;
};

type ProgressCardItem = {
  id: string;
  title: string;
  type: ContinueItem["type"];
  image_url: string;
};

// type FavoriteItem = {
//   id: string;
//   type: string;
//   title: string;
//   image_url?: string | null;
// };

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080';

async function apiFetch<T>(path: string, token: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const msg = await res.text().catch(() => '');
    throw new Error(msg || `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

const TYPE_ICON: Record<string, string> = {
  video: '🎬', book: '📖', article: '📝', session: '🧘‍♀️',
};

const MyJourneyPage: React.FC = () => {
  const { appUser: user } = useSession();
  const { getToken } = useAuth();

  const [continueItems, setContinueItems] = useState<ContinueItem[]>([]);
//   const [favorites, setFavorites]         = useState<FavoriteItem[]>([]);
  const [loading, setLoading]             = useState(true);
  const [err, setErr]                     = useState<string | null>(null);

  const onSelect = (contentId: string) => {
    console.log('Selected content ID:', contentId);
    // TODO: navigate(`/content/${contentId}`)
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true); setErr(null);
        const token = await getToken();
        if (!token) throw new Error('Missing auth token');
        const cont = await apiFetch<{ ok: boolean; items: ContinueItem[] }>(`/progress/continue?limit=20`, token);
        if (!mounted) return;
        setContinueItems(cont.items ?? []);
      } catch (e: unknown) {
        if (!mounted) return;
        setErr((e as Error)?.message ?? 'Something went wrong');
      } finally {
        setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [getToken]);

  const stats = useMemo(() => {
    const completedSessions = continueItems.filter(x => x.type === 'session' && x.status === 'completed').length;
    const completedBooks    = continueItems.filter(x => x.type === 'book'    && x.status === 'completed').length;
    const completedTotal    = continueItems.filter(x => x.status === 'completed').length;
    const level      = completedTotal >= 10 ? 3 : completedTotal >= 4 ? 2 : 1;
    const levelLabel = level === 3 ? 'المستوى الثالث' : level === 2 ? 'المستوى الثاني' : 'المستوى الأول';
    const levelProgress = level === 3 ? 90 : level === 2 ? 66 : 33;
    return { completedSessions, completedBooks, levelLabel, levelProgress };
  }, [continueItems]);

    const safeImage = (url?: string | null, seed?: string) =>
        url && url.trim().length > 0 ? url : `https://picsum.photos/seed/${seed ?? 'journey'}/800/450`;

    const myProgress: ProgressCardItem[] = continueItems.slice(0, 4).map((x, i) => ({
    id: x.content_id,
    title: x.title,
    type: x.type,
    image_url: safeImage(x.image_url, `continue-${i}`),
    }));

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap');

       .jrn-root {
          direction: rtl;
          font-family: 'Noto Naskh Arabic', serif;
          min-height: 100dvh;
          background: #FFF7F2;
          padding: clamp(20px, 5vw, 44px) clamp(16px, 4vw, 28px);
          padding-bottom: max(env(safe-area-inset-bottom, 0px), 100px);
          margin: 0 auto;
        }

        /* ── Header ── */
        .jrn-header {
          margin-bottom: 32px;
        }

        .jrn-eyebrow {
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.28em;
          text-transform: uppercase;
          color: #8C6A5D;
          opacity: 0.7;
          margin-bottom: 6px;
        }

        .jrn-title {
          font-family: 'Amiri', serif;
          font-size: clamp(2rem, 7vw, 3.2rem);
          font-weight: 700;
          color: #2d1f1a;
          line-height: 1.05;
        }

        .jrn-subtitle {
          font-size: clamp(0.875rem, 3vw, 1rem);
          color: #D9B8AE;
          margin-top: 8px;
          line-height: 1.7;
        }

        /* ── Error ── */
        .jrn-error {
          padding: 12px 16px;
          border-radius: 14px;
          margin-bottom: 24px;
          background: rgba(239,68,68,0.06);
          border: 1px solid rgba(239,68,68,0.15);
          color: #dc2626;
          font-size: 0.82rem;
          font-weight: 600;
          display: flex;
          align-items: center;
          gap: 8px;
        }

        /* ── Stats grid ── */
        .jrn-stats {
          display: grid;
          grid-template-columns: 1fr;
          gap: 14px;
          margin-bottom: 36px;
        }

        @media (min-width: 540px) {
          .jrn-stats {
            grid-template-columns: 1fr 1fr;
          }
        }

        @media (min-width: 900px) {
          .jrn-stats {
            grid-template-columns: 2fr 1fr 1fr;
          }
        }

        /* Hero stat card */
        .jrn-stat-hero {
          border-radius: 24px;
          padding: clamp(22px, 5vw, 32px);

          background:
            linear-gradient(
              135deg,
              #8C6A5D 0%,
              #D9B8AE 100%
            );

          color: white;
          position: relative;
          overflow: hidden;

          box-shadow:
            0 8px 32px rgba(140,106,93,0.3);
        }

        .jrn-stat-hero::before {
          content: '';
          position: absolute;
          top: -40%;
          right: -20%;
          width: 220px;
          height: 220px;
          background: rgba(255,255,255,0.07);
          border-radius: 50%;
          pointer-events: none;
        }

        .jrn-stat-hero::after {
          content: '';
          position: absolute;
          bottom: -30%;
          left: -10%;
          width: 160px;
          height: 160px;
          background: rgba(255,255,255,0.05);
          border-radius: 50%;
          pointer-events: none;
        }

        .jrn-hero-label {
          font-size: 0.72rem;
          font-weight: 700;
          letter-spacing: 0.18em;
          text-transform: uppercase;
          color: rgba(255,255,255,0.7);
          margin-bottom: 6px;
          position: relative;
          z-index: 1;
        }

        .jrn-hero-value {
          font-family: 'Amiri', serif;
          font-size: clamp(1.5rem, 5vw, 2.2rem);
          font-weight: 700;
          color: white;
          line-height: 1.1;
          position: relative;
          z-index: 1;
        }

        .jrn-progress-track {
          margin-top: 20px;
          height: 6px;
          background: rgba(255,255,255,0.2);
          border-radius: 100px;
          overflow: hidden;
          position: relative;
          z-index: 1;
        }

        .jrn-progress-fill {
          height: 100%;
          border-radius: 100px;
          background: rgba(255,255,255,0.9);

          box-shadow:
            0 0 10px rgba(255,255,255,0.4);
        }

        .jrn-hero-hint {
          font-size: 0.72rem;
          color: rgba(255,255,255,0.65);
          margin-top: 10px;
          position: relative;
          z-index: 1;
        }

        /* Mini stat card */
        .jrn-stat-mini {
          border-radius: 20px;
          padding: clamp(18px, 4vw, 26px);

          background: rgba(255,255,255,0.88);

          border: 1px solid rgba(140,106,93,0.09);

          box-shadow:
            0 2px 12px rgba(140,106,93,0.05);

          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .jrn-mini-icon {
          font-size: 1.5rem;
          margin-bottom: 4px;
        }

        .jrn-mini-label {
          font-size: 0.72rem;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #D9B8AE;
        }

        .jrn-mini-value {
          font-family: 'Amiri', serif;
          font-size: clamp(1.4rem, 4vw, 2rem);
          font-weight: 700;
          color: #2d1f1a;
          line-height: 1;
        }

        .jrn-mini-suffix {
          font-size: 0.8rem;
          font-weight: 600;
          color: #8C6A5D;
          margin-right: 4px;
        }

        /* ── Section ── */
        .jrn-section {
          margin-bottom: 36px;
        }

        .jrn-section-head {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 18px;
        }

        .jrn-section-title {
          font-family: 'Amiri', serif;
          font-size: clamp(1.15rem, 4vw, 1.5rem);
          font-weight: 700;
          color: #2d1f1a;
        }

        .jrn-section-count {
          font-size: 0.72rem;
          font-weight: 700;
          padding: 3px 10px;
          border-radius: 100px;

          background: rgba(140,106,93,0.08);

          color: #8C6A5D;

          border: 1px solid rgba(140,106,93,0.12);
        }

        /* ── Continue grid ── */
        .jrn-continue-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 14px;
        }

        @media (min-width: 580px) {
          .jrn-continue-grid {
            grid-template-columns: 1fr 1fr;
          }
        }

        /* ── Continue card ── */
        .jrn-continue-card {
          background: rgba(255,255,255,0.9);

          border: 1px solid rgba(140,106,93,0.08);

          border-radius: 20px;
          overflow: hidden;
          cursor: pointer;

          display: flex;
          gap: 0;

          box-shadow:
            0 2px 12px rgba(140,106,93,0.05);

          transition:
            box-shadow 0.3s ease,
            border-color 0.3s ease;

          -webkit-tap-highlight-color: transparent;
        }

        .jrn-continue-card:hover {
          box-shadow:
            0 10px 36px rgba(140,106,93,0.12);

          border-color:
            rgba(140,106,93,0.18);
        }

        .jrn-card-thumb {
          width: 110px;
          min-height: 110px;
          flex-shrink: 0;

          position: relative;
          overflow: hidden;
        }

        @media (min-width: 380px) {
          .jrn-card-thumb {
            width: 120px;
          }
        }

        .jrn-card-img {
          width: 100%;
          height: 100%;
          object-fit: cover;

          transition: transform 0.7s ease;
        }

        .jrn-continue-card:hover .jrn-card-img {
          transform: scale(1.07);
        }

        .jrn-card-type-badge {
          position: absolute;
          top: 8px;
          right: 8px;

          width: 28px;
          height: 28px;
          border-radius: 8px;

          background: rgba(255,247,242,0.92);

          backdrop-filter: blur(8px);

          display: flex;
          align-items: center;
          justify-content: center;

          font-size: 0.85rem;

          box-shadow:
            0 2px 8px rgba(0,0,0,0.1);
        }

        .jrn-card-body {
          flex: 1;
          padding: 14px 16px;

          display: flex;
          flex-direction: column;
          gap: 6px;

          min-width: 0;
        }

        .jrn-card-type-label {
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.15em;
          text-transform: uppercase;

          color: #8C6A5D;
        }

        .jrn-card-title {
          font-family: 'Amiri', serif;
          font-size: 0.95rem;
          font-weight: 700;
          color: #2d1f1a;
          line-height: 1.3;

          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;

          transition: color 0.2s ease;
        }

        .jrn-continue-card:hover .jrn-card-title {
          color: #8C6A5D;
        }

        .jrn-card-progress-wrap {
          margin-top: auto;
        }

        .jrn-card-pct {
          font-size: 0.7rem;
          font-weight: 700;
          color: #D9B8AE;
          margin-bottom: 5px;
        }

        .jrn-card-track {
          height: 5px;
          border-radius: 100px;

          background: rgba(140,106,93,0.1);

          overflow: hidden;
        }

        .jrn-card-fill {
          height: 100%;
          border-radius: 100px;

          background:
            linear-gradient(
              90deg,
              #D9B8AE,
              #8C6A5D
            );
        }

        .jrn-card-status {
          display: inline-flex;
          align-items: center;
          gap: 4px;

          font-size: 9px;
          font-weight: 700;

          padding: 3px 8px;
          border-radius: 100px;
          margin-top: 6px;
        }

        .jrn-status-completed {
          background: rgba(140,106,93,0.1);
          color: #8C6A5D;
        }

        .jrn-status-in_progress {
          background: rgba(217,184,174,0.1);
          color: #8C6A5D;
        }

        .jrn-status-not_started {
          background: rgba(156,163,175,0.1);
          color: #6b7280;
        }

        /* ── Empty state ── */
        .jrn-empty {
          background: rgba(255,255,255,0.9);

          border: 1px solid rgba(140,106,93,0.08);

          border-radius: 20px;

          padding: clamp(36px, 8vw, 56px) 24px;

          text-align: center;

          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
        }

        .jrn-empty-icon {
          font-size: 2.8rem;
          opacity: 0.28;
        }

        .jrn-empty-title {
          font-family: 'Amiri', serif;
          font-size: 1.15rem;
          font-weight: 700;
          color: #2d1f1a;
          opacity: 0.5;
        }

        .jrn-empty-sub {
          font-size: 0.83rem;
          color: #D9B8AE;
          opacity: 0.65;
          line-height: 1.65;
          max-width: 32ch;
        }

        /* ── Skeleton ── */
        .jrn-skel {
          border-radius: 10px;

          background:
            linear-gradient(
              90deg,
              rgba(140,106,93,0.06) 25%,
              rgba(140,106,93,0.1) 50%,
              rgba(140,106,93,0.06) 75%
            );

          background-size: 200% 100%;

          animation: jrn-shimmer 1.4s infinite;
        }

        @keyframes jrn-shimmer {
          to {
            background-position: -200% 0;
          }
        }

        .jrn-skel-card {
          background: rgba(255,255,255,0.9);

          border: 1px solid rgba(140,106,93,0.07);

          border-radius: 20px;
          overflow: hidden;

          display: flex;
          height: 110px;
        }

        @media (max-width: 480px) {
          .jrn-root {
            padding: 30px 14px 120px;
          }
        }
      `}</style>

      <div className="jrn-root">

        {/* ── Header ── */}
        <motion.header
          className="jrn-header"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="jrn-eyebrow">رحلتي الشخصية</div>
          <h1 className="jrn-title">رحلتي مع ذاتي</h1>
          <p className="jrn-subtitle">
            {loading
              ? 'جاري التحميل...'
              : err
              ? 'حدث خطأ في تحميل بيانات الرحلة'
              : `مرحباً بكِ مجدداً يا ${user?.name ?? '...'} ✦ فخورون بتقدمكِ اليوم.`}
          </p>
        </motion.header>

        {/* Error */}
        <AnimatePresence>
          {err && (
            <motion.div className="jrn-error" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <span>⚠️</span> {err}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Stats ── */}
        <div className="jrn-stats">

          {/* Hero: level */}
          <motion.div
            className="jrn-stat-hero"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="jrn-hero-label">مستوى الوعي</div>
            <div className="jrn-hero-value">{loading ? '...' : stats.levelLabel}</div>
            <div className="jrn-progress-track">
              <motion.div
                className="jrn-progress-fill"
                initial={{ width: 0 }}
                animate={{ width: `${loading ? 0 : stats.levelProgress}%` }}
                transition={{ delay: 0.3, duration: 1.2, ease: 'easeOut' }}
              />
            </div>
            <p className="jrn-hero-hint">بقي القليل لتصلي للمستوى التالي ✨</p>
          </motion.div>

          {/* Mini: sessions */}
          <motion.div
            className="jrn-stat-mini"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.6 }}
          >
            <div className="jrn-mini-icon">🧘‍♀️</div>
            <div className="jrn-mini-label">الجلسات المكتملة</div>
            <div className="jrn-mini-value">
              {loading ? '...' : stats.completedSessions}
              <span className="jrn-mini-suffix">جلسة</span>
            </div>
          </motion.div>

          {/* Mini: books */}
          <motion.div
            className="jrn-stat-mini"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18, duration: 0.6 }}
          >
            <div className="jrn-mini-icon">📖</div>
            <div className="jrn-mini-label">الكتب المقروءة</div>
            <div className="jrn-mini-value">
              {loading ? '...' : stats.completedBooks}
              <span className="jrn-mini-suffix">كتاب</span>
            </div>
          </motion.div>

        </div>

        {/* ── Continue section ── */}
        <section className="jrn-section">
          <div className="jrn-section-head">
            <h2 className="jrn-section-title">تابعي من حيث توقفتِ</h2>
            {!loading && continueItems.length > 0 && (
              <span className="jrn-section-count">{continueItems.length}</span>
            )}
          </div>

          {loading ? (
            <div className="jrn-continue-grid">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="jrn-skel-card">
                  <div className="jrn-skel" style={{ width: 120, height: '100%', flexShrink: 0, borderRadius: 0, animationDelay: `${i * 0.08}s` }} />
                  <div style={{ flex: 1, padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div className="jrn-skel" style={{ width: '40%', height: 10 }} />
                    <div className="jrn-skel" style={{ width: '80%', height: 16 }} />
                    <div className="jrn-skel" style={{ width: '60%', height: 12, marginTop: 'auto' }} />
                    <div className="jrn-skel" style={{ width: '100%', height: 5, borderRadius: 100 }} />
                  </div>
                </div>
              ))}
            </div>
          ) : continueItems.length === 0 && !err ? (
            <motion.div className="jrn-empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <div className="jrn-empty-icon">✨</div>
              <div className="jrn-empty-title">لا يوجد محتوى قيد المتابعة</div>
              <p className="jrn-empty-sub">ابدئي فيديو أو كتاب وسيظهر هنا تلقائياً</p>
            </motion.div>
          ) : (
            <div className="jrn-continue-grid">
              <AnimatePresence>
                {myProgress.map((item, idx) => {
                  const raw    = continueItems.find(x => x.content_id === item.id);
                  const pct    = raw?.progress_percent ?? 0;
                  const status = raw?.status ?? 'not_started';
                  const statusLabel: Record<string, string> = {
                    completed: 'مكتمل ✓', in_progress: 'جارٍ', not_started: 'لم يبدأ',
                  };
                  return (
                    <motion.div
                      key={item.id}
                      layout
                      className="jrn-continue-card"
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ delay: idx * 0.06, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                      whileHover={{ y: -4 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => onSelect(item.id)}
                    >
                      {/* Thumbnail */}
                      <div className="jrn-card-thumb">
                        <img src={item.image_url ?? ''} className="jrn-card-img" alt={item.title} loading="lazy" />
                        <div className="jrn-card-type-badge">
                          {TYPE_ICON[item.type] ?? '✦'}
                        </div>
                      </div>

                      {/* Body */}
                      <div className="jrn-card-body">
                        <div className="jrn-card-type-label">{item.type}</div>
                        <div className="jrn-card-title">{item.title}</div>

                        <div className="jrn-card-progress-wrap">
                          <div className="jrn-card-pct">مكتمل {pct}٪</div>
                          <div className="jrn-card-track">
                            <motion.div
                              className="jrn-card-fill"
                              initial={{ width: 0 }}
                              animate={{ width: `${pct}%` }}
                              transition={{ delay: 0.3 + idx * 0.08, duration: 0.9, ease: 'easeOut' }}
                            />
                          </div>
                          <span className={`jrn-card-status jrn-status-${status}`}>
                            {statusLabel[status] ?? status}
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </section>

        {/* Favorites section (commented out — preserved as-is) */}
        {/* <section className="jrn-section"> ... </section> */}

      </div>
    </>
  );
};

export default MyJourneyPage;