/**
 * Feed.tsx — features/community/feed
 *
 * The member feed: pinned posts first, then newest, loaded 10 at a time.
 * Locked posts (published after the member's paid time) show title only.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { fetchFeed, type FeedItem, type FeedPost } from '../api';
import { errMsg } from '../format';
import { useTokenCall } from '../hooks/useTokenCall';
import PostCard, { LockedCard } from './PostCard';
import { ActivePill } from '../../../shared/motion/effects';
import styles from './feed.module.css';

type Filter = 'all' | 'announcement';

const Feed: React.FC<{ canInteract: boolean; isAdmin?: boolean }> = ({ canInteract, isAdmin = false }) => {
  const call = useTokenCall();
  const [filter, setFilter] = useState<Filter>('all');
  const [pinned, setPinned] = useState<FeedItem[]>([]);
  const [items, setItems] = useState<FeedItem[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reqId = useRef(0);

  const load = useCallback(async () => {
    const id = ++reqId.current;
    setLoading(true);
    setError(null);
    try {
      const page = await call(t => fetchFeed(t, null, filter));
      if (id !== reqId.current) return;
      setPinned(page.pinned);
      setItems(page.items);
      setCursor(page.next_cursor);
    } catch (e) {
      if (id === reqId.current) setError(errMsg(e));
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, [call, filter]);

  useEffect(() => { void load(); }, [load]);

  const loadMore = async () => {
    if (!cursor) return;
    setLoadingMore(true);
    try {
      const page = await call(t => fetchFeed(t, cursor, filter));
      setItems(prev => [...prev, ...page.items]);
      setCursor(page.next_cursor);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoadingMore(false);
    }
  };

  const patch = (id: string, p: Partial<FeedPost>) => {
    const apply = (list: FeedItem[]) => list.map(x => (x.id === id && !x.locked ? { ...x, ...p } : x));
    setPinned(apply);
    setItems(apply);
  };

  const render = (post: FeedItem) =>
    post.locked ? (
      <LockedCard key={post.id} post={post} />
    ) : (
      <PostCard key={post.id} post={post} canInteract={canInteract} isAdmin={isAdmin}
        onChange={p => patch(post.id, p)} onError={setError} />
    );

  return (
    <section className={styles.feed} aria-label="منشورات المجتمع">
      <div className={styles.feedHead}>
        <h2 className={styles.feedTitle}>المنشورات</h2>
        <div className={styles.chips} role="tablist">
          {([['all', 'الكل'], ['announcement', 'الإعلانات']] as const).map(([id, label]) => (
            <button key={id} role="tab" aria-selected={filter === id}
              className={`${styles.chipBtn} ${filter === id ? styles.chipBtnActive : ''}`}
              onClick={() => setFilter(id)}>
              {filter === id && <ActivePill id="feed-filter-pill" className={styles.chipPill} />}
              <span className={styles.chipLabel}>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {error && <div className={styles.error} role="alert">{error}</div>}

      {loading ? (
        Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className={styles.post}>
            <div className={styles.skeleton} style={{ width: '30%', height: 12 }} />
            <div className={styles.skeleton} style={{ width: '65%', height: 22, marginTop: 12 }} />
            <div className={styles.skeleton} style={{ width: '100%', height: 70, marginTop: 12 }} />
          </div>
        ))
      ) : pinned.length + items.length === 0 ? (
        <div className={styles.empty}>
          {filter === 'all' ? 'لم يُنشر شيء بعد. سيظهر هنا كل جديد من فريق أنا.' : 'لا توجد إعلانات بعد.'}
        </div>
      ) : (
        <>
          {pinned.map(render)}
          {items.map(render)}
          {cursor && (
            <div className={styles.moreWrap}>
              <button className={styles.btnSoft} onClick={() => void loadMore()} disabled={loadingMore}>
                {loadingMore && <span className={styles.spinner} />} منشورات أقدم
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
};

export default Feed;
