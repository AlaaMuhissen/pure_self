import { motion, type Variants,  } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { UI_STRINGS } from "../constants";
import type { FeatureItem } from "../types";
import { useEffect, useState } from "react";

const LandingPage: React.FC = () => {
  const API_BASE = (import.meta).env?.VITE_API_BASE_URL ?? "http://localhost:8080";
  const navigate = useNavigate();

  const onStart = () => navigate("/auth");
  const onBrowse = () => navigate("/home");

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.18, delayChildren: 0.2 },
    },
  };

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 28 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] },
    },
  };

  const orbs = [
    { top: "8%",  left: "60%", w: "55vw", h: "55vw", color: "rgba(217,184,174,0.22)", dur: 22, delay: 0 },
    { top: "55%", left: "-10%", w: "60vw", h: "60vw", color: "rgba(217,184,174,0.18)", dur: 28, delay: 4 },
    { top: "70%", left: "55%", w: "40vw", h: "40vw", color: "rgba(230,200,190,0.15)", dur: 18, delay: 8 },
  ];

  const particles = [
    { top: "22%", left: "12%", size: 5,  delay: 0,   dur: 14 },
    { top: "65%", left: "78%", size: 7,  delay: 3,   dur: 19 },
    { top: "38%", left: "88%", size: 4,  delay: 6,   dur: 16 },
    { top: "82%", left: "25%", size: 6,  delay: 1.5, dur: 21 },
    { top: "15%", left: "50%", size: 3,  delay: 9,   dur: 13 },
  ];

  const [features, setFeatures] = useState<FeatureItem[]>([]);
  const [, setLoadingFeatures] = useState(true);

  useEffect(() => {
    const fetchFeatures = async () => {
      try {
        const res = await fetch(
          `${API_BASE}/landing/why`
        );

        const data = await res.json();

        setFeatures(data.items || []);
      } catch (err) {
        console.error("Failed to fetch landing features", err);
      } finally {
        setLoadingFeatures(false);
      }
    };

    fetchFeatures();
  }, []);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Amiri:ital,wght@0,400;0,700;1,400;1,700&family=Playfair+Display:ital,wght@0,400;0,700;0,900;1,400;1,700&family=Noto+Naskh+Arabic:wght@400;500;600;700&display=swap');

        :root {
          --rose:       #7e5646;
          --rose-light: #B89088;
          --rose-pale:  #FFF7F2;
          --rose-mid:   #B89088;
          --cream:       #FFF7F2; /* #FFF7F2 */
          --sand: #FFF7F2;
          --text-dark:  #664f40;
          --text-mid:   #7e5646;
          --text-soft:  #B89088;
        }

        * { box-sizing: border-box; margin: 0; padding: 0; }

        .dhati-root {
          direction: rtl;
          font-family: 'Amiri', 'Noto Naskh Arabic', serif;
          background: var(--cream);
          color: var(--text-dark);
          overflow-x: hidden;
          min-height: 100dvh;
        }

        /* Grain overlay */
        .dhati-root::before {
          content: '';
          position: fixed;
          inset: 0;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.035'/%3E%3C/svg%3E");
          pointer-events: none;
          z-index: 999;
          opacity: 0.4;
        }

        /* Badge */
        .dhati-badge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 8px 20px;
          background: rgba(138,96,73,0.08);
          border: 1px solid rgba(138,96,73,0.2);
          border-radius: 100px;
          font-size: clamp(10px, 3.2vw, 15px);
          font-weight: 700;
          letter-spacing: 0.1em;
          color: var(--rose);
          text-transform: uppercase;
          backdrop-filter: blur(10px);
        }

        .dhati-badge::before {
          content: '';
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: var(--rose);
          flex-shrink: 0;
          animation: dhati-pulse-dot 2s ease-in-out infinite;
        }

        @keyframes dhati-pulse-dot {
          0%, 100% { opacity: 1; transform: scale(1); }
          50%       { opacity: 0.4; transform: scale(0.7); }
        }

        /* Hero title */
        .dhati-hero-title {
          font-family: 'Amiri', 'Playfair Display', serif;
          font-size: clamp(5rem, 22vw, 10rem);
          font-weight: 900;
          line-height: 0.88;
          color: var(--rose);
          letter-spacing: -0.02em;
          text-shadow:
            0 2px 40px rgba(138,96,73,0.15),
            0 0  80px rgba(138,96,73,0.08);
        }

        .dhati-hero-tagline {
          font-size: clamp(1rem, 4.5vw, 1.3rem);
          color: var(--text-mid);
          line-height: 1.85;
          font-weight: 500;
          max-width: 36ch;
          margin: 0 auto;
        }

        /* Buttons */
        .dhati-btn-primary {
          width: 100%;
          padding: 18px 32px;
          background: linear-gradient(135deg, var(--rose-light) 0%, #7E5646 100%);
          color: white;
          border: none;
          border-radius: 100px;
          font-size: clamp(0.5rem, 4vw, 1.15rem);
          font-family: 'Amiri', 'Noto Naskh Arabic', serif;
          font-weight: 700;
          
          cursor: pointer;
          box-shadow: 0 8px 30px rgba(138,96,73,0.35), 0 2px 8px rgba(138,96,73,0.2);
          transition: box-shadow 0.3s ease, transform 0.2s ease;
          position: relative;
          overflow: hidden;
        }
        
        
        .dhati-btn-primary::after {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(135deg, rgba(255,255,255,0.15) 0%, transparent 60%);
          border-radius: inherit;
          pointer-events: none;
        }

        .dhati-btn-primary:hover {
          box-shadow: 0 12px 40px rgba(140,106,93,0.45), 0 4px 12px rgba(138,96,73,0.25);
        }

        .dhati-btn-secondary {
          width: 100%;
          padding: 17px 32px;
          background: rgba(255,247,242,0.7);
          color: var(--rose);
          border: 1.5px solid rgba(138,96,73,0.25);
          border-radius: 100px;
          font-size: clamp(0.5rem, 4vw, 1.15rem);
          font-family: 'Amiri', 'Noto Naskh Arabic', serif;
          font-weight: 700;
          cursor: pointer;
          backdrop-filter: blur(16px);
          transition: background 0.3s ease, border-color 0.3s ease;
        }

        .dhati-btn-secondary:hover {
          background: rgba(138,96,73,0.06);
          border-color: rgba(138,96,73,0.4);
        }

        /* Section labels */
        .dhati-section-label {
          font-size: 10px;
          letter-spacing: 0.3em;
          text-transform: uppercase;
          color: var(--rose);
          font-weight: 700;
        }

        .dhati-section-title {
          font-family: 'Amiri', 'Playfair Display', serif;
          font-size: clamp(1.8rem, 7vw, 2.8rem);
          font-weight: 800;
          color: var(--text-dark);
          line-height: 1.2;
        }

        /* Ornament */
        .dhati-ornament {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 16px;
          opacity: 0.3;
        }

        .dhati-ornament-line {
          flex: 1;
          max-width: 80px;
          height: 1px;
          background: linear-gradient(90deg, transparent, var(--rose));
        }

        .dhati-ornament-line.rev {
          background: linear-gradient(90deg, var(--rose), transparent);
        }

        /* Feature cards */
        .dhati-feature-card {
          background: linear-gradient(145deg, rgba(255,255,255,0.9) 0%, rgba(255,247,242,0.5) 100%);
          border: 1px solid rgba(138,96,73,0.1);
          border-radius: 28px;
          padding: 36px 28px;
          text-align: center;
          backdrop-filter: blur(20px);
          box-shadow: 0 4px 24px rgba(138,96,73,0.06), 0 1px 4px rgba(0,0,0,0.04);
          transition: box-shadow 0.4s ease, transform 0.3s ease;
          position: relative;
          overflow: hidden;
        }

        .dhati-feature-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: 50%;
          transform: translateX(-50%);
          width: 60%;
          height: 2px;
          border-radius: 0 0 4px 4px;
          background: linear-gradient(90deg, transparent, var(--card-accent, var(--rose)), transparent);
        }

        .dhati-feature-card:hover {
          box-shadow: 0 12px 40px rgba(138,96,73,0.12), 0 2px 8px rgba(0,0,0,0.06);
        }

        .dhati-feature-icon {
          width: 72px;
          height: 72px;
          border-radius: 50%;
          background: linear-gradient(135deg, var(--rose-pale) 0%, var(--rose-mid) 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 2rem;
          margin: 0 auto 20px;
          box-shadow: 0 4px 16px rgba(138,96,73,0.15);
        }

        .dhati-feature-title {
          font-family: 'Amiri', 'Playfair Display', serif;
          font-size: 1.35rem;
          font-weight: 800;
          color: var(--text-dark);
          margin-bottom: 12px;
        }

        .dhati-feature-desc {
          color: var(--text-soft);
          font-size: 0.95rem;
          line-height: 1.8;
          font-weight: 500;
        }

        /* Quote */
        .dhati-quote-box {
          background: linear-gradient(135deg, rgba(255,255,255,0.6) 0%, rgba(255,247,242,0.4) 100%);
          border: 1px solid rgba(138,96,73,0.12);
          border-radius: 40px;
          padding: clamp(40px, 10vw, 80px) clamp(28px, 8vw, 64px);
          position: relative;
          backdrop-filter: blur(20px);
          box-shadow: 0 8px 48px rgba(138,96,73,0.08);
        }

        .dhati-quote-mark {
          position: absolute;
          font-family: 'Amiri', 'Playfair Display', serif;
          font-size: 9rem;
          line-height: 1;
          color: var(--rose);
          opacity: 0.08;
          font-style: italic;
          pointer-events: none;
        }

        .dhati-quote-text {
          font-family: 'Amiri', 'Playfair Display', serif;
          font-size: clamp(1.15rem, 4.5vw, 1.6rem);
          font-style: italic;
          color: var(--text-mid);
          line-height: 2;
          position: relative;
          z-index: 1;
        }

        /* Footer */
        .dhati-footer {
          background: var(--cream);
          border-top: 1px solid rgba(138,96,73,0.1);
        }

        .dhati-social-btn {
          width: 44px;
          height: 44px;
          border-radius: 50%;
          border: 1.5px solid rgba(138,96,73,0.2);
          background: rgba(138,96,73,0.05);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 13px;
          font-weight: 800;
          color: var(--text-soft);
          cursor: pointer;
          transition: all 0.25s ease;
        }

        .dhati-social-btn:hover {
          border-color: var(--rose);
          background: rgba(138,96,73,0.1);
          color: var(--rose);
        }

        /* Scroll hint */
        .dhati-scroll-hint {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
          opacity: 0.35;
        }

        .dhati-scroll-hint-text {
          font-size: 9px;
          letter-spacing: 0.35em;
          text-transform: uppercase;
          color: var(--text-soft);
          font-weight: 700;
        }

        .dhati-scroll-line {
          width: 1.5px;
          height: 52px;
          background: linear-gradient(to bottom, var(--rose), transparent);
          border-radius: 100px;
        }

        /* Features grid */
        .dhati-features-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 16px;
        }

        @media (min-width: 600px) {
          .dhati-features-grid {
            grid-template-columns: 1fr 1fr;
          }
          .dhati-btn-primary .dhati-btn-secondary {
           padding: 1px 3px;
            }
           
        }


         @media (max-width: 600px) {
          .dhati-btn-primary {
           padding: 10px 20px;
            }
           .dhati-btn-secondary {
           padding: 10px 20px;
            }
          .dhati-badge {
          
          }
           
        }
        @media (min-width: 900px) {
          .dhati-features-grid {
            grid-template-columns: repeat(3, 1fr);
            gap: 24px;
          }
        }

        /* Mobile safe areas */
        .dhati-safe-bottom { padding-bottom: max(24px, env(safe-area-inset-bottom)); }

        .ana-bio-img-frame {
          position: relative;
          width: min(78vw, 300px);
          height: 390px;
          margin: 0 auto 44px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .ana-bio-rotating-box {
          position: absolute;
          width: 92%;
          height: 92%;
          border: 2px solid rgba(138,96,73,0.12);
          border-radius: 42% 58% 46% 54% / 48% 42% 58% 52%;
          transform: rotate(-32deg);
          animation: ana-soft-rotate 14s ease-in-out infinite alternate;
        }

        @keyframes ana-soft-rotate {
          from {
            transform: rotate(-32deg);
          }
          to {
            transform: rotate(-18deg);
          }
        }

        .ana-bio-photo-card {
          position: relative;
          width: 82%;
          height: 88%;
          border-radius: 999px 999px 34px 34px;
          background: rgba(255,255,255,0.58);
          border: 3px solid rgba(255,255,255,0.95);
          box-shadow: 0 24px 60px rgba(138,96,73,0.12);
          overflow: hidden;
          z-index: 1;
        }

        .ana-bio-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: top center;
        }

        .ana-bio-float-tag {
          position: absolute;
          right: 0;
          bottom: 18px;
          z-index: 2;
          padding: 10px 22px;
          border-radius: 999px;
          background: rgba(255,255,255,0.92);
          border: 2px solid #111;
          box-shadow: 0 12px 30px rgba(138,96,73,0.12);
          font-weight: 800;
          color: #111;
          white-space: nowrap;
        }
      `}</style>

      <div className="dhati-root">

        {/* ── Ambient Background ── */}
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
                scale: [1, 1.3, 0.8, 1.1, 1],
                rotate: [0, 90, 180, 270, 360],
              }}
              transition={{ duration: p.dur, repeat: Infinity, delay: p.delay, ease: "easeInOut" }}
              style={{
                position: "absolute",
                top: p.top,
                left: p.left,
                width: p.size,
                height: p.size,
                borderRadius: "50%",
                background: "radial-gradient(circle, rgba(140,106,93,0.6) 0%, rgba(217,184,174,0.2) 100%)",
                filter: "blur(1px)",
                boxShadow: "0 0 12px rgba(138,96,73,0.4)",
              }}
            />
          ))}
        </div>

        {/* ══════════════════════════════════════════ HERO ══ */}
          <section
            style={{
              position: "relative",
              minHeight: "100dvh",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              padding: "clamp(10px, 15vw, 120px) clamp(20px, 6vw, 48px) 60px",
              textAlign: "center",
              zIndex: 10,
            }}
          >
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              style={{
                maxWidth: 520,
                width: "100%",
                display: "flex",
                flexDirection: "column",
                gap: 32,
                alignItems: "center",
              }}
            >
              {/* Badge */}
              <motion.div variants={itemVariants}>
                <span className="dhati-badge">أهلاً بكِ في عالمكِ الخاص</span>
              </motion.div>

                {/* ── Logo ── */}
              <motion.div variants={itemVariants} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
                <img
                  src="/ana_logo.png"
                  alt="أنا"
                  style={{
                    width: "clamp(200px, 90vw, 320px)",
                    height: "auto",
                    borderRadius: 24,
                  }}
                />
                {/* <p className="dhati-hero-tagline" style={{ textAlign: "center" }}>
                  {UI_STRINGS.tagline}
                </p> */}
              </motion.div>
            {/* CTA Buttons */}
            <motion.div
              variants={itemVariants}
              style={{ width: "100%", display: "flex", flexDirection: "column", gap: 14 }}
            >
              <motion.button
                className="dhati-btn-primary"
                whileHover={{ scale: 1.02, y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={onStart}
              >
                {UI_STRINGS.startJourney}
              </motion.button>

              <motion.button
                className="dhati-btn-secondary"
                whileHover={{ scale: 1.02, y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={onBrowse}
              >
                {UI_STRINGS.browseContent}
              </motion.button>
            </motion.div>

            {/* Scroll hint */}
            <motion.div
              variants={itemVariants}
              className="dhati-scroll-hint"
              style={{ marginTop: 24 }}
              animate={{ y: [0, 10, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            >
              <span className="dhati-scroll-hint-text">اكتشفي المزيد</span>
              <div className="dhati-scroll-line" />
            </motion.div>
          </motion.div>
        </section>
        
        {/* ══════════════════════════════════════ THERAPIST BIO ══ */}
          <section className="ana-bio-section">
            <style>{`
              .ana-bio-section {
                position: relative;
                z-index: 10;
                padding: clamp(64px, 14vw, 120px) clamp(18px, 5vw, 48px);
                overflow: hidden;
                background: var(--cream);
                direction: rtl;
              }

              .ana-bio-wrap {
                max-width: 980px;
                margin: 0 auto;
                display: grid;
                grid-template-columns: 1fr;
                gap: 38px;
                align-items: center;
              }

              @media (min-width: 760px) {
                .ana-bio-wrap {
                  grid-template-columns: 0.9fr 1.1fr;
                  gap: 64px;
                }
              }

              .ana-bio-img-col {
                position: relative;
                display: flex;
                justify-content: center;
              }

              .ana-bio-img-card {
                position: relative;
                width: min(78vw, 280px);
                padding: 18px;
                border-radius: 34px;
                background: rgba(255,255,255,0.46);
                border: 1px solid rgba(138,96,73,0.12);
                box-shadow: 0 18px 55px rgba(138,96,73,0.16);
                backdrop-filter: blur(16px);
              }

              .ana-bio-img-card::before {
                content: "أنا";
                position: absolute;
                inset: auto -20px -24px auto;
                font-family: 'Amiri', serif;
                font-size: clamp(5rem, 22vw, 9rem);
                font-weight: 700;
                color: rgba(138,96,73,0.08);
                line-height: 1;
                z-index: 0;
              }

              .ana-bio-img {
                position: relative;
                z-index: 1;
                width: 100%;
                display: block;
                object-fit: cover;
                border-radius: 26px;
                filter: drop-shadow(0 14px 26px rgba(95,67,52,0.16));
              }

              .ana-bio-float-tag {
                position: absolute;
                right: 14px;
                bottom: -18px;
                z-index: 2;
                display: inline-flex;
                align-items: center;
                gap: 10px;
                padding: 10px 16px;
                border-radius: 999px;
                background: rgba(255,255,255,0.92);
                border: 1px solid rgba(138,96,73,0.14);
                box-shadow: 0 10px 30px rgba(138,96,73,0.16);
                font-weight: 800;
                color: #664f40;
              }

              .ana-bio-text-col {
                display: flex;
                flex-direction: column;
                gap: 20px;
              }

              .ana-bio-pill {
                width: fit-content;
                padding: 8px 18px;
                border-radius: 999px;
                background: rgba(138,96,73,0.08);
                color: #7e5646;
                font-size: 0.82rem;
                font-weight: 800;
              }

              .ana-bio-name {
                font-family: 'Amiri', serif;
                font-size: clamp(2.4rem, 10vw, 4rem);
                color:var(--text-dark);
                line-height: 1.05;
                margin: 0;
              }

              .ana-bio-body {
                display: flex;
                flex-direction: column;
                gap: 18px;
                font-family: 'Noto Naskh Arabic', 'Amiri', serif;
                font-size: clamp(1rem, 3.8vw, 1.14rem);
                line-height: 2.05;
                color: #664f40;
              }

              .ana-bio-body p {
                margin: 0;
              }

              .ana-bio-quote-card {
                padding: 20px 22px;
                border-radius: 24px;
                background: rgba(255,255,255,0.5);
                border-right: 5px solid #7e5646;
                box-shadow: 0 12px 34px rgba(138,96,73,0.08);
                color: #3A2A24;
                font-weight: 700;
              }

              .ana-bio-closing {
                align-self: center;
                margin-top: 8px;
                padding: 13px 28px;
                border-radius: 999px;
                background: linear-gradient(135deg, #7e5646 0%, #B89088 100%);
                color: white;
                font-family: 'Amiri', serif;
                font-size: clamp(1.2rem, 4.5vw, 1.55rem);
                font-weight: 700;
                box-shadow: 0 12px 34px rgba(138,96,73,0.25);
              }

              @media (max-width: 520px) {
                .ana-bio-section {
                  padding-top: 70px;
                }
                .ana-bio-text{
                  font-size: clamp(0.95rem, 4vw, 1.1rem);}
                .ana-bio-text-col {
                  text-align: right;
                }
               
                .ana-bio-img-card {
                  width: min(72vw, 240px);
                  
                }
                .ana-bio-quote-card{
                   font-size: clamp(0.95rem, 4vw, 1.1rem)
                  }
                  

                .ana-bio-body {
                  gap: 16px;
                }
              }
            `}</style>

            <div className="ana-bio-wrap">
              <motion.div
                className="ana-bio-img-col"
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.8 }}
              >
            <div className="ana-bio-img-frame">
              <div className="ana-bio-rotating-box" />
              <div className="ana-bio-photo-card">
                <img
                  className="ana-bio-img"
                  src="/lubna_pic.jpg"
                  alt="لبنى"
                />
              </div>

              <div className="ana-bio-float-tag">
                رفيقتكِ في الرحلة ✨
              </div>
            </div>
              </motion.div>

              <motion.div
                className="ana-bio-text-col"
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.8, delay: 0.12 }}
              >
                <div className="ana-bio-pill">رسالة من القلب</div>

                <h2 className="ana-bio-name">أنا لبنى،</h2>

                <div className="ana-bio-body">
                  <p className="ana-bio-text">
                    كاتبة تحمل بين كلماتها رحلة امرأة اختارت أن تعود إلى نفسها، وأن تعيش الحياة بوعي أعمق وقلب أكثر صدقًا.
                  </p>

                  <p className="ana-bio-text">
                    وُلدت كتاباتي من التجربة، من لحظات الألم والتشافي، من السقوط الذي علّمني كيف أنهض من جديد، ومن الرحلة الطويلة نحو فهم الذات والتحرر الداخلي.
                  </p>

                  <div className="ana-bio-quote-card">
                    أؤمن أن داخل كل امرأة نسخة حقيقية تستحق أن تُرى، وأن التشافي ليس تغييرًا لما نحن عليه، بل عودة هادئة إلى جوهرنا الحقيقي.
                  </div>

                  <p className="ana-bio-text">
                    من خلال “أنا” أشارك رسائل، مشاعر، ومساحات تساعدكِ على الاقتراب من نفسكِ أكثر، وعلى بناء علاقة مليئة بالحب، الوعي، والسلام الداخلي.
                  </p>
                </div>

                <div className="ana-bio-closing">لأنكِ تستحقين 🤍</div>
              </motion.div>
            </div>
          </section>

        {/* ══════════════════════════════════════ BENEFITS ══ */}
        <section
          style={{
            position: "relative",
            zIndex: 10,
            padding: "clamp(60px, 12vw, 100px) clamp(20px, 6vw, 48px)",
            background: "var(--cream)",
            borderTop: "1px solid rgba(138,96,73,0.08)",
            borderBottom: "1px solid rgba(138,96,73,0.08)",
            backdropFilter: "blur(20px)",
          }}
        >
          <div style={{ maxWidth: 860, margin: "0 auto", display: "flex", flexDirection: "column", gap: 48 }}>
            {/* Section header */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
              style={{
                textAlign: "center",
                display: "flex",
                flexDirection: "column",
                gap: 14,
                alignItems: "center",
              }}
            >
              <span className="dhati-section-label">مميزاتنا</span>
              <h2 className="dhati-section-title">لماذا "أنا"؟</h2>
              <div
                style={{
                  width: 48,
                  height: 2.5,
                  background: "linear-gradient(90deg, var(--rose-light), var(--rose))",
                  borderRadius: 10,
                }}
              />
            </motion.div>

            {/* Cards */}
            <div className="dhati-features-grid">
              {features.map((feature, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 32 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-60px" }}
                  transition={{ delay: i * 0.12, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  whileHover={{ y: -6 }}
                  className="dhati-feature-card"
                >
                  <div className="dhati-feature-icon">
                    <span role="img">{feature.icon}</span>
                  </div>
                  <div className="dhati-feature-title">{feature.title}</div>
                  <p className="dhati-feature-desc">{feature.description}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ════════════════════════════════════════ QUOTE ══ */}
        <section
          style={{
            position: "relative",
            zIndex: 10,
            padding: "clamp(80px, 15vw, 120px) clamp(20px, 6vw, 48px)",
            display: "flex",
            justifyContent: "center",
            background: "var(--cream)",
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
            className="dhati-quote-box"
            style={{ maxWidth: 640, width: "100%" }}
          >
            <span className="dhati-quote-mark" style={{ top: -20, right: 24 }}>"</span>
            <p className="dhati-quote-text">
              أجمل رحلة هي التي تخوضينها للداخل، لتكتشفي القوة والسكينة التي تسكن قلبكِ دوماً.
            </p>
            <span
              className="dhati-quote-mark"
              style={{ bottom: -60, left: 24, transform: "rotate(180deg)" }}
            >
              "
            </span>

            <div className="dhati-ornament" style={{ marginTop: 32 }}>
              <div className="dhati-ornament-line" style={{ maxWidth: 60 }} />
              <span
                style={{
                  fontSize: "10px",
                  color: "var(--rose)",
                  opacity: 0.5,
                  letterSpacing: "0.3em",
                  fontFamily: "'Noto Naskh Arabic', serif",
                  fontWeight: 700,
                  textTransform: "uppercase",
                }}
              >
                أنا
              </span>
              <div className="dhati-ornament-line rev" style={{ maxWidth: 60 }} />
            </div>
          </motion.div>
        </section>

        {/* ══════════════════════════════════ FOOTER CTA ══ */}
        <footer
          className="dhati-footer dhati-safe-bottom"
          style={{
            position: "relative",
            zIndex: 10,
            padding: "clamp(60px, 12vw, 96px) clamp(20px, 6vw, 48px)",
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 36,
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "center" }}
          >
            <span className="dhati-section-label">ابدئي رحلتكِ</span>
            <h3
              style={{
                fontFamily: "'Amiri', 'Playfair Display', serif",
                fontSize: "clamp(1.7rem, 7vw, 2.6rem)",
                fontWeight: 900,
                color: "var(--text-dark)",
                lineHeight: 1.25,
              }}
            >
              هل أنتِ مستعدة للتغيير؟
            </h3>
          </motion.div>

          <motion.button
            className="dhati-btn-primary"
            style={{ maxWidth: 340 }}
            whileHover={{ scale: 1.04, y: -3 }}
            whileTap={{ scale: 0.96 }}
            onClick={onStart}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2, duration: 0.7 }}
          >
            ابدئي الآن مجاناً ✦
          </motion.button>

          {/* Social */}
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.4 }}
            style={{ display: "flex", gap: 14, justifyContent: "center" }}
          >
            {[
              { label: "Instagram", icon: "◈" },
              { label: "X",         icon: "✕" },
              { label: "Facebook",  icon: "ƒ" },
            ].map((s) => (
              <button key={s.label} className="dhati-social-btn" title={s.label}>
                {s.icon}
              </button>
            ))}
          </motion.div>

          <p
            style={{
              fontSize: "10px",
              letterSpacing: "0.25em",
              textTransform: "uppercase",
              color: "var(--text-soft)",
              opacity: 0.5,
              fontWeight: 700,
            }}
          >
            صُمم بكل حب لدعم المرأة العربية
          </p>
        </footer>

      </div>
    </>
  );
};

export default LandingPage;