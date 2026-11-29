/**
 * VideoEditor.tsx — admin/community/components
 *
 * Add or edit a video. The file goes straight from this browser to Bunny
 * Stream over TUS (resumable: a dropped connection continues where it
 * stopped), using a signature made on our server. After the upload, Bunny
 * processes the video; members only see it once it is ready, whatever its
 * publish setting.
 */

import React, { useEffect, useRef, useState } from 'react';
import * as tus from 'tus-js-client';
import shared from '../../shared/admin.module.css';
import styles from '../adminCommunity.module.css';
import {
  createVideo,
  deleteVideo,
  fetchAdminVideo,
  fetchCategories,
  retryVideoUpload,
  syncVideo,
  updateVideo,
  uploadFile,
  type AdminVideo,
  type PostStatus,
  type UploadCredentials,
  type VideoCategory,
  type VideoInput,
} from '../../../community/api';
import { VIDEO_STATUS_META, errMsg, formatBytes, formatDateTime, formatDuration } from '../../../community/format';
import { useTokenCall } from '../../../community/hooks/useTokenCall';
import { useToast } from '../../dashboard/hooks/useToast';
import Modal from './Modal';
import RichTextEditor from './RichTextEditor';

type Mode = 'draft' | 'now' | 'schedule';
type Phase = 'edit' | 'uploading' | 'processing';

const MAX_VIDEO_BYTES = 5 * 1024 * 1024 * 1024;

function toLocalInput(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

interface Props {
  videoId: string | null;
  onClose: () => void;
  onSaved: () => void;
}

const VideoEditor: React.FC<Props> = ({ videoId, onClose, onSaved }) => {
  const call = useTokenCall();
  const { showToast } = useToast();

  const [loaded, setLoaded] = useState<AdminVideo | null>(null);
  const [categories, setCategories] = useState<VideoCategory[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [cover, setCover] = useState<{ path: string; url: string } | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<Mode>('now');
  const [scheduleAt, setScheduleAt] = useState(toLocalInput(new Date(Date.now() + 3600_000)));
  const [pinned, setPinned] = useState(false);
  const [commentsEnabled, setCommentsEnabled] = useState(true);
  const [notify, setNotify] = useState(true);

  const [phase, setPhase] = useState<Phase>('edit');
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [coverBusy, setCoverBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const uploadRef = useRef<tus.Upload | null>(null);
  const currentId = useRef<string | null>(videoId);
  // Set once a new video exists on the server, so a retry after a failed
  // upload updates that video instead of creating a second one.
  const [createdId, setCreatedId] = useState<string | null>(null);
  const effectiveId = videoId ?? createdId;

  useEffect(() => {
    call(fetchCategories).then(setCategories).catch(() => setCategories([]));
    if (!videoId) return;
    call(t => fetchAdminVideo(t, videoId))
      .then(v => {
        setLoaded(v);
        setTitle(v.title);
        setBody(v.body ?? '');
        setCategoryId(v.category_id ?? '');
        setCover(v.cover_path && v.cover_url ? { path: v.cover_path, url: v.cover_url } : null);
        setPinned(v.pinned);
        setCommentsEnabled(v.comments_enabled);
        setNotify(v.notify_on_publish);
        if (v.status === 'scheduled' && v.publish_at) {
          setMode('schedule');
          setScheduleAt(toLocalInput(new Date(v.publish_at)));
        } else setMode(v.status === 'draft' ? 'draft' : 'now');
        if (v.video_status === 'processing') setPhase('processing');
      })
      .catch(e => setError(errMsg(e)));
  }, [call, videoId]);

  // Warn before leaving while a file is uploading
  useEffect(() => {
    if (phase !== 'uploading') return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [phase]);

  // While processing, re-check every 10 seconds
  useEffect(() => {
    if (phase !== 'processing' || !currentId.current) return;
    const id = currentId.current;
    const t = window.setInterval(async () => {
      try {
        const v = await call(tk => syncVideo(tk, id));
        setLoaded(v);
        if (v.video_status === 'ready' || v.video_status === 'failed') {
          setPhase('edit');
          onSaved();
          showToast(v.video_status === 'ready' ? '✓ الفيديو جاهز' : 'فشلت معالجة الفيديو', v.video_status === 'ready');
        }
      } catch { /* keep trying */ }
    }, 10_000);
    return () => window.clearInterval(t);
  }, [phase, call, onSaved, showToast]);

  useEffect(() => () => { void uploadRef.current?.abort(); }, []);

  const pickCover = async (f: File) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) { setError('الغلاف يجب أن يكون صورة JPG أو PNG أو WebP.'); return; }
    setCoverBusy(true);
    try {
      const up = await call(t => uploadFile(t, f));
      setCover({ path: up.storage_path, url: up.url });
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setCoverBusy(false);
    }
  };

  const pickVideo = (f: File | undefined) => {
    if (!f) return;
    if (!f.type.startsWith('video/')) { setError('اختاري ملف فيديو.'); return; }
    if (f.size > MAX_VIDEO_BYTES) { setError('الملف أكبر من 5 غيغابايت.'); return; }
    setError(null);
    setFile(f);
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, '').slice(0, 200));
  };

  const runUpload = (f: File, creds: UploadCredentials) =>
    new Promise<void>((resolve, reject) => {
      const upload = new tus.Upload(f, {
        endpoint: creds.endpoint,
        retryDelays: [0, 3000, 5000, 10000, 20000, 60000],
        chunkSize: 50 * 1024 * 1024,
        headers: {
          AuthorizationSignature: creds.signature,
          AuthorizationExpire: String(creds.expire),
          VideoId: creds.video_id,
          LibraryId: creds.library_id,
        },
        metadata: { filetype: f.type, title },
        onProgress: (sent, total) => setProgress(total ? sent / total : 0),
        onSuccess: () => resolve(),
        onError: err => reject(err),
      });
      uploadRef.current = upload;
      // Resume an interrupted upload of the same file
      void upload.findPreviousUploads().then(prev => {
        if (prev.length) upload.resumeFromPreviousUpload(prev[0]);
        upload.start();
      });
    });

  const input = (): VideoInput | null => {
    if (!title.trim()) { setError('اكتبي عنوانًا للفيديو.'); return null; }
    let status: PostStatus = 'published';
    let publishAt: string | null = loaded?.status === 'published' ? loaded.publish_at : null;
    if (mode === 'draft') { status = 'draft'; publishAt = null; }
    if (mode === 'schedule') {
      const d = new Date(scheduleAt);
      if (Number.isNaN(d.getTime())) { setError('حددي وقت النشر.'); return null; }
      status = 'scheduled';
      publishAt = d.toISOString();
    }
    return {
      title: title.trim(),
      body,
      status,
      publish_at: publishAt,
      pinned,
      comments_enabled: commentsEnabled,
      notify_on_publish: notify,
      category_id: categoryId || null,
      cover_path: cover?.path ?? null,
    };
  };

  const save = async () => {
    setError(null);
    const data = input();
    if (!data) return;
    if (!effectiveId && !file) { setError('اختاري ملف الفيديو.'); return; }
    setBusy(true);
    try {
      let creds: UploadCredentials | null = null;
      if (!effectiveId) {
        const res = await call(t => createVideo(t, data));
        currentId.current = res.video_id;
        setCreatedId(res.video_id);
        creds = res.upload;
      } else {
        const id = effectiveId;
        const v = await call(t => updateVideo(t, id, data));
        setLoaded(v);
        if (file && (v.video_status === 'failed' || v.video_status === 'uploading')) {
          creds = await call(t => retryVideoUpload(t, id));
        }
      }
      onSaved();
      if (creds && file) {
        setPhase('uploading');
        setProgress(0);
        await runUpload(file, creds);
        setPhase('processing');
        showToast('✓ تم رفع الفيديو، جارٍ المعالجة', true);
      } else {
        showToast('✓ تم الحفظ', true);
        onClose();
      }
    } catch (e) {
      setPhase('edit');
      setError(e instanceof Error && e.message.includes('tus') ? 'انقطع رفع الملف. اضغطي حفظ للمحاولة مرة أخرى.' : errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!effectiveId) return;
    const id = effectiveId;
    setBusy(true);
    try {
      await call(t => deleteVideo(t, id));
      showToast('✓ تم حذف الفيديو', true);
      onSaved();
      onClose();
    } catch (e) {
      setError(errMsg(e));
      setBusy(false);
    }
  };

  const close = () => {
    if (phase === 'uploading' && !window.confirm('الرفع لم ينتهِ. إغلاق النافذة يوقف الرفع. هل تريدين الإغلاق؟')) return;
    void uploadRef.current?.abort();
    onClose();
  };

  const status = loaded?.video_status;
  const canReupload = !effectiveId || !status || status === 'failed' || status === 'uploading';

  return (
    <Modal title={videoId ? 'تعديل الفيديو' : 'فيديو جديد'} onClose={close} className={styles.editorModal}>
      <div className={styles.form}>
        {error && <div className={shared.errorBanner} role="alert">⚠️ {error}</div>}

        {phase === 'uploading' && (
          <div className={styles.preview} role="status">
            جارٍ رفع الفيديو: {Math.round(progress * 100)}%
            <div className={styles.bar}><span style={{ width: `${progress * 100}%` }} /></div>
            لا تغلقي هذه النافذة حتى ينتهي الرفع.
          </div>
        )}
        {phase === 'processing' && (
          <div className={styles.preview} role="status">
            تم الرفع. Bunny يعالج الفيديو الآن{loaded?.encode_progress ? ` (${loaded.encode_progress}%)` : ''}.
            يمكنكِ إغلاق النافذة؛ سيظهر للعضوات تلقائيًا عندما يصبح جاهزًا.
          </div>
        )}

        {loaded && (
          <div className={styles.modHead}>
            <span className={`${styles.chip} ${styles[`chip_${VIDEO_STATUS_META[loaded.video_status].tone}`]}`}>
              {VIDEO_STATUS_META[loaded.video_status].label}
            </span>
            {loaded.duration_seconds ? <span className={shared.hint} dir="ltr">{formatDuration(loaded.duration_seconds)}</span> : null}
            <span className={shared.hint}>أُضيف {formatDateTime(loaded.created_at)}</span>
          </div>
        )}

        {canReupload && phase === 'edit' && (
          <div>
            <span className={shared.label}>{videoId ? 'إعادة رفع الملف' : 'ملف الفيديو'}</span>
            <label className={styles.dropzone} style={{ cursor: 'pointer' }}>
              {file ? (
                <span>{file.name} · <span dir="ltr">{formatBytes(file.size)}</span></span>
              ) : (
                <span>اختاري ملف فيديو (MP4 أو MOV)، حتى 5 غيغابايت</span>
              )}
              <input type="file" accept="video/*" hidden onChange={e => pickVideo(e.target.files?.[0])} />
            </label>
          </div>
        )}

        <div>
          <label className={shared.label} htmlFor="v-title">العنوان</label>
          <input id="v-title" className={shared.input} maxLength={200} value={title} onChange={e => setTitle(e.target.value)} />
        </div>

        <div>
          <span className={shared.label}>الوصف</span>
          <RichTextEditor value={body} onChange={setBody} placeholder="عن ماذا يتحدث الفيديو؟" />
        </div>

        <div className={styles.grid2}>
          <div>
            <label className={shared.label} htmlFor="v-cat">التصنيف</label>
            <select id="v-cat" className={shared.select} value={categoryId} onChange={e => setCategoryId(e.target.value)}>
              <option value="">بدون تصنيف</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <span className={shared.label}>صورة الغلاف (اختيارية)</span>
            <div className={styles.coverRow}>
              {cover ? <img src={cover.url} alt="" className={styles.coverPreview} /> : <div className={`${styles.coverPreview} ${styles.mediaPdf}`}>بدون</div>}
              <label className={shared.btnEdit} style={{ cursor: 'pointer' }}>
                {coverBusy ? <span className={shared.spinnerDark} /> : cover ? 'تغيير' : 'اختيار صورة'}
                <input type="file" accept="image/jpeg,image/png,image/webp" hidden
                  onChange={e => { const f = e.target.files?.[0]; if (f) void pickCover(f); e.target.value = ''; }} />
              </label>
              {cover && <button type="button" className={shared.btnDelete} onClick={() => setCover(null)}>إزالة</button>}
            </div>
          </div>
        </div>

        <div className={styles.optionsBox}>
          <label className={styles.check}><input type="checkbox" checked={pinned} onChange={e => setPinned(e.target.checked)} />تثبيت في أعلى الصفحة</label>
          <label className={styles.check}><input type="checkbox" checked={commentsEnabled} onChange={e => setCommentsEnabled(e.target.checked)} />السماح بالتعليقات</label>
          {loaded?.status !== 'published' && (
            <label className={styles.check}><input type="checkbox" checked={notify} onChange={e => setNotify(e.target.checked)} />إرسال تنبيه للعضوات عند النشر</label>
          )}
        </div>

        {loaded?.status !== 'published' && (
          <div>
            <span className={shared.label}>النشر</span>
            <div className={styles.segmented} role="radiogroup">
              {([['now', 'عند الجاهزية'], ['schedule', 'جدولة'], ['draft', 'مسودة']] as const).map(([v, l]) => (
                <button key={v} type="button" role="radio" aria-checked={mode === v}
                  className={`${styles.segment} ${mode === v ? styles.segmentOn : ''}`} onClick={() => setMode(v)}>{l}</button>
              ))}
            </div>
            {mode === 'schedule' && (
              <input className={shared.input} style={{ marginTop: 10 }} type="datetime-local" value={scheduleAt}
                onChange={e => setScheduleAt(e.target.value)} aria-label="وقت النشر" />
            )}
            <div className={shared.hint}>
              {mode === 'now' ? 'يظهر للعضوات فور انتهاء المعالجة.' : mode === 'schedule' ? 'يظهر في هذا الوقت إذا كانت المعالجة قد انتهت.' : 'لا يظهر للعضوات.'}
            </div>
          </div>
        )}

        {loaded && loaded.status === 'published' && (
          <div className={shared.hint}>
            {loaded.view_count} مشاهدة · {loaded.completions} أكملن الفيديو · {loaded.like_count} إعجاب · {loaded.comment_count} تعليق
          </div>
        )}

        <div className={styles.formFooter}>
          <button className={shared.btnPrimary} disabled={busy || phase !== 'edit' || coverBusy} onClick={() => void save()}>
            {busy ? <span className={shared.spinner} /> : null}
            {!effectiveId ? 'رفع الفيديو' : file && canReupload ? 'حفظ وإعادة الرفع' : 'حفظ'}
          </button>
          <button className={shared.btnOutline} onClick={close}>{phase === 'processing' ? 'إغلاق' : 'إلغاء'}</button>
          {effectiveId && phase === 'edit' && (
            confirmDelete
              ? <button className={shared.btnDanger} disabled={busy} onClick={() => void remove()}>تأكيد الحذف النهائي</button>
              : <button className={shared.btnDelete} onClick={() => setConfirmDelete(true)}>حذف</button>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default VideoEditor;
