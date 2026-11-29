/**
 * PostEditor.tsx — admin/community/components
 *
 * Create or edit a post or announcement: title, formatted body, images and
 * PDFs, and how it goes out (draft, publish now, schedule). The API makes
 * the final call on status: a past schedule time publishes immediately and
 * a future "publish" time becomes a schedule.
 */

import React, { useEffect, useMemo, useState } from 'react';
import shared from '../../shared/admin.module.css';
import styles from '../adminCommunity.module.css';
import {
  deletePost,
  fetchAdminPost,
  savePost,
  type AdminPost,
  type PostInput,
  type PostStatus,
} from '../../../community/api';
import { errMsg, formatDateTime } from '../../../community/format';
import { useTokenCall } from '../../../community/hooks/useTokenCall';
import { useToast } from '../../dashboard/hooks/useToast';
import Modal from './Modal';
import RichTextEditor from './RichTextEditor';
import MediaUploader, { type EditorMedia } from './MediaUploader';

type Mode = 'draft' | 'now' | 'schedule';

/** datetime-local value in the admin's local time. */
function toLocalInput(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function inOneHour(): string {
  const d = new Date(Date.now() + 3600_000);
  d.setMinutes(0, 0, 0);
  return toLocalInput(d);
}

interface Props {
  postId: string | null; // null = new post
  onClose: () => void;
  onSaved: () => void;
}

const PostEditor: React.FC<Props> = ({ postId, onClose, onSaved }) => {
  const call = useTokenCall();
  const { showToast } = useToast();

  const [loaded, setLoaded] = useState<AdminPost | null>(null);
  const [loading, setLoading] = useState(Boolean(postId));
  const [type, setType] = useState<'post' | 'announcement'>('post');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [media, setMedia] = useState<EditorMedia[]>([]);
  const [mode, setMode] = useState<Mode>('now');
  const [scheduleAt, setScheduleAt] = useState(inOneHour());
  const [pinned, setPinned] = useState(false);
  const [commentsEnabled, setCommentsEnabled] = useState(true);
  const [notify, setNotify] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!postId) return;
    call(t => fetchAdminPost(t, postId))
      .then(p => {
        setLoaded(p);
        setType(p.type === 'announcement' ? 'announcement' : 'post');
        setTitle(p.title);
        setBody(p.body ?? '');
        setMedia((p.media ?? []).map(m => ({
          storage_path: m.storage_path ?? '',
          kind: m.kind,
          file_name: m.file_name,
          mime_type: m.mime_type,
          size_bytes: m.size_bytes,
          url: m.url,
          key: m.storage_path ?? m.id,
        })));
        setPinned(p.pinned);
        setCommentsEnabled(p.comments_enabled);
        setNotify(p.notify_on_publish);
        if (p.status === 'scheduled' && p.publish_at) {
          setMode('schedule');
          setScheduleAt(toLocalInput(new Date(p.publish_at)));
        } else if (p.status === 'draft') {
          setMode('draft');
        } else {
          setMode('now');
        }
      })
      .catch(e => setError(errMsg(e)))
      .finally(() => setLoading(false));
  }, [call, postId]);

  const isPublished = loaded?.status === 'published';
  const isArchived = loaded?.status === 'archived';
  const isVideo = loaded?.type === 'video';

  const scheduleDate = useMemo(() => new Date(scheduleAt), [scheduleAt]);
  const scheduleInPast = mode === 'schedule' && !(scheduleDate.getTime() > Date.now());

  const save = async (override?: PostStatus) => {
    setError(null);
    if (!title.trim()) { setError('اكتبي عنوانًا للمنشور.'); return; }
    if (mode === 'schedule' && Number.isNaN(scheduleDate.getTime())) { setError('حددي وقت النشر.'); return; }

    let status: PostStatus;
    let publishAt: string | null;
    if (override) {
      status = override;
      publishAt = loaded?.publish_at ?? null;
    } else if (mode === 'draft') {
      status = 'draft';
      publishAt = null;
    } else if (mode === 'schedule') {
      status = 'scheduled';
      publishAt = scheduleDate.toISOString();
    } else {
      status = 'published';
      // Editing a published post keeps its original publish time
      publishAt = isPublished ? loaded?.publish_at ?? null : null;
    }

    const input: PostInput = {
      type,
      title: title.trim(),
      body,
      status,
      publish_at: publishAt,
      pinned,
      comments_enabled: commentsEnabled,
      notify_on_publish: notify,
      media: media.map(({ storage_path, kind, file_name, mime_type, size_bytes }) => ({
        storage_path, kind, file_name, mime_type, size_bytes,
      })),
    };

    setSaving(true);
    try {
      const saved = await call(t => savePost(t, input, postId ?? undefined));
      showToast(
        saved.status === 'published' ? (isPublished ? '✓ تم حفظ التعديلات' : '✓ تم النشر')
          : saved.status === 'scheduled' ? `✓ سيُنشر في ${formatDateTime(saved.publish_at)}`
          : saved.status === 'archived' ? '✓ تمت الأرشفة'
          : '✓ تم حفظ المسودة',
        true,
      );
      onSaved();
      onClose();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!postId) return;
    setSaving(true);
    try {
      await call(t => deletePost(t, postId));
      showToast('✓ تم حذف المنشور', true);
      onSaved();
      onClose();
    } catch (e) {
      setError(errMsg(e));
      setSaving(false);
    }
  };

  const primaryLabel =
    mode === 'draft' ? 'حفظ كمسودة' : mode === 'schedule' ? 'جدولة النشر' : isPublished ? 'حفظ التعديلات' : 'نشر الآن';

  return (
    <Modal title={postId ? 'تعديل المنشور' : 'منشور جديد'} onClose={onClose} className={styles.editorModal}>
      {loading ? (
        <div className={shared.skeleton} style={{ height: 300 }} />
      ) : (
        <div className={styles.form}>
          {error && <div className={shared.errorBanner} role="alert">⚠️ {error}</div>}

          {!isVideo && (
            <div className={styles.segmented} role="radiogroup" aria-label="نوع المنشور">
              {([['post', 'منشور'], ['announcement', 'إعلان']] as const).map(([v, l]) => (
                <button key={v} type="button" role="radio" aria-checked={type === v}
                  className={`${styles.segment} ${type === v ? styles.segmentOn : ''}`} onClick={() => setType(v)}>
                  {l}
                </button>
              ))}
            </div>
          )}

          <div>
            <label className={shared.label} htmlFor="post-title">العنوان</label>
            <input id="post-title" className={shared.input} maxLength={200} value={title}
              onChange={e => setTitle(e.target.value)} placeholder="عنوان واضح وقصير" />
          </div>

          <div>
            <span className={shared.label}>النص</span>
            <RichTextEditor value={body} onChange={setBody} placeholder="اكتبي المنشور هنا..." />
          </div>

          <div>
            <span className={shared.label}>صور وملفات</span>
            <MediaUploader value={media} onChange={setMedia} onError={m => setError(m)} onBusyChange={setUploading} />
          </div>

          <div className={styles.optionsBox}>
            <label className={styles.check}>
              <input type="checkbox" checked={pinned} onChange={e => setPinned(e.target.checked)} />
              تثبيت في أعلى الصفحة
            </label>
            <label className={styles.check}>
              <input type="checkbox" checked={commentsEnabled} onChange={e => setCommentsEnabled(e.target.checked)} />
              السماح بالتعليقات
            </label>
            {!isPublished && (
              <label className={styles.check}>
                <input type="checkbox" checked={notify} onChange={e => setNotify(e.target.checked)} />
                إرسال تنبيه للعضوات عند النشر
              </label>
            )}
          </div>

          {!isPublished && !isArchived && (
            <div>
              <span className={shared.label}>النشر</span>
              <div className={styles.segmented} role="radiogroup" aria-label="طريقة النشر">
                {([['now', 'الآن'], ['schedule', 'جدولة'], ['draft', 'مسودة']] as const).map(([v, l]) => (
                  <button key={v} type="button" role="radio" aria-checked={mode === v}
                    className={`${styles.segment} ${mode === v ? styles.segmentOn : ''}`} onClick={() => setMode(v)}>
                    {l}
                  </button>
                ))}
              </div>
              {mode === 'schedule' && (
                <div style={{ marginTop: 10 }}>
                  <input className={shared.input} type="datetime-local" value={scheduleAt}
                    min={toLocalInput(new Date())} onChange={e => setScheduleAt(e.target.value)}
                    aria-label="وقت النشر" />
                  <div className={shared.hint}>
                    {scheduleInPast ? 'هذا الوقت مضى، سيُنشر المنشور فورًا.' : 'يُنشر تلقائيًا في هذا الوقت (بتوقيت جهازكِ).'}
                  </div>
                </div>
              )}
            </div>
          )}

          {isPublished && loaded?.publish_at && (
            <div className={shared.hint}>نُشر في {formatDateTime(loaded.publish_at)}. التعديل لا يغيّر تاريخ النشر.</div>
          )}

          <div className={styles.formFooter}>
            {isArchived ? (
              <button className={shared.btnPrimary} disabled={saving || uploading} onClick={() => void save('published')}>
                إعادة النشر
              </button>
            ) : (
              <button className={shared.btnPrimary} disabled={saving || uploading} onClick={() => void save()}>
                {saving ? <span className={shared.spinner} /> : null}
                {uploading ? 'انتظري انتهاء الرفع...' : primaryLabel}
              </button>
            )}
            <button className={shared.btnOutline} onClick={onClose} disabled={saving}>إلغاء</button>
            {postId && !isArchived && !isVideo && (
              <button className={shared.btnOutline} disabled={saving} onClick={() => void save('archived')}>أرشفة</button>
            )}
            {postId && !isVideo && (
              confirmDelete ? (
                <button className={shared.btnDanger} disabled={saving} onClick={() => void remove()}>تأكيد الحذف النهائي</button>
              ) : (
                <button className={shared.btnDelete} disabled={saving} onClick={() => setConfirmDelete(true)}>حذف</button>
              )
            )}
          </div>
        </div>
      )}
    </Modal>
  );
};

export default PostEditor;
