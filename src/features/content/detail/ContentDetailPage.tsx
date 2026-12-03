/**
 * ContentDetailPage.tsx — features/content/detail
 *
 * Root component for the content detail view.
 * Wires hooks to components — no business logic lives here.
 *
 * Tree:
 *   ContentDetailPage
 *   ├── useContentDetail  — fetch + all derived display values
 *   ├── useReviews        — review list + write/edit/delete
 *   ├── useCanReview      — access check for review form
 *   ├── HeroSection       — image, badges, title, lock overlay
 *   ├── meta chips + primary link
 *   ├── ContentBody       — preview + full content (non-session)
 *   ├── SessionLayout     — meta cards + booking CTA (session only)
 *   └── ReviewsSection    — inline review form + list
 */

import React from 'react';
import { useParams } from 'react-router-dom';
import { motion }   from 'framer-motion';
import { useSession } from '../../../hooks/useSession';

import { useContentDetail } from './hooks/useContentDetail';
import { useReviews }       from '../shared/hooks/useReviews';
import { useCanReview }     from '../shared/hooks/useCanReview';
import { useProgress }      from './hooks/useProgress';

import HeroSection    from './components/HeroSection';
import ContentBody    from './components/ContentBody';


import styles from './detail.module.css';
import shared from '../shared/content.module.css';
import SessionLayout from './components/SessionLayout';
import ReviewsSection from './components/ReviewsSection';

const ADMIN_WHATSAPP_NUMBER = import.meta.env.VITE_ADMIN_WHATSAPP_NUMBER;

const openWhatsAppBuy = (title: string) => {
  const msg = encodeURIComponent(`أريد شراء هذا المحتوى: ${title}`);
  window.open(`https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${msg}`, '_blank');
};

const ContentDetailPage: React.FC = () => {
  const { id }      = useParams<{ id: string }>();
  const { appUser, isSubscribed, isAdmin, isSpecialist } = useSession();

  // ── Data hooks ──
  const detail = useContentDetail({ contentId: id, isAdmin, isSpecialist });
  const reviews = useReviews(id, appUser?.id);
  const progress = useProgress({
    contentId: id,
    enabled:   !detail.loading && detail.canSeeFull && !detail.isSession,
  });
  const { canReview } = useCanReview({
    contentId:    id,
    userId:       appUser?.id,
    isAdmin,
    isSubscribed,
  });

  // ── Loading state ──
  if (detail.loading) return (
    <div className={shared.root}>
      {[1, 2, 3].map(i => (
        <div
          key={i}
          className={shared.skeleton}
          style={{ height: i === 2 ? 320 : 28, marginBottom: 18, width: i === 1 ? '40%' : '100%' }}
        />
      ))}
    </div>
  );

  // ── Error state ──
  if (detail.error || !detail.item) return (
    <div className={shared.root}>
      <div style={{ background: 'white', borderRadius: 20, border: '1px solid rgba(190, 160, 136, 0.24)', padding: 24 }}>
        <div style={{ fontFamily: "'Amiri',serif", fontSize: '1.2rem', fontWeight: 700, color: '#470a14' }}>
          المحتوى غير متوفر
        </div>
        <div style={{ color: '#b63b4f', fontSize: '0.875rem', marginTop: 6 }}>{detail.error}</div>
      </div>
    </div>
  );

  const { item } = detail;
  const showLockOverlay = !detail.canSeeFull && !detail.isFreeForAll && !detail.isSession;

  return (
    <div className={shared.root} style={{ paddingTop: 64 }}>

      {/* Admin badge */}
      <div className={styles.topbar}>
        {appUser?.role === 'admin' && (
          <span className={styles.adminBadge}>Admin View</span>
        )}
      </div>

      {/* Main card */}
      <motion.div
        className={styles.card}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Hero */}
        <HeroSection
          item={item}
          typeMeta={detail.typeMeta}
          isFreeForAll={detail.isFreeForAll}
          priceNumber={detail.priceNumber}
          showLockOverlay={showLockOverlay}
          showBuyButton={detail.showBuyButton}
          onBuyWhatsapp={() => openWhatsAppBuy(item.title)}
        />

        {/* Body */}
        <div className={styles.body}>

          {/* Meta chips + primary link */}
          {(detail.metaChips.length > 0 || detail.primaryLink) && (
            <div className={styles.metaRow}>
              {detail.metaChips.map(c => (
                <div key={`${c.label}-${c.value}`} className={styles.metaChip}>
                  <span className={styles.metaChipLabel}>{c.label}</span>
                  <span className={styles.metaChipValue}>{c.value}</span>
                </div>
              ))}
              {detail.primaryLink && detail.canSeeFull && (
                <a
                  href={detail.primaryLink.href}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 7,
                    padding: '11px 20px', borderRadius: 14,
                    background: 'linear-gradient(135deg, #6e0c1c 0%, #9b1128 100%)',
                    color: 'white', fontWeight: 700, fontSize: '0.875rem',
                    fontFamily: "'Noto Naskh Arabic', serif",
                    textDecoration: 'none',
                    boxShadow: '0 4px 16px rgba(158, 35, 55,0.28)',
                    transition: 'all 0.22s ease',
                  }}
                >
                  <span>↗</span> {detail.primaryLink.label}
                </a>
              )}
            </div>
          )}

          {/* Content body (non-session) */}
          {!detail.isSession && (
            <ContentBody
              item={item}
              canSeeFull={detail.canSeeFull}
              showBuyButton={detail.showBuyButton}
              onBuyWhatsapp={() => openWhatsAppBuy(item.title)}
              progressStatus={progress.canTrack ? progress.status : null}
              savingProgress={progress.saving}
              onMarkCompleted={progress.markCompleted}
            />
          )}

          {/* Session layout */}
          {detail.isSession && (
            <SessionLayout
              item={item}
              sessionInfo={detail.sessionInfo}
              sessionPriceLabel={detail.sessionPriceLabel}
            />
          )}

          {/* Reviews section */}
          <ReviewsSection
            contentId={id!}
            userId={appUser?.id}
            displayName={appUser?.name ?? null}
            reviews={reviews.reviews}
            stats={reviews.stats}
            loading={reviews.loading}
            canReview={canReview}
            rating={reviews.rating}
            comment={reviews.comment}
            editMode={reviews.editMode}
            submitting={reviews.submitting}
            reviewError={reviews.error}
            myExistingReview={reviews.myExistingReview}
            onRatingChange={reviews.setRating}
            onCommentChange={reviews.setComment}
            onSubmit={() => reviews.submit(appUser?.name ?? null)}
            onCancelEdit={reviews.cancelEdit}
            onStartEdit={reviews.startEdit}
            onDelete={reviews.deleteReview}
          />

        </div>
      </motion.div>
    </div>
  );
};

export default ContentDetailPage;