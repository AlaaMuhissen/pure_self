/**
 * ContentForm.tsx — features/admin/components
 *
 * Add / edit modal form.
 * Pure presentational — all state lives in useContentForm.
 *
 * Image field behaviour:
 *  - Shows a file picker button + thumbnail preview
 *  - If an image file is selected: shows blob preview
 *  - If editing an existing item: shows the current image_url as preview
 *  - The URL input is removed — users upload files only
 */

import React, { useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { AdminPayload, ContentType } from '../../../../types';
import { VideoFields, ArticleFields, BookFields, SessionFields } from './fields/TypeFields';
import styles from '../AdminDashboard.module.css';

interface Props {
  isOpen:        boolean;
  isEditing:     boolean;
  values:        AdminPayload;
  submitting:    boolean;
  // Image
  imagePreview:  string | null;
  onImageChange: (file: File | null) => void;
  // PDF
  onPdfChange:   (file: File | null) => void;
  // Form
  onChange:      (patch: Partial<AdminPayload>) => void;
  onTypeChange:  (type: ContentType) => void;
  onSubmit:      (e: React.FormEvent) => void;
  onClose:       () => void;
}

const ContentForm: React.FC<Props> = ({
  isOpen, isEditing, values, submitting,
  imagePreview, onImageChange, onPdfChange,
  onChange, onTypeChange, onSubmit, onClose,
}) => {
  const imageInputRef = useRef<HTMLInputElement>(null);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className={styles.modalBackdrop}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className={styles.modal}
            initial={{ opacity: 0, y: 28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0,  scale: 1    }}
            exit={{    opacity: 0, y: 20,  scale: 0.96 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            onClick={e => e.stopPropagation()}
          >
            {/* ── Sticky header ── */}
            <div className={styles.modalHeader}>
              <div className={styles.modalTitle}>
                <span>{isEditing ? '✏️' : '✦'}</span>
                {isEditing ? 'تعديل المحتوى' : 'إضافة مادة تعليمية جديدة'}
              </div>
              <button type="button" className={styles.modalClose} onClick={onClose}>×</button>
            </div>

            {/* ── Form ── */}
            <form onSubmit={onSubmit} className={styles.formGrid}>

              {/* Title */}
              <div className={styles.field}>
                <label className={styles.label}>العنوان *</label>
                <input
                  required
                  className={styles.input}
                  value={values.title ?? ''}
                  onChange={e => onChange({ title: e.target.value })}
                  placeholder="عنوان المحتوى"
                />
              </div>

              {/* Type */}
              <div className={styles.field}>
                <label className={styles.label}>النوع</label>
                <select
                  className={styles.select}
                  value={values.type}
                  onChange={e => onTypeChange(e.target.value as ContentType)}
                >
                  <option value="video">🎬 فيديو</option>
                  <option value="book">📖 كتاب</option>
                  <option value="article">📝 مقال</option>
                  <option value="session">🧘‍♀️ جلسة خاصة</option>
                </select>
              </div>

              {/* Description */}
              <div className={`${styles.field} ${styles.colSpan}`}>
                <label className={styles.label}>الوصف *</label>
                <textarea
                  required
                  className={styles.textarea}
                  value={values.description ?? ''}
                  onChange={e => onChange({ description: e.target.value })}
                  placeholder="وصف مختصر للمحتوى..."
                />
              </div>

              {/* ── Image upload ── */}
              <div className={`${styles.field} ${styles.colSpan}`}>
                <label className={styles.label}>صورة الغلاف</label>

                {/* Hidden file input */}
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  style={{ display: 'none' }}
                  onChange={e => onImageChange(e.target.files?.[0] ?? null)}
                />

                <div className={styles.imageUploadRow}>
                  {/* Preview — shown when there's an existing URL or a new file selected */}
                  {imagePreview ? (
                    <div className={styles.imagePreviewWrap}>
                      <img
                        src={imagePreview}
                        alt="preview"
                        className={styles.imagePreview}
                      />
                      {/* Remove button */}
                      <button
                        type="button"
                        className={styles.imageRemoveBtn}
                        onClick={() => {
                          onImageChange(null);
                          if (imageInputRef.current) imageInputRef.current.value = '';
                        }}
                        title="إزالة الصورة"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    /* Placeholder when no image */
                    <div className={styles.imagePlaceholder}>
                      <span style={{ fontSize: '2rem', opacity: 0.25 }}>🖼</span>
                    </div>
                  )}

                  {/* Pick file button */}
                  <button
                    type="button"
                    className={styles.imagePickBtn}
                    onClick={() => imageInputRef.current?.click()}
                  >
                    <span>📁</span>
                    {imagePreview ? 'تغيير الصورة' : 'رفع صورة'}
                  </button>
                </div>

                <p className={styles.hint}>
                  JPG، PNG، WebP — بحد أقصى 20 ميغابايت
                </p>
              </div>

              {/* Price */}
              <div className={styles.field}>
                <label className={styles.label}>السعر</label>
                <input
                  type="number" min={0} step="0.01"
                  className={styles.input}
                  value={values.price ?? 0}
                  onChange={e => onChange({ price: Number(e.target.value) })}
                  disabled={!!values.is_free}
                />
                {values.is_free && (
                  <p className={styles.hint}>السعر يصبح 0 تلقائياً للمحتوى المجاني</p>
                )}
              </div>

              {/* Currency */}
              <div className={styles.field}>
                <label className={styles.label}>العملة</label>
                <select
                  className={styles.select}
                  value={values.currency ?? 'JD'}
                  onChange={e => onChange({ currency: e.target.value })}
                >
                  <option value="dollar">dollar — ريال</option>
                  <option value="ILS">ILS — شيكل</option>
                  <option value="JD">JD — دينار</option>
                  <option value="USD">USD — دولار</option>
                  <option value="EUR">EUR — يورو</option>
                </select>
              </div>

              {/* Toggles */}
              <div className={`${styles.field} ${styles.colSpan}`}>
                <div className={styles.checkboxRow}>
                  <label className={styles.checkboxLabel}>
                    <input
                      type="checkbox"
                      checked={!!values.is_published}
                      onChange={e => onChange({ is_published: e.target.checked })}
                    />
                    منشور
                  </label>
                  <label className={styles.checkboxLabel}>
                    <input
                      type="checkbox"
                      checked={!!values.is_free}
                      onChange={e => onChange({
                        is_free: e.target.checked,
                        price:   e.target.checked ? 0 : (values.price ?? 0),
                      })}
                    />
                    مجاني
                  </label>
                </div>
              </div>

              {/* Type-specific fields */}
              {values.type === 'video'   && <VideoFields   item={values} onChange={onChange} />}
              {values.type === 'article' && <ArticleFields item={values} onChange={onChange} onPdfChange={onPdfChange} />}
              {values.type === 'session' && <SessionFields item={values} onChange={onChange} />}
              {values.type === 'book'    && <BookFields    item={values} onChange={onChange} onPdfChange={onPdfChange} />}

              {/* Actions */}
              <div className={`${styles.formActions} ${styles.colSpan}`}>
                <button type="submit" className={styles.btnPrimary} disabled={submitting}>
                  {submitting
                    ? <><span className={styles.spinner} /><span>جاري الحفظ...</span></>
                    : <><span>💾</span><span>حفظ البيانات</span></>}
                </button>
                <button type="button" className={styles.btnOutline} onClick={onClose}>
                  تجاهل
                </button>
              </div>

            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default ContentForm;