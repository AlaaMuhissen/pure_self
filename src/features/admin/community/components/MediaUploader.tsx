/**
 * MediaUploader.tsx — admin/community/components
 *
 * Uploads images and PDFs to the private community bucket (one request per
 * file), shows them in order, and lets the admin reorder or remove them.
 * Removing a file here takes effect when the post is saved.
 */

import React, { useRef, useState } from 'react';
import shared from '../../shared/admin.module.css';
import styles from '../adminCommunity.module.css';
import { uploadFile, type PostInput } from '../../../community/api';
import { errMsg, formatBytes } from '../../../community/format';
import { useTokenCall } from '../../../community/hooks/useTokenCall';

export type EditorMedia = PostInput['media'][number] & { url: string; key: string };

const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,application/pdf';
const MAX_FILES = 12;
const MAX_BYTES = 25 * 1024 * 1024;

interface Props {
  value: EditorMedia[];
  onChange: (next: EditorMedia[]) => void;
  onError: (msg: string) => void;
  onBusyChange: (busy: boolean) => void;
}

const MediaUploader: React.FC<Props> = ({ value, onChange, onError, onBusyChange }) => {
  const call = useTokenCall();
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<string[]>([]);
  const [drag, setDrag] = useState(false);
  // Keep the latest list for uploads that finish after other edits
  const latest = useRef(value);
  latest.current = value;

  const addFiles = async (files: FileList | File[]) => {
    const list = Array.from(files);
    const room = MAX_FILES - latest.current.length - uploading.length;
    if (list.length > room) onError(`الحد الأقصى ${MAX_FILES} ملفًا للمنشور.`);
    const accepted = list.slice(0, Math.max(0, room)).filter(f => {
      if (!ACCEPT.split(',').includes(f.type)) { onError(`${f.name}: نوع غير مدعوم.`); return false; }
      if (f.size > MAX_BYTES) { onError(`${f.name}: أكبر من 25 ميغابايت.`); return false; }
      return true;
    });
    if (accepted.length === 0) return;

    setUploading(u => [...u, ...accepted.map(f => f.name)]);
    onBusyChange(true);
    for (const f of accepted) {
      try {
        const up = await call(t => uploadFile(t, f));
        latest.current = [...latest.current, { ...up, key: up.storage_path }];
        onChange(latest.current);
      } catch (e) {
        onError(`${f.name}: ${errMsg(e)}`);
      } finally {
        setUploading(u => { const i = u.indexOf(f.name); return i < 0 ? u : [...u.slice(0, i), ...u.slice(i + 1)]; });
      }
    }
    onBusyChange(false);
  };

  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div>
      <div
        className={`${styles.dropzone} ${drag ? styles.dropzoneOn : ''}`}
        onDragOver={e => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={e => { e.preventDefault(); setDrag(false); void addFiles(e.dataTransfer.files); }}
      >
        <span>اسحبي الصور أو ملفات PDF هنا، أو</span>
        <button type="button" className={shared.btnEdit} onClick={() => input.current?.click()}
          disabled={value.length + uploading.length >= MAX_FILES}>
          اختاري ملفات
        </button>
        <input ref={input} type="file" accept={ACCEPT} multiple hidden
          onChange={e => { if (e.target.files) void addFiles(e.target.files); e.target.value = ''; }} />
        <div className={shared.hint}>حتى {MAX_FILES} ملفًا، 25 ميغابايت لكل ملف. الملفات خاصة بالمشتركات فقط.</div>
      </div>

      {(value.length > 0 || uploading.length > 0) && (
        <div className={styles.mediaList}>
          {value.map((m, i) => (
            <div key={m.key} className={styles.mediaItem}>
              {m.kind === 'image' ? (
                <img src={m.url} alt="" className={styles.mediaThumb} />
              ) : (
                <div className={`${styles.mediaThumb} ${styles.mediaPdf}`}>PDF</div>
              )}
              <div className={styles.mediaInfo}>
                <div className={styles.rowName}>{m.file_name || (m.kind === 'image' ? 'صورة' : 'ملف')}</div>
                <div className={shared.hint}><span dir="ltr">{formatBytes(m.size_bytes)}</span></div>
              </div>
              <div className={styles.mediaBtns}>
                <button type="button" className={styles.iconBtn} onClick={() => move(i, -1)} disabled={i === 0} aria-label="تقديم">↑</button>
                <button type="button" className={styles.iconBtn} onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label="تأخير">↓</button>
                <button type="button" className={styles.iconBtn} onClick={() => onChange(value.filter(x => x.key !== m.key))} aria-label="إزالة">×</button>
              </div>
            </div>
          ))}
          {uploading.map((name, i) => (
            <div key={`up-${i}`} className={styles.mediaItem}>
              <div className={styles.mediaThumb}><span className={shared.spinnerDark} /></div>
              <div className={styles.mediaInfo}>
                <div className={styles.rowName}>{name}</div>
                <div className={shared.hint}>جارٍ الرفع...</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MediaUploader;
