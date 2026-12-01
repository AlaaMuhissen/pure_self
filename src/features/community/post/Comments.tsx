/**
 * Comments.tsx — features/community/post
 *
 * Comment threads under a post: one level of replies, likes, edit (first
 * 15 minutes), delete and report. Removed comments that still have replies
 * show as a short placeholder so the thread keeps its meaning.
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  deleteComment,
  editComment,
  fetchComments,
  likeComment,
  pinComment,
  postComment,
  reportComment,
  type CommentThread,
  type CommunityComment,
} from '../api';
import { errMsg, timeAgo } from '../format';
import { useTokenCall } from '../hooks/useTokenCall';
import styles from '../feed/feed.module.css';

const MAX = 2000;

const Composer: React.FC<{
  placeholder: string;
  initial?: string;
  submitLabel: string;
  autoFocus?: boolean;
  onSubmit: (body: string) => Promise<void>;
  onCancel?: () => void;
}> = ({ placeholder, initial = '', submitLabel, autoFocus, onSubmit, onCancel }) => {
  const [body, setBody] = useState(initial);
  const [busy, setBusy] = useState(false);
  const len = body.trim().length;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!len || len > MAX) return;
    setBusy(true);
    try {
      await onSubmit(body.trim());
      setBody('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className={styles.composer} onSubmit={submit}>
      <textarea
        value={body}
        onChange={e => setBody(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        autoFocus={autoFocus}
        onKeyDown={e => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) void submit(e as unknown as React.FormEvent);
        }}
      />
      <div className={styles.composerRow}>
        <span className={`${styles.counter} ${len > MAX ? styles.counterOver : ''}`}>{len}/{MAX}</span>
        <div style={{ display: 'flex', gap: 6 }}>
          {onCancel && <button type="button" className={styles.btnSoft} onClick={onCancel}>إلغاء</button>}
          <button type="submit" className={styles.btnMain} disabled={busy || !len || len > MAX}>
            {busy && <span className={styles.spinner} />} {submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
};

interface ItemProps {
  c: CommunityComment;
  canInteract: boolean;
  onReply?: () => void;
  onChanged: () => void;
  onError: (m: string) => void;
}

const CommentItem: React.FC<ItemProps> = ({ c, canInteract, onReply, onChanged, onError }) => {
  const call = useTokenCall();
  const [editing, setEditing] = useState(false);
  const [liked, setLiked] = useState(c.liked_by_me);
  const [likes, setLikes] = useState(c.like_count);
  const [reported, setReported] = useState(c.reported_by_me);
  const removed = c.status !== 'visible';

  useEffect(() => { setLiked(c.liked_by_me); setLikes(c.like_count); setReported(c.reported_by_me); }, [c]);

  const run = async (fn: () => Promise<unknown>) => {
    try { await fn(); } catch (e) { onError(errMsg(e)); }
  };

  const toggleLike = () => run(async () => {
    const next = !liked;
    setLiked(next); setLikes(n => n + (next ? 1 : -1));
    try {
      const r = await call(t => likeComment(t, c.id, next));
      setLiked(r.liked); setLikes(r.like_count);
    } catch (e) {
      setLiked(!next); setLikes(n => n + (next ? -1 : 1));
      throw e;
    }
  });

  const remove = () => {
    if (!window.confirm('حذف هذا التعليق؟')) return;
    void run(async () => { await call(t => deleteComment(t, c.id)); onChanged(); });
  };

  const report = () => {
    const reason = window.prompt('سبب الإبلاغ (اختياري):');
    if (reason === null) return;
    void run(async () => { await call(t => reportComment(t, c.id, reason.trim() || null)); setReported(true); });
  };

  return (
    <div className={styles.comment}>
      {c.author.image ? (
        <img className={styles.cAvatar} src={c.author.image} alt="" />
      ) : (
        <div className={`${styles.cAvatar} ${c.author.is_admin ? styles.cAvatarAdmin : ''}`} aria-hidden>
          {c.author.name.charAt(0)}
        </div>
      )}
      <div className={styles.cMain}>
        <div className={styles.cHead}>
          <span className={styles.cName}>{c.author.name}</span>
          {c.author.is_admin && <span className={styles.adminTag}>فريق أنا</span>}
          {c.author.is_specialist && <span className={`${styles.adminTag} ${styles.specialistTag}`}>مختصة</span>}
          {c.pinned && !removed && <span className={styles.pinTag}>📌 مثبّت</span>}
          <time dateTime={c.created_at}>{timeAgo(c.created_at)}</time>
          {c.edited_at && !removed && <span>(معدّل)</span>}
          {removed && c.body !== null && <span>({c.status === 'hidden' ? 'مخفي' : 'محذوف'})</span>}
        </div>

        {editing ? (
          <div className={styles.editBox}>
            <Composer
              initial={c.body ?? ''}
              placeholder="عدّلي تعليقكِ"
              submitLabel="حفظ"
              autoFocus
              onCancel={() => setEditing(false)}
              onSubmit={async body => {
                try {
                  await call(t => editComment(t, c.id, body));
                  setEditing(false);
                  onChanged();
                } catch (e) { onError(errMsg(e)); throw e; }
              }}
            />
          </div>
        ) : c.body === null ? (
          <p className={`${styles.cBody} ${styles.cRemoved}`}>
            {c.status === 'hidden' ? 'أخفت الإدارة هذا التعليق.' : 'تم حذف هذا التعليق.'}
          </p>
        ) : (
          <p className={`${styles.cBody} ${removed ? styles.cRemoved : ''}`}>{c.body}</p>
        )}

        {!removed && !editing && (
          <div className={styles.cActions}>
            <button className={`${styles.cAction} ${liked ? styles.liked : ''}`} onClick={() => void toggleLike()}
              disabled={!canInteract} aria-pressed={liked}>
              {liked ? '♥' : '♡'} {likes > 0 ? likes : ''}
            </button>
            {onReply && canInteract && <button className={styles.cAction} onClick={onReply}>ردّ</button>}
            {c.can_pin && (
              <button className={styles.cAction}
                onClick={() => void run(async () => { await call(t => pinComment(t, c.id, !c.pinned)); onChanged(); })}>
                {c.pinned ? 'إلغاء التثبيت' : 'تثبيت'}
              </button>
            )}
            {c.can_edit && <button className={styles.cAction} onClick={() => setEditing(true)}>تعديل</button>}
            {c.can_delete && <button className={styles.cAction} onClick={remove}>حذف</button>}
            {!c.author.is_me && (
              <button className={styles.cAction} onClick={report} disabled={reported}>
                {reported ? 'تم الإبلاغ' : 'إبلاغ'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

interface Props {
  postId: string;
  canInteract: boolean;
  commentsEnabled: boolean;
  isAdmin: boolean;
  onCountChange?: (delta: number) => void;
}

const Comments: React.FC<Props> = ({ postId, canInteract, commentsEnabled, isAdmin, onCountChange }) => {
  const call = useTokenCall();
  const [threads, setThreads] = useState<CommentThread[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const page = await call(t => fetchComments(t, postId, 0));
      setThreads(page.items);
      setTotal(page.total_threads);
      setHasMore(page.has_more);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, [call, postId]);

  useEffect(() => { void load(); }, [load]);

  const more = async () => {
    try {
      const page = await call(t => fetchComments(t, postId, threads.length));
      setThreads(prev => [...prev, ...page.items]);
      setHasMore(page.has_more);
    } catch (e) {
      setError(errMsg(e));
    }
  };

  const add = async (body: string, parentId?: string) => {
    try {
      await call(t => postComment(t, postId, body, parentId));
      setReplyTo(null);
      onCountChange?.(1);
      await load();
    } catch (e) {
      setError(errMsg(e));
      throw e;
    }
  };

  const canWrite = canInteract && (commentsEnabled || isAdmin);

  return (
    <section className={styles.comments} id="comments" aria-label="التعليقات">
      <h2 className={styles.commentsTitle}>التعليقات {total > 0 ? `(${total})` : ''}</h2>

      {error && <div className={styles.error} role="alert" style={{ marginBottom: 12 }}>{error}</div>}

      {!commentsEnabled && <div className={styles.notice}>التعليقات مغلقة على هذا المنشور.</div>}
      {commentsEnabled && !canInteract && (
        <div className={styles.notice}>التعليق متاح للعضوات ذوات الاشتراك الفعّال.</div>
      )}
      {canWrite && <Composer placeholder="اكتبي تعليقًا..." submitLabel="نشر" onSubmit={b => add(b)} />}

      {loading ? (
        <div className={styles.skeleton} style={{ height: 60 }} />
      ) : threads.length === 0 ? (
        commentsEnabled && <p className={styles.lockedSub}>لا توجد تعليقات بعد.</p>
      ) : (
        threads.map(t => (
          <div key={t.id} className={`${styles.thread} ${t.pinned && t.status === 'visible' ? styles.threadPinned : ''}`}>
            <CommentItem c={t} canInteract={canWrite} onReply={() => setReplyTo(t.id)}
              onChanged={() => void load()} onError={setError} />
            {(t.replies.length > 0 || replyTo === t.id) && (
              <div className={styles.replies}>
                {t.replies.map(r => (
                  <CommentItem key={r.id} c={r} canInteract={canWrite} onReply={() => setReplyTo(t.id)}
                    onChanged={() => void load()} onError={setError} />
                ))}
                {replyTo === t.id && (
                  <Composer placeholder={`ردّ على ${t.author.name}`} submitLabel="ردّ" autoFocus
                    onCancel={() => setReplyTo(null)} onSubmit={b => add(b, t.id)} />
                )}
              </div>
            )}
          </div>
        ))
      )}

      {hasMore && (
        <div className={styles.moreWrap}>
          <button className={styles.btnSoft} onClick={() => void more()}>تعليقات أخرى</button>
        </div>
      )}
    </section>
  );
};

export default Comments;
