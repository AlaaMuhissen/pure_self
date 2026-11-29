/**
 * ContentTab.tsx — admin/community/components
 *
 * Posts and announcements: filter by status, search by title, open the
 * editor. Shows real like, comment and view counts per post.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import shared from '../../shared/admin.module.css';
import styles from '../adminCommunity.module.css';
import { fetchAdminPosts, type AdminPost, type PostStatus } from '../../../community/api';
import { POST_STATUS_META, POST_TYPE_LABEL, errMsg, formatDateTime } from '../../../community/format';
import { useTokenCall } from '../../../community/hooks/useTokenCall';
import PostEditor from './PostEditor';

const FILTERS: { id: 'all' | PostStatus; label: string }[] = [
  { id: 'all', label: 'الكل' },
  { id: 'published', label: 'منشورة' },
  { id: 'scheduled', label: 'مجدولة' },
  { id: 'draft', label: 'مسودات' },
  { id: 'archived', label: 'مؤرشفة' },
];

const ContentTab: React.FC<{ onChanged: () => void; isAdmin: boolean }> = ({ onChanged }) => {
  const call = useTokenCall();
  const [filter, setFilter] = useState<'all' | PostStatus>('all');
  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [items, setItems] = useState<AdminPost[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null | undefined>(undefined); // undefined = closed, null = new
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
      const res = await call(t => fetchAdminPosts(t, { status: filter, type: 'text', q: debouncedQ, offset }));
      if (id !== reqId.current) return;
      setTotal(res.total);
      setItems(prev => (offset === 0 ? res.items : [...prev, ...res.items]));
    } catch (e) {
      if (id === reqId.current) setError(errMsg(e));
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, [call, filter, debouncedQ]);

  useEffect(() => { void load(0); }, [load]);

  return (
    <>
      <div className={styles.toolbar}>
        <input className={`${shared.input} ${styles.search}`} type="search" value={q}
          onChange={e => setQ(e.target.value)} placeholder="ابحثي بالعنوان..." aria-label="بحث في المنشورات" />
        <button className={shared.btnPrimary} onClick={() => setEditing(null)}>+ منشور جديد</button>
      </div>

      <div className={styles.filters} role="tablist" aria-label="حالة المنشور">
        {FILTERS.map(f => (
          <button key={f.id} role="tab" aria-selected={filter === f.id}
            className={`${styles.filter} ${filter === f.id ? styles.filterActive : ''}`} onClick={() => setFilter(f.id)}>
            {f.label}{filter === f.id && !loading && <span className={styles.filterCount}>({total})</span>}
          </button>
        ))}
      </div>

      {error && <div className={shared.errorBanner}>⚠️ {error}</div>}

      {loading && items.length === 0 ? (
        <div className={styles.list}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className={styles.row}><div className={shared.skeleton} style={{ height: 40, width: '100%' }} /></div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className={`${shared.sectionCard} ${styles.empty}`}>
          {debouncedQ ? 'لا توجد نتائج.' : filter === 'all' ? 'لا توجد منشورات بعد. ابدئي بأول منشور.' : 'لا توجد منشورات في هذه القائمة.'}
        </div>
      ) : (
        <>
          <div className={styles.list}>
            {items.map(p => {
              const meta = POST_STATUS_META[p.status];
              return (
                <button key={p.id} className={`${styles.row} ${p.can_edit === false ? styles.rowReadOnly : ''}`}
                  onClick={() => (p.can_edit === false ? window.open(`/community/posts/${p.id}`, '_blank') : setEditing(p.id))}
                  title={p.can_edit === false ? 'منشور لمختصة أخرى: يُفتح للعرض فقط' : undefined}>
                  <div className={styles.rowMain}>
                    <div className={styles.rowName}>
                      {p.pinned && '📌 '}{p.type !== 'post' && `${POST_TYPE_LABEL[p.type]}: `}{p.title}
                    </div>
                    <div className={styles.rowExcerpt}>
                      {p.author_name ? `${p.author_name} · ` : ''}{p.excerpt || 'بدون نص'}
                    </div>
                    <div className={styles.rowStats}>
                      {p.status === 'scheduled' && `يُنشر ${formatDateTime(p.publish_at)}`}
                      {p.status === 'published' && <>
                        {formatDateTime(p.publish_at)} · {p.view_count} مشاهدة · {p.like_count} إعجاب · {p.comment_count} تعليق
                      </>}
                      {p.status === 'draft' && `آخر تعديل ${formatDateTime(p.updated_at)}`}
                      {p.status === 'archived' && `${p.view_count} مشاهدة`}
                    </div>
                  </div>
                  <span className={`${styles.chip} ${styles[`chip_${meta.tone}`]}`}>{meta.label}</span>
                </button>
              );
            })}
          </div>
          {items.length < total && (
            <div className={styles.loadMore}>
              <button className={shared.btnOutline} onClick={() => void load(items.length)} disabled={loading}>عرض المزيد</button>
            </div>
          )}
        </>
      )}

      <AnimatePresence>
        {editing !== undefined && (
          <PostEditor
            key={editing ?? 'new'}
            postId={editing}
            onClose={() => setEditing(undefined)}
            onSaved={() => { void load(0); onChanged(); }}
          />
        )}
      </AnimatePresence>
    </>
  );
};

export default ContentTab;
