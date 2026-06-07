import React from 'react';
import type { AdminPayload } from '../../../../../types';
import styles from '../../AdminDashboard.module.css';

interface Props {
  item: AdminPayload;
  onChange: (patch: Partial<AdminPayload>) => void;
  onPdfChange?: (file: File | null) => void;
}

// ─────────────────────────────────────────
// Shared: PDF upload + preview/body textareas
// ─────────────────────────────────────────

const PdfAndBodyFields: React.FC<Props & { bodyLabel: string }> = ({
  item, onChange, onPdfChange, bodyLabel,
}) => (
  <>
    <div className={`${styles.field} ${styles.colSpan2}`}>
      <label className={styles.label}>ملف PDF</label>
      <input
        className={styles.input}
        type="file"
        accept="application/pdf"
        onChange={e => onPdfChange?.(e.target.files?.[0] ?? null)}
      />
    </div>
    <div className={`${styles.field} ${styles.colSpan2}`}>
      <label className={styles.label}>نص المعاينة</label>
      <textarea
        className={styles.textarea}
        style={{ minHeight: 80 }}
        value={item.preview_body ?? ''}
        onChange={e => onChange({ preview_body: e.target.value })}
        placeholder="جزء يُعرض قبل الاشتراك..."
      />
    </div>
    <div className={`${styles.field} ${styles.colSpan2}`}>
      <label className={styles.label}>{bodyLabel}</label>
      <textarea
        className={styles.textarea}
        style={{ minHeight: 120 }}
        value={item.content_body ?? ''}
        onChange={e => onChange({ content_body: e.target.value })}
        placeholder="المحتوى الكامل..."
      />
    </div>
  </>
);

// ─────────────────────────────────────────
// Video
// ─────────────────────────────────────────

export const VideoFields: React.FC<Props> = ({ item, onChange }) => (
  <>
    <div className={`${styles.field} ${styles.colSpan2}`}>
      <label className={styles.label}>رابط الفيديو *</label>
      <input
        required
        className={styles.input}
        value={item.video_url ?? ''}
        onChange={e => onChange({ video_url: e.target.value })}
        placeholder="https://..."
      />
    </div>
    <div className={styles.field}>
      <label className={styles.label}>المدة (ثانية)</label>
      <input
        type="number" min={0}
        className={styles.input}
        value={item.video_seconds ?? ''}
        onChange={e => onChange({ video_seconds: e.target.value ? Number(e.target.value) : undefined })}
        placeholder="1200"
      />
    </div>
    <div className={styles.field}>
      <label className={styles.label}>المزوّد</label>
      <select
        className={styles.select}
        value={item.provider ?? ''}
        onChange={e => onChange({ provider: e.target.value || undefined })}
      >
        <option value="">بدون</option>
        <option value="vimeo">Vimeo</option>
        <option value="youtube">YouTube</option>
        <option value="file">Direct file</option>
      </select>
    </div>
  </>
);

// ─────────────────────────────────────────
// Article
// ─────────────────────────────────────────

export const ArticleFields: React.FC<Props> = ({ item, onChange, onPdfChange }) => (
  <>
    <div className={styles.field}>
      <label className={styles.label}>مدة القراءة (دقائق) *</label>
      <input
        required type="number" min={1}
        className={styles.input}
        value={item.reading_minutes ?? ''}
        onChange={e => onChange({ reading_minutes: e.target.value ? Number(e.target.value) : undefined })}
        placeholder="6"
      />
    </div>
    <div className={styles.field}>
      <label className={styles.label}>الكاتب</label>
      <input
        className={styles.input}
        value={item.author ?? ''}
        onChange={e => onChange({ author: e.target.value || undefined })}
        placeholder="اسم الكاتب"
      />
    </div>
    <div className={`${styles.field} ${styles.colSpan2}`}>
      <label className={styles.label}>رابط المصدر</label>
      <input
        className={styles.input}
        value={item.source_url ?? ''}
        onChange={e => onChange({ source_url: e.target.value || undefined })}
        placeholder="https://..."
      />
    </div>
    <PdfAndBodyFields item={item} onChange={onChange} onPdfChange={onPdfChange} bodyLabel="نص المقال الكامل" />
  </>
);

// ─────────────────────────────────────────
// Book
// ─────────────────────────────────────────

export const BookFields: React.FC<Props> = ({ item, onChange, onPdfChange }) => (
  <>
    <div className={styles.field}>
      <label className={styles.label}>عدد الصفحات</label>
      <input
        type="number" min={1}
        className={styles.input}
        value={item.pages ?? ''}
        onChange={e => onChange({ pages: e.target.value ? Number(e.target.value) : null })}
      />
    </div>
    <div className={styles.field}>
      <label className={styles.label}>ISBN</label>
      <input
        className={styles.input}
        value={item.isbn ?? ''}
        onChange={e => onChange({ isbn: e.target.value || null })}
      />
    </div>
    <PdfAndBodyFields item={item} onChange={onChange} onPdfChange={onPdfChange} bodyLabel="محتوى الكتاب" />
  </>
);

// ─────────────────────────────────────────
// Session
// ─────────────────────────────────────────

export const SessionFields: React.FC<Omit<Props, 'onPdfChange'>> = ({ item, onChange }) => (
  <>
    <div className={styles.field}>
      <label className={styles.label}>مدة الجلسة (دقيقة) *</label>
      <input
        required type="number" min={15}
        className={styles.input}
        value={item.session_minutes ?? 60}
        onChange={e => onChange({ session_minutes: Number(e.target.value) })}
      />
    </div>
    <div className={styles.field}>
      <label className={styles.label}>نوع اللقاء *</label>
      <select
        className={styles.select}
        value={item.meeting_type ?? 'zoom'}
        onChange={e => onChange({ meeting_type: e.target.value as 'zoom' | 'in_person' | null })}
      >
        <option value="zoom">Zoom</option>
        <option value="in_person">حضوري</option>
      </select>
    </div>
    <div className={`${styles.field} ${styles.colSpan2}`}>
      <label className={styles.label}>Therapist ID</label>
      <input
        className={styles.input}
        value={item.therapist_id ?? ''}
        onChange={e => onChange({ therapist_id: e.target.value || undefined })}
        placeholder="uuid (اختياري)"
      />
      <p className={styles.hint}>اتركيه فارغاً إذا لم تُعيّني مختصة بعد.</p>
    </div>
  </>
);