/**
 * VideoLibrary.tsx — features/community/videos
 *
 * The member video library: categories, search, newest first, 24 at a
 * time. Also exports the "continue watching" row for the community page.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { fetchContinueWatching, fetchLibrary, type LibraryItem, type LibraryVideo } from '../api';
import { errMsg } from '../format';
import { useTokenCall } from '../hooks/useTokenCall';
import VideoCard from './VideoCard';
import feed from '../feed/feed.module.css';
import styles from './videos.module.css';

export const ContinueWatching: React.FC = () => {
  const call = useTokenCall();
  const [items, setItems] = useState<LibraryVideo[]>([]);

  useEffect(() => {
    call(fetchContinueWatching).then(setItems).catch(() => setItems([]));
  }, [call]);

  if (items.length === 0) return null;
  return (
    <section className={styles.continue} aria-label="تابعي المشاهدة">
      <h2 className={styles.continueTitle}>تابعي المشاهدة</h2>
      <div className={styles.row}>
        {items.map(v => <VideoCard key={v.id} video={v} live />)}
      </div>
    </section>
  );
};

const VideoLibrary: React.FC = () => {
  const call = useTokenCall();
  const [category, setCategory] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const reqId = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q.trim()), 350);
    return () => clearTimeout(t);
  }, [q]);

  const load = useCallback(async (offset: number) => {
    const id = ++reqId.current;
    setLoading(true);
    setError(null);
    try {
      const page = await call(t => fetchLibrary(t, { category_id: category, q: debouncedQ, offset }));
      if (id !== reqId.current) return;
      setCategories(page.categories);
      setItems(prev => (offset === 0 ? page.items : [...prev, ...page.items]));
      setHasMore(page.has_more);
    } catch (e) {
      if (id === reqId.current) setError(errMsg(e));
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, [call, category, debouncedQ]);

  useEffect(() => { void load(0); }, [load]);

  return (
    <section className={styles.library} aria-label="مكتبة الفيديوهات">
      <div className={styles.libTools}>
        <input className={styles.search} type="search" value={q} onChange={e => setQ(e.target.value)}
          placeholder="ابحثي عن فيديو..." aria-label="بحث في الفيديوهات" />
      </div>

      {categories.length > 0 && (
        <div className={styles.cats} role="tablist" aria-label="التصنيفات">
          {[{ id: null, name: 'الكل' }, ...categories].map(c => (
            <button key={c.id ?? 'all'} role="tab" aria-selected={category === c.id}
              className={`${feed.chipBtn} ${category === c.id ? feed.chipBtnActive : ''}`}
              onClick={() => setCategory(c.id)}>
              {c.name}
            </button>
          ))}
        </div>
      )}

      {error && <div className={feed.error} role="alert">{error}</div>}

      {loading && items.length === 0 ? (
        <div className={styles.grid}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className={styles.card}>
              <div className={feed.skeleton} style={{ aspectRatio: '16 / 9', borderRadius: 0 }} />
              <div className={styles.cardBody}><div className={feed.skeleton} style={{ height: 14, width: '70%' }} /></div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className={feed.empty}>
          {debouncedQ ? 'لا توجد فيديوهات بهذا الاسم.' : 'لم تُضف فيديوهات بعد. ستظهر هنا فور نشرها.'}
        </div>
      ) : (
        <>
          <div className={styles.grid}>
            {items.map(v => <VideoCard key={v.id} video={v} live />)}
          </div>
          {hasMore && (
            <div className={feed.moreWrap}>
              <button className={feed.btnSoft} onClick={() => void load(items.length)} disabled={loading}>
                {loading && <span className={feed.spinner} />} المزيد
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
};

export default VideoLibrary;
