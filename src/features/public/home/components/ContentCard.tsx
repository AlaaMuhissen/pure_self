/**
 * ContentCard.tsx — features/public/home/components
 *
 * Individual content card in the library grid.
 * Shows: thumbnail with type effect overlay, title, rating,
 * description, price/access status, and a navigation arrow.
 *
 * The type-specific visual effect (video shimmer, book page-turn,
 * article badge, session ping) is rendered inside the image area.
 *
 * Props:
 *   item          — content item data
 *   hasAccess     — true if this user can see full content
 *   rating        — rating summary (or undefined if not loaded)
 *   ratingsLoading — show skeleton while ratings are fetching
 *   index         — used for staggered animation delay
 *   typeLabel     — localised label for item.type
 *   onOpen        — open the content page; gets the card element so the
 *                   page can grow out of the card's rectangle
 *
 * Tilt: the card leans toward the finger or mouse (up to 7 degrees) with a
 * soft light following it, and springs back on release. touch-action is
 * pan-y so a vertical swipe still scrolls the page. Off under reduced motion.
 */

import React, { useRef } from 'react';
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import type { ContentItem, RatingSummary } from '../../../../types';
import styles from '../home.module.css';
import shared from '../../shared/styles/public.module.css';
import { formatPrice } from '../../../../lib/currency';
import { dur, ease, lift } from '../../../../shared/motion/motion';

// ─────────────────────────────────────────
// Type-specific visual effects
// ─────────────────────────────────────────

const TypeEffect: React.FC<{ type: string }> = ({ type }) => {
  // Videos get a still play mark so they read as watchable at a glance.
  // No looping animation, no progress bar: the card has no real progress data.
  if (type !== 'video') return null;
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
      <div style={{ width: 52, height: 52, background: 'rgba(44, 12, 15, 0.38)', backdropFilter: 'blur(4px)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(255,255,255,0.35)' }}>
        <div style={{ width: 0, height: 0, borderTop: '8px solid transparent', borderBottom: '8px solid transparent', borderLeft: '14px solid white', marginLeft: 4 }} />
      </div>
    </div>
  );
};

// ─────────────────────────────────────────
// Star rating badge
// ─────────────────────────────────────────

const RatingBadge: React.FC<{ rating: RatingSummary }> = ({ rating }) => {
  const avg  = rating.avg_rating!;
  const full = Math.floor(avg);
  const frac = avg - full;

  return (
    <div className={styles.ratingBadge}>
      <div style={{ display: 'flex', gap: 1.5 }}>
        {[1, 2, 3, 4, 5].map(n => {
          let color: string;
          if (n <= full) color = '#F59E0B';
          else if (n === full + 1 && frac >= 0.25) color = `rgba(245,158,11,${0.3 + frac * 0.7})`;
          else color = 'rgba(148,148,148,0.18)';
          return <span key={n} style={{ fontSize: '0.72rem', color, lineHeight: 1 }}>★</span>;
        })}
      </div>
      <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#843038', fontFamily: "'Amiri', serif", lineHeight: 1 }}>
        {avg.toFixed(1)}
      </span>
      <span style={{ fontSize: '0.7rem', color: '#f59e0b', lineHeight: 1 }}>
        ({rating.review_count})
      </span>
    </div>
  );
};

// ─────────────────────────────────────────
// ContentCard
// ─────────────────────────────────────────

interface Props {
  item: ContentItem;
  hasAccess: boolean;
  rating: RatingSummary | undefined;
  ratingsLoading: boolean;
  index: number;
  typeLabel: string;
  isSessionFilter: boolean;
  isDraft?: boolean;    // admin-only: true when is_published = false
  onOpen: (el: HTMLElement | null) => void;
}

const TILT = 7;
const tiltSpring = { stiffness: 260, damping: 20 };

const ContentCard: React.FC<Props> = ({
  item, hasAccess, rating, ratingsLoading,
  index, typeLabel, isSessionFilter, isDraft = false, onOpen,
}) => {
  const hasRating = rating && rating.avg_rating != null && rating.review_count > 0;

  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const rotateX = useSpring(0, tiltSpring);
  const rotateY = useSpring(0, tiltSpring);
  const glareX = useMotionValue(50);
  const glareY = useMotionValue(50);
  const glareOpacity = useSpring(0, { stiffness: 200, damping: 26 });
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.45), transparent 55%)`;

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;   // 0..1, left to right
    const py = (e.clientY - r.top) / r.height;   // 0..1, top to bottom
    rotateY.set((px - 0.5) * 2 * TILT);
    rotateX.set((0.5 - py) * 2 * TILT);
    glareX.set(px * 100);
    glareY.set(py * 100);
    glareOpacity.set(1);
  };

  const settle = () => {
    rotateX.set(0);
    rotateY.set(0);
    glareOpacity.set(0);
  };

  const open = () => onOpen(ref.current);

  return (
    <motion.div
      ref={ref}
      layout
      key={item.id}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      // First rows arrive one after another; later cards don't wait
      transition={{ delay: Math.min(index, 8) * 0.04, duration: dur.base, ease: ease.out }}
      whileHover={lift.whileHover}
      whileTap={lift.whileTap}
      className={styles.card}
      style={reduce ? undefined : { rotateX, rotateY, transformPerspective: 800, touchAction: 'pan-y' }}
      onPointerMove={onPointerMove}
      onPointerLeave={settle}
      onPointerUp={settle}
      onPointerCancel={settle}
      onClick={open}
      role="link"
      tabIndex={0}
      aria-label={item.title}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
      }}
    >
      {/* Thumbnail */}
      <div className={styles.cardImgWrap}>
        <img
          className={styles.cardImg}
          src={item.image_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(item.title)}`}
          alt={item.title}
          loading="lazy"
          onError={e => { e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(item.title)}`; }}
        />
        {/* Type-specific animated effect */}
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
          <TypeEffect type={item.type} />
        </div>
        {/* Light that follows the finger while tilting */}
        {!reduce && (
          <motion.div
            aria-hidden="true"
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: glare, opacity: glareOpacity }}
          />
        )}
        {/* Type label badge */}
        <div className={styles.typeBadge}>{typeLabel}</div>

        {/* Draft badge — admin only, shown when is_published = false */}
        {isDraft && (
          <div style={{
            position: 'absolute', top: 10, left: 10,
            padding: '3px 10px', borderRadius: 100,
            background: 'rgba(245,158,11,0.92)',
            backdropFilter: 'blur(8px)',
            color: 'white', fontSize: '0.65rem', fontWeight: 800,
            letterSpacing: '0.08em', textTransform: 'uppercase',
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
          }}>
            مسودة
          </div>
        )}
      </div>

      {/* Body */}
      <div className={styles.cardBody}>
        <div className={styles.cardTop}>
          <h3 className={styles.cardTitle}>{item.title}</h3>

          {/* Rating badge / skeleton */}
          {ratingsLoading ? (
            <div className={shared.skeleton} style={{ width: 110, height: 32, borderRadius: 20, margin: '6px 0 4px' }} />
          ) : hasRating ? (
            <RatingBadge rating={rating!} />
          ) : null}
        </div>

        <p className={styles.cardDesc}>{item.description}</p>
      </div>

      {/* Footer */}
      <div className={styles.cardFooter}>
        <div>
          <div className={styles.priceLabel}>{isSessionFilter ? 'تكلفة الجلسة' : 'السعر'}</div>
          <div className={styles.priceValue}>
            {(hasAccess && item.type !== 'session') || item.is_free ? (
              <span className={styles.priceFree}>متاح ✓</span>
            ) : item.type === 'session' ? (
              <span className={styles.priceSession}>احجزي الآن ←</span>
            ) : (
              <span>{formatPrice(item.price, item.currency)}</span>
            )}
          </div>
        </div>
        <div className={styles.cardArrow}>←</div>
      </div>
    </motion.div>
  );
};

export default ContentCard;