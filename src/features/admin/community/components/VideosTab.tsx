/**
 * VideosTab.tsx — admin/community/components
 *
 * Video library management: list with processing status and real counts,
 * add/edit videos, categories, and accounts that look shared.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import shared from '../../shared/admin.module.css';
import styles from '../adminCommunity.module.css';
import {
  deleteCategory,
  fetchAdminVideos,
  fetchCategories,
  fetchSharingSignals,
  fetchVideoConfig,
  saveCategory,
  type AdminVideo,
  type SharingSignal,
  type VideoCategory,
} from '../../../community/api';
import { POST_STATUS_META, VIDEO_STATUS_META, errMsg, formatDate, formatDuration } from '../../../community/format';
import { useTokenCall } from '../../../community/hooks/useTokenCall';
import { useToast } from '../../dashboard/hooks/useToast';
import Modal from './Modal';
import VideoEditor from './VideoEditor';

const CategoriesModal: React.FC<{ onClose: () => void; onChanged: () => void }> = ({ onClose, onChanged }) => {
  const call = useTokenCall();
  const { showToast } = useToast();
  const [items, setItems] = useState<VideoCategory[]>([]);
  const [name, setName] = useState('');

  const load = useCallback(() => call(fetchCategories).then(setItems).catch(e => showToast(errMsg(e), false)), [call, showToast]);
  useEffect(() => { void load(); }, [load]);

  const run = async (fn: () => Promise<void>, msg: string) => {
    try { await fn(); showToast(msg, true); await load(); onChanged(); } catch (e) { showToast(errMsg(e), false); }
  };

  return (
    <Modal title="تصنيفات الفيديو" onClose={onClose}>
      <div className={styles.form}>
        {items.map((c, i) => (
          <div key={c.id} className={styles.grantRow}>
            <span>{c.name} <span className={shared.hint}>({c.video_count})</span></span>
            <span style={{ display: 'flex', gap: 4 }}>
              <button className={styles.iconBtn} disabled={i === 0} aria-label="تقديم"
                onClick={() => void run(async () => {
                  const prev = items[i - 1];
                  await call(t => saveCategory(t, c.name, i - 1, c.id));
                  await call(t => saveCategory(t, prev.name, i, prev.id));
                }, '✓ تم الترتيب')}>↑</button>
              <button className={styles.iconBtn} aria-label="إعادة تسمية"
                onClick={() => { const n = window.prompt('الاسم الجديد', c.name); if (n && n.trim()) void run(() => call(t => saveCategory(t, n.trim(), c.position, c.id)), '✓ تم الحفظ'); }}>✎</button>
              <button className={styles.iconBtn} aria-label="حذف"
                onClick={() => { if (window.confirm(`حذف التصنيف «${c.name}»؟ تبقى الفيديوهات بدون تصنيف.`)) void run(() => call(t => deleteCategory(t, c.id)), '✓ تم الحذف'); }}>×</button>
            </span>
          </div>
        ))}
        <form className={styles.inlineForm} onSubmit={e => { e.preventDefault(); if (name.trim()) void run(async () => { await call(t => saveCategory(t, name.trim(), items.length)); setName(''); }, '✓ تمت الإضافة'); }}>
          <input className={shared.input} value={name} maxLength={80} onChange={e => setName(e.target.value)} placeholder="تصنيف جديد" aria-label="تصنيف جديد" />
          <button className={shared.btnPrimary} type="submit" disabled={!name.trim()}>إضافة</button>
        </form>
      </div>
    </Modal>
  );
};

const VideosTab: React.FC<{ onOpenMember: (id: string) => void; isAdmin: boolean }> = ({ onOpenMember, isAdmin }) => {
  const call = useTokenCall();
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [items, setItems] = useState<AdminVideo[]>([]);
  const [total, setTotal] = useState(0);
  const [sharing, setSharing] = useState<SharingSignal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null | undefined>(undefined);
  const [cats, setCats] = useState(false);
  const reqId = useRef(0);

  useEffect(() => {
    call(fetchVideoConfig).then(c => setConfigured(c.configured)).catch(() => setConfigured(null));
  }, [call]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q.trim()), 350);
    return () => clearTimeout(t);
  }, [q]);

  const load = useCallback(async (offset: number) => {
    const id = ++reqId.current;
    setLoading(true);
    setError(null);
    try {
      const [res, s] = await Promise.all([
        call(t => fetchAdminVideos(t, { q: debouncedQ, offset })),
        // Sharing signals are admin-only
        offset === 0 && isAdmin ? call(fetchSharingSignals) : Promise.resolve(null),
      ]);
      if (id !== reqId.current) return;
      setTotal(res.total);
      setItems(prev => (offset === 0 ? res.items : [...prev, ...res.items]));
      if (s) setSharing(s);
    } catch (e) {
      if (id === reqId.current) setError(errMsg(e));
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, [call, debouncedQ, isAdmin]);

  useEffect(() => { void load(0); }, [load]);

  const reload = useCallback(() => { void load(0); }, [load]);

  return (
    <>
      {configured === false && (
        <div className={shared.errorBanner}>
          ⚠️ لم يتم ربط Bunny Stream بعد. أضيفي BUNNY_STREAM_LIBRARY_ID و BUNNY_STREAM_API_KEY و BUNNY_STREAM_TOKEN_KEY
          إلى إعدادات الخادم (التفاصيل في README الخاص بالـ backend).
        </div>
      )}

      <div className={styles.toolbar}>
        <input className={`${shared.input} ${styles.search}`} type="search" value={q} onChange={e => setQ(e.target.value)}
          placeholder="ابحثي بالعنوان..." aria-label="بحث في الفيديوهات" />
        {isAdmin && <button className={shared.btnOutline} onClick={() => setCats(true)}>التصنيفات</button>}
        <button className={shared.btnPrimary} onClick={() => setEditing(null)} disabled={configured === false}>+ فيديو جديد</button>
      </div>

      {error && <div className={shared.errorBanner}>⚠️ {error}</div>}

      {loading && items.length === 0 ? (
        <div className={shared.skeleton} style={{ height: 180 }} />
      ) : items.length === 0 ? (
        <div className={`${shared.sectionCard} ${styles.empty}`}>{debouncedQ ? 'لا توجد نتائج.' : 'لا توجد فيديوهات بعد.'}</div>
      ) : (
        <div className={styles.list}>
          {items.map(v => {
            const vs = VIDEO_STATUS_META[v.video_status];
            const ps = POST_STATUS_META[v.status];
            return (
              <button key={v.id} className={`${styles.row} ${v.can_edit === false ? styles.rowReadOnly : ''}`}
                onClick={() => (v.can_edit === false
                  ? (v.video_status === 'ready' && window.open(`/community/videos/${v.id}`, '_blank'))
                  : setEditing(v.id))}
                title={v.can_edit === false ? 'فيديو لمختصة أخرى: يُفتح للعرض فقط' : undefined}>
                {v.cover_url ? <img className={styles.videoThumb} src={v.cover_url} alt="" /> : <div className={`${styles.videoThumb} ${styles.mediaPdf}`}>▶</div>}
                <div className={styles.rowMain}>
                  <div className={styles.rowName}>{v.pinned && '📌 '}{v.title}</div>
                  <div className={styles.rowExcerpt}>
                    {v.author_name ? `${v.author_name} · ` : ''}
                    {v.category_name ? `${v.category_name} · ` : ''}
                    {v.duration_seconds ? <span dir="ltr">{formatDuration(v.duration_seconds)}</span> : null}
                    {v.video_status === 'processing' && v.encode_progress ? ` · ${v.encode_progress}%` : ''}
                  </div>
                  <div className={styles.rowStats}>
                    {v.status === 'published' && v.video_status === 'ready'
                      ? `${v.view_count} مشاهدة · ${v.completions} أكملن · ${v.like_count} إعجاب · ${v.comment_count} تعليق`
                      : v.status === 'scheduled' ? `مجدول ${formatDate(v.publish_at)}` : `أُضيف ${formatDate(v.created_at)}`}
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-end' }}>
                  <span className={`${styles.chip} ${styles[`chip_${vs.tone}`]}`}>{vs.label}</span>
                  <span className={`${styles.chip} ${styles[`chip_${ps.tone}`]}`}>{ps.label}</span>
                </div>
              </button>
            );
          })}
          {items.length < total && (
            <div className={styles.loadMore}>
              <button className={shared.btnOutline} onClick={() => void load(items.length)} disabled={loading}>عرض المزيد</button>
            </div>
          )}
        </div>
      )}

      {isAdmin && <section className={shared.sectionCard} style={{ marginTop: 18 }}>
        <div className={shared.sectionTitle}>حسابات قد تكون مشتركة</div>
        <div className={shared.hint} style={{ marginBottom: 8 }}>
          آخر 30 يومًا: حسابات شاهدت من 4 عناوين IP أو أكثر، أو توقف تشغيلها 3 مرات بسبب جهاز آخر.
        </div>
        {sharing.length === 0 ? (
          <div className={shared.hint}>لا توجد مؤشرات حاليًا.</div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead><tr><th>العضوة</th><th>عناوين IP</th><th>أجهزة</th><th>توقفت بسبب جهاز آخر</th><th>آخر مشاهدة</th><th></th></tr></thead>
              <tbody>
                {sharing.map(s => (
                  <tr key={s.user_id}>
                    <td>{s.name ?? s.email}</td><td>{s.ips}</td><td>{s.devices}</td><td>{s.replaced}</td>
                    <td>{formatDate(s.last_play)}</td>
                    <td>{s.member_id && <button className={styles.linkBtn} style={{ color: '#860f23' }} onClick={() => onOpenMember(s.member_id!)}>الملف</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>}

      <AnimatePresence>
        {editing !== undefined && (
          <VideoEditor key={editing ?? 'new'} videoId={editing} onClose={() => setEditing(undefined)} onSaved={reload} />
        )}
        {cats && <CategoriesModal onClose={() => setCats(false)} onChanged={reload} />}
      </AnimatePresence>
    </>
  );
};

export default VideosTab;
