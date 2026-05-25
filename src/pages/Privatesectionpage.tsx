import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";
import { useSession } from "../hooks/useSession";
import { UI_STRINGS } from "../constants";
import type { TrustItem } from "../types";

type SpecialistRow = {
  user_id: string;
  available: boolean;
  bio: string | null;
  tags: string[] | null;
  hourly_price: number | string;
  name: string | null;
  email: string | null;
  profile_image: string | null;
  palette_id: string | null;
};

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080";

async function apiFetch<T>(path: string, token?: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const msg = await res.text().catch(() => "");
    throw new Error(msg || `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

const toNumber = (v: number | string | null | undefined) => {
  if (v == null) return 0;
  if (typeof v === "number") return v;
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const PrivateSectionPage: React.FC = () => {
  const API_BASE = (import.meta).env?.VITE_API_BASE_URL ?? "http://localhost:8080";
  const { appUser: user } = useSession();
  const navigate = useNavigate();
  const { getToken } = useAuth();

  const [items,   setItems]   = useState<SpecialistRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [err,     setErr]     = useState<string | null>(null);

  const onBook = (specialistUserId: string) => navigate(`/booking/${specialistUserId}`);
  const [trustItems, setTrustItems] = useState<TrustItem[]>([]);
  const [, setLoadingTrust] = useState(true);

  useEffect(() => {
    const fetchTrustItems = async () => {
      try {
        const res = await fetch(
          `${API_BASE}/why-choose-us`
        );

        const data = await res.json();

        setTrustItems(data.items || []);
      } catch (err) {
        console.error("Failed to fetch trust items", err);
      } finally {
        setLoadingTrust(false);
      }
    };

    fetchTrustItems();
  }, []);


  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true); setErr(null);
        const token = await getToken();
        const data = await apiFetch<{ ok: boolean; items: SpecialistRow[] }>(`/specialist`, token ?? undefined);
        if (!mounted) return;
        setItems(data.items ?? []);
      } catch (e: unknown
      ) {
        if (!mounted) return;
        setErr((e as Error)?.message ?? "Failed to load specialists");
      } finally {
        setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [getToken]);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Noto+Naskh+Arabic:wght@400;600;700&display=swap');


        .ps-root {
          direction: rtl;
          font-family: 'Noto Naskh Arabic', serif;
          min-height: 100dvh;
          background: #FFF7F2;
          padding: clamp(24px, 5vw, 48px) clamp(16px, 4vw, 28px);
          padding-bottom: max(env(safe-area-inset-bottom, 0px), 100px);
          max-width: 1100px;
          margin: 0 auto;
        }

        /* ── Hero header ── */
        .ps-hero {
          text-align: center;
          max-width: 600px;
          margin: 0 auto clamp(36px, 7vw, 56px);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 14px;
        }

        .ps-hero-badge {
          display: inline-flex;
          align-items: center;
          gap: 7px;

          padding: 7px 18px;
          border-radius: 100px;

          background: rgba(217,184,174,0.12);

          border: 1px solid rgba(217,184,174,0.28);

          color: #7e5646;

          font-size: 10px;
          font-weight: 700;

          letter-spacing: 0.22em;
          text-transform: uppercase;
        }

        .ps-hero-badge::before {
          content: '';

          width: 6px;
          height: 6px;

          border-radius: 50%;

          background: #7e5646;

          flex-shrink: 0;

          animation: ps-pulse 2s ease-in-out infinite;
        }

        @keyframes ps-pulse {
          0%, 100% {
            opacity: 1;
            transform: scale(1);
          }

          50% {
            opacity: 0.4;
            transform: scale(0.7);
          }
        }

        .ps-hero-title {
          font-family: 'Amiri', serif;
          font-size: clamp(2rem, 7vw, 3.4rem);
          font-weight: 700;
          color: #664f40;
          line-height: 1.1;
        }

        .ps-hero-sub {
          font-size: clamp(0.9rem, 3vw, 1.1rem);
          color: #B89088;
          line-height: 1.75;
          max-width: 46ch;
        }

        /* ── Error ── */
        .ps-error {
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

        /* ── Specialists grid ── */
        .ps-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 18px;

          margin-bottom: 56px;
        }

        @media (min-width: 640px) {
          .ps-grid {
            grid-template-columns: repeat(2, 1fr);
            gap: 22px;
          }
        }

        /* ── Specialist card ── */
        .ps-card {
          background: rgba(255,255,255,0.92);

          border: 1px solid rgba(138,96,73,0.09);

          border-radius: 26px;
          overflow: hidden;

          box-shadow:
            0 2px 16px rgba(138,96,73,0.06);

          transition:
            box-shadow 0.35s ease,
            border-color 0.3s ease,
            transform 0.25s ease;

          display: flex;
          flex-direction: column;

          backdrop-filter: blur(12px);
        }

        .ps-card:hover {
          box-shadow:
            0 14px 44px rgba(140,106,93,0.13);

          border-color:
            rgba(138,96,73,0.2);
        }

        /* ── Card top accent strip ── */
        .ps-card-strip {
          height: 5px;

          background:
            linear-gradient(
              90deg,
              #B89088,
              #7e5646,
              #B89088
            );

          background-size: 200% 100%;

          animation: ps-strip-slide 3s linear infinite;
        }

        @keyframes ps-strip-slide {
          to {
            background-position: -200% 0;
          }
        }

        /* ── Card body ── */
        .ps-card-body {
          padding: clamp(18px, 4vw, 28px);

          display: flex;
          flex-direction: column;
          gap: 16px;

          flex: 1;
        }

        /* ── Specialist profile row ── */
        .ps-profile-row {
          display: flex;
          align-items: flex-start;
          gap: 16px;
        }

        .ps-avatar-wrap {
          position: relative;
          flex-shrink: 0;
        }

        .ps-avatar {
          width: 72px;
          height: 72px;

          border-radius: 20px;

          object-fit: cover;

          border: 2px solid rgba(255,255,255,0.9);

          box-shadow:
            0 4px 18px rgba(138,96,73,0.18);

          transition: transform 0.4s ease;
        }

        .ps-card:hover .ps-avatar {
          transform: scale(1.04);
        }

        .ps-avail-dot {
          position: absolute;
          bottom: -2px;
          left: -2px;

          width: 14px;
          height: 14px;

          border-radius: 50%;

          border: 2px solid white;
        }

        .ps-avail-dot.available {
          background: #7e5646;

          box-shadow:
            0 0 6px rgba(140,106,93,0.5);
        }

        .ps-avail-dot.unavailable {
          background: #9ca3af;
        }

        .ps-profile-info {
          flex: 1;
          min-width: 0;
        }

        .ps-name {
          font-family: 'Amiri', serif;
          font-size: 1.15rem;
          font-weight: 700;
          color: #664f40;
          line-height: 1.2;
        }

        .ps-specialty {
          font-size: 0.78rem;
          font-weight: 700;
          color: #7e5646;

          margin-top: 3px;
          line-height: 1.4;
        }

        .ps-expert-badge {
          display: inline-flex;
          align-items: center;
          gap: 4px;

          margin-top: 6px;

          padding: 3px 10px;
          border-radius: 100px;

          background: rgba(217,184,174,0.12);

          border: 1px solid rgba(217,184,174,0.25);

          font-size: 0.65rem;
          font-weight: 700;

          color: #7e5646;
        }

        /* ── Bio ── */
        .ps-bio {
          font-size: 0.85rem;
          color: #7e5646;
          line-height: 1.75;

          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;

          overflow: hidden;
        }

        /* ── Tags ── */
        .ps-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 7px;
        }

        .ps-tag {
          padding: 4px 12px;
          border-radius: 100px;

          font-size: 0.68rem;
          font-weight: 700;

          color: #7e5646;

          background: rgba(217,184,174,0.12);

          border: 1px solid rgba(217,184,174,0.18);
        }

        /* ── Card footer ── */
        .ps-card-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;

          padding: 14px clamp(18px, 4vw, 28px) clamp(18px, 4vw, 24px);

          border-top: 1px solid rgba(138,96,73,0.07);

          gap: 12px;
          flex-wrap: wrap;
        }

        .ps-price-block {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .ps-price-label {
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.16em;
          text-transform: uppercase;
          color: #B89088;
        }

        .ps-price-row {
          display: flex;
          align-items: baseline;
          gap: 8px;
        }

        .ps-price-value {
          font-family: 'Amiri', serif;
          font-size: 1.4rem;
          font-weight: 700;
          color: #664f40;
        }

        .ps-price-currency {
          font-size: 0.8rem;
          color: #B89088;
          font-weight: 600;
        }

        .ps-discount-badge {
          padding: 3px 9px;
          border-radius: 100px;

          background: rgba(138,96,73,0.1);

          color: #7e5646;

          border: 1px solid rgba(138,96,73,0.2);

          font-size: 0.65rem;
          font-weight: 700;
        }

        /* ── Book button ── */
        .ps-book-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;

          padding: 12px 24px;
          border-radius: 14px;

          background:
            linear-gradient(
              135deg,
              #7e5646 0%,
              #B89088 100%
            );

          color: white;

          border: none;

          font-family: 'Noto Naskh Arabic', serif;
          font-size: 0.88rem;
          font-weight: 700;

          cursor: pointer;

          box-shadow:
            0 4px 16px rgba(138,96,73,0.28);

          transition: all 0.22s ease;

          white-space: nowrap;

          position: relative;
          overflow: hidden;
        }

        .ps-book-btn::after {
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

        .ps-book-btn:hover {
          box-shadow:
            0 6px 24px rgba(138,96,73,0.4);

          transform: translateY(-2px);
        }

        .ps-book-btn:active {
          transform: scale(0.96);
        }

        /* ── Loading skeletons ── */
        .ps-skel {
          border-radius: 10px;

          background:
            linear-gradient(
              90deg,
              rgba(138,96,73,0.06) 25%,
              rgba(138,96,73,0.1) 50%,
              rgba(138,96,73,0.06) 75%
            );

          background-size: 200% 100%;

          animation: ps-shimmer 1.4s infinite;
        }

        @keyframes ps-shimmer {
          to {
            background-position: -200% 0;
          }
        }

        .ps-skel-card {
          background: rgba(255,255,255,0.9);

          border: 1px solid rgba(138,96,73,0.07);

          border-radius: 26px;
          overflow: hidden;
        }

        /* ── Empty ── */
        .ps-empty {
          grid-column: 1 / -1;

          padding: clamp(48px, 8vw, 64px) 24px;

          text-align: center;

          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;

          background: rgba(255,255,255,0.9);

          border: 1px solid rgba(138,96,73,0.08);

          border-radius: 24px;
        }

        .ps-empty-icon {
          font-size: 2.8rem;
          opacity: 0.28;
        }

        .ps-empty-title {
          font-family: 'Amiri', serif;
          font-size: 1.1rem;
          font-weight: 700;
          color: #664f40;
          opacity: 0.45;
        }

        .ps-empty-sub {
          font-size: 0.83rem;
          color: #B89088;
          opacity: 0.65;
        }

        /* ── Trust section ── */
        .ps-trust {
          background:
            linear-gradient(
              135deg,
              rgba(255,247,242,0.8) 0%,
              rgba(255,255,255,0.5) 100%
            );

          border: 1px solid rgba(138,96,73,0.1);

          border-radius: 28px;

          padding: clamp(28px, 6vw, 48px);

          text-align: center;
        }

        .ps-trust-title {
          font-family: 'Amiri', serif;
          font-size: clamp(1.3rem, 4vw, 1.9rem);
          font-weight: 700;
          color: #664f40;

          margin-bottom: clamp(24px, 5vw, 36px);
        }

        .ps-trust-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 20px;
        }

        @media (min-width: 500px) {
          .ps-trust-grid {
            grid-template-columns: repeat(3, 1fr);
          }
        }

        .ps-trust-item {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;

          padding: 20px 16px;

          border-radius: 20px;

          background: rgba(255,255,255,0.7);

          border: 1px solid rgba(138,96,73,0.08);

          transition: box-shadow 0.25s ease;
        }

        .ps-trust-item:hover {
          box-shadow:
            0 6px 20px rgba(138,96,73,0.08);
        }

        .ps-trust-icon {
          width: 52px;
          height: 52px;

          border-radius: 16px;

          background: rgba(217,184,174,0.12);

          border: 1px solid rgba(217,184,174,0.2);

          display: flex;
          align-items: center;
          justify-content: center;

          font-size: 1.5rem;
        }

        .ps-trust-item-title {
          font-family: 'Amiri', serif;
          font-size: 1rem;
          font-weight: 700;
          color: #664f40;
        }

        .ps-trust-item-desc {
          font-size: 0.78rem;
          color: #B89088;
          line-height: 1.65;
          max-width: 24ch;
        }

        /* ── Ornament divider ── */
        .ps-ornament {
          display: flex;
          align-items: center;
          gap: 14px;

          opacity: 0.25;

          margin-bottom: 28px;
        }

        .ps-orn-line {
          flex: 1;
          height: 1px;

          background:
            linear-gradient(
              90deg,
              transparent,
              #7e5646
            );
        }

        .ps-orn-line.rev {
          background:
            linear-gradient(
              90deg,
              #7e5646,
              transparent
            );
        }
      `}</style>

      <div className="ps-root">

        {/* ── Hero ── */}
        <motion.header
          className="ps-hero"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        >
          <motion.span
            className="ps-hero-badge"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.15, duration: 0.6 }}
          >
            خدمة متميزة
          </motion.span>

          <h1 className="ps-hero-title">{UI_STRINGS.privateSection}</h1>

          <p className="ps-hero-sub">
            مساحة آمنة وخاصة جداً للحديث عما يدور في خاطركِ مع نخبة من المختصات في جو من السرية التامة.
          </p>
        </motion.header>

        {/* Error */}
        <AnimatePresence>
          {err && (
            <motion.div className="ps-error" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <span>⚠️</span> {err}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Ornament ── */}
        <div className="ps-ornament">
          <div className="ps-orn-line" />
          <span style={{ fontSize: 16, color: "#c96b52", opacity: 1 }}>✦</span>
          <div className="ps-orn-line rev" />
        </div>

        {/* ── Specialists grid ── */}
        <div className="ps-grid">
          {loading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="ps-skel-card">
                <div className="ps-skel" style={{ height: 5, borderRadius: 0 }} />
                <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 14 }}>
                  <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
                    <div className="ps-skel" style={{ width: 72, height: 72, borderRadius: 20, flexShrink: 0, animationDelay: `${i * 0.08}s` }} />
                    <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
                      <div className="ps-skel" style={{ width: "55%", height: 18, animationDelay: `${i * 0.1}s` }} />
                      <div className="ps-skel" style={{ width: "40%", height: 13, animationDelay: `${i * 0.12}s` }} />
                    </div>
                  </div>
                  <div className="ps-skel" style={{ height: 50, animationDelay: `${i * 0.14}s` }} />
                  <div style={{ display: "flex", gap: 7 }}>
                    {[60, 50, 70].map((w, j) => (
                      <div key={j} className="ps-skel" style={{ width: w, height: 22, borderRadius: 100, animationDelay: `${i * 0.1 + j * 0.05}s` }} />
                    ))}
                  </div>
                </div>
              </div>
            ))
          ) : items.length === 0 ? (
            <div className="ps-empty">
              <div className="ps-empty-icon">👩‍⚕️</div>
              <div className="ps-empty-title">لا يوجد مختصات متاحات حالياً</div>
              <p className="ps-empty-sub">يُرجى المحاولة لاحقاً</p>
            </div>
          ) : (
            items.map((sp, idx) => {
              const price        = toNumber(sp.hourly_price);
              const displayPrice = user?.subscription_active ? Math.max(0, Math.round(price * 0.9)) : price;

              return (
                <motion.div
                  key={sp.user_id}
                  className="ps-card"
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.07, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  whileHover={{ y: -5 }}
                >
                  {/* Animated top strip */}
                  <div className="ps-card-strip" />

                  <div className="ps-card-body">
                    {/* Profile row */}
                    <div className="ps-profile-row">
                      <div className="ps-avatar-wrap">
                        <img
                          src={sp.profile_image ?? `https://picsum.photos/seed/${sp.user_id}/200/200`}
                          alt={sp.name ?? "Specialist"}
                          className="ps-avatar"
                        />
                        <div className={`ps-avail-dot ${sp.available ? "available" : "unavailable"}`} />
                      </div>

                      <div className="ps-profile-info">
                        <div className="ps-name">{sp.name ?? "مستشارة"}</div>
                        <div className="ps-specialty">
                          {sp.tags?.slice(0, 3)?.join(" • ") || "جلسات استشارة خاصة"}
                        </div>
                        <span className="ps-expert-badge">★ مستشارة معتمدة</span>
                      </div>
                    </div>

                    {/* Bio */}
                    <p className="ps-bio">{sp.bio ?? "وصف المستشارة غير متوفر حالياً."}</p>

                    {/* Tags */}
                    {sp.tags && sp.tags.length > 0 && (
                      <div className="ps-tags">
                        {sp.tags.slice(0, 6).map(t => (
                          <span key={t} className="ps-tag">{t}</span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Footer */}
                  <div className="ps-card-footer">
                    <div className="ps-price-block">
                      <div className="ps-price-label">سعر الجلسة</div>
                      <div className="ps-price-row">
                        <span className="ps-price-value">{displayPrice}</span>
                        <span className="ps-price-currency">{UI_STRINGS.dollar}</span>
                        {user?.subscription_active && (
                          <span className="ps-discount-badge">خصم 10٪</span>
                        )}
                      </div>
                    </div>

                    <motion.button
                      className="ps-book-btn"
                      whileTap={{ scale: 0.95 }}
                      onClick={() => onBook(sp.user_id)}
                    >
                      <span>🗓</span>
                      {UI_STRINGS.bookNow}
                    </motion.button>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>

        {/* ── Trust section ── */}
        <motion.div
          className="ps-trust"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
        >
          <h3 className="ps-trust-title">لماذا تختارين "أنا" للاستشارة؟</h3>
          <div className="ps-trust-grid">
            {trustItems.map((item, i) => (
              <motion.div
                key={i}
                className="ps-trust-item"
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
              >
                <div className="ps-trust-icon">{item.icon}</div>
                <div className="ps-trust-item-title">{item.title}</div>
                <p className="ps-trust-item-desc">{item.description}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>

      </div>
    </>
  );
};

export default PrivateSectionPage;