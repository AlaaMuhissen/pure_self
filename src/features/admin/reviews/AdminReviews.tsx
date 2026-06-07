/**
 * AdminReviewsPage.tsx — features/reviews
 *
 * Root component for the reviews management page.
 * Wires together useReviews and useReviewFilters.
 * No business logic here — only composition and layout.
 *
 * Tree:
 *   AdminReviewsPage
 *   ├── AdminHeader          (shared)
 *   ├── KpiCards             — 4 top-level summary metrics
 *   ├── ContentStatsGrid     — per-content cards with donut + bars
 *   ├── Toolbar              — search + filter + sort controls
 *   ├── ReviewsList          — paginated list with delete actions
 *   └── AdminToast           (shared)
 */

import React, { useMemo } from 'react';
import { useToast } from '../dashboard/hooks/useToast';

import { useReviews }       from './hooks/useReviews';
import { useReviewFilters } from './hooks/useReviewFilters';
import {
  KpiCards,
  ContentStatsGrid,
  ReviewsList,
} from './components/ReviewComponents';

import shared from '../shared/admin.module.css';
import styles from './reviews.module.css';
import AdminHeader from '../dashboard/components/AdminHeader';
import AdminToast from '../dashboard/components/AdminToast';

const AdminReviewsPage: React.FC = () => {

  const { toast }    = useToast();
  const {
    contentStats, allReviews, loading, loadingReviews, totalCount,
    deleting, confirmId, setConfirmId,
    loadForContent, remove,
  } = useReviews();

  const {
    selectedContent, filterStar, filterType, sortBy, search, reviewsPage,
    filtered, contentTypes,
    setSelectedContent, setFilterStar, setFilterType, setSortBy, setSearch,
    loadMore,
  } = useReviewFilters(allReviews);

  // ── KPI derived values (memoized to avoid recalculating on every render) ──

  const totalReviews   = useMemo(() => contentStats.reduce((s, c) => s + c.review_count, 0), [contentStats]);
  const totalAvg       = useMemo(() => totalReviews > 0 ? contentStats.reduce((s, c) => s + c.avg_rating * c.review_count, 0) / totalReviews : 0, [contentStats, totalReviews]);
  const totalFiveStars = useMemo(() => contentStats.reduce((s, c) => s + c.five, 0), [contentStats]);
  const fiveStarPct    = useMemo(() => totalReviews > 0 ? Math.round((totalFiveStars / totalReviews) * 100) : 0, [totalFiveStars, totalReviews]);

  // Called when user clicks a content stat card — selects it and lazy-loads its reviews
  const handleSelectContent = (id: string | 'ALL') => {
    setSelectedContent(id);
    if (id !== 'ALL') {
      const stat = contentStats.find(s => s.content_id === id);
      if (stat) loadForContent(stat.content_id, stat.content_title, stat.content_type);
    }
  };

  return (
    <>
      <div className={shared.root}>

        <AdminHeader
          title="إدارة التقييمات"
          subtitle="عرض وحذف تقييمات المستخدمين لجميع المحتويات"
        />

        {/* ── KPI summary row ── */}
        <KpiCards
          loading={loading}
          totalReviews={totalReviews}
          totalAvg={totalAvg}
          totalContentCount={totalCount}
          reviewedCount={contentStats.length}
          fiveStarPct={fiveStarPct}
          totalFiveStars={totalFiveStars}
        />

        {/* ── Per-content stat cards (only when there's data or loading) ── */}
        {(loading || contentStats.length > 0) && (
          <ContentStatsGrid
            loading={loading}
            stats={contentStats}
            selectedContent={selectedContent}
            onSelectContent={handleSelectContent}
          />
        )}

        {/* ── Filter / sort toolbar ── */}
        <div className={styles.toolbar}>
          <input
            className={styles.searchInput}
            placeholder="ابحث باسم المستخدم، التعليق، أو المحتوى..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <select
            className={styles.filterSelect}
            value={filterStar}
            onChange={e => setFilterStar(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
          >
            <option value="ALL">كل النجوم</option>
            {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} ★</option>)}
          </select>
          <select
            className={styles.filterSelect}
            value={filterType}
            onChange={e => setFilterType(e.target.value)}
          >
            <option value="ALL">كل الأنواع</option>
            {contentTypes.map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select
            className={styles.filterSelect}
            value={sortBy}
            onChange={e => setSortBy(e.target.value as 'newest' | 'oldest' | 'lowest' | 'highest')}
          >
            <option value="newest">الأحدث</option>
            <option value="oldest">الأقدم</option>
            <option value="highest">الأعلى تقييمًا</option>
            <option value="lowest">الأدنى تقييمًا</option>
          </select>
        </div>

        {/* ── Reviews list ── */}
        <ReviewsList
          filtered={filtered}
          allReviews={allReviews}
          loading={loading}
          loadingMore={loadingReviews}
          reviewsPage={reviewsPage}
          deleting={deleting}
          confirmId={confirmId}
          selectedContent={selectedContent}
          onSetConfirmId={setConfirmId}
          onDelete={remove}
          onLoadMore={loadMore}
        />

      </div>

      <AdminToast toast={toast} />
    </>
  );
};

export default AdminReviewsPage;