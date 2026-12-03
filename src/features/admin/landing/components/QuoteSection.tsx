/**
 * QuoteSection.tsx — features/landing/components
 *
 * The editable hero quote section.
 * Shows a textarea for the quote text, an input for the author,
 * a live preview of how it will look on the landing page,
 * and a save button that's only enabled when there are unsaved changes.
 *
 * All state and API logic lives in useQuote — this component
 * is purely presentational.
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import shared from '../../shared/admin.module.css';
import styles from '../landing.module.css';

interface Props {
  quoteText: string;
  quoteAuthor: string;
  updatedAt?: string;
  loading: boolean;
  saving: boolean;
  isDirty: boolean;
  onTextChange: (v: string) => void;
  onAuthorChange: (v: string) => void;
  onSave: () => void;
}

const QuoteSection: React.FC<Props> = ({
  quoteText, quoteAuthor, updatedAt,
  loading, saving, isDirty,
  onTextChange, onAuthorChange, onSave,
}) => (
  <div className={shared.sectionCard}>
    <div className={shared.sectionTitle}><span>❝</span> الاقتباس الرئيسي</div>
    <p className={shared.sectionSubtitle}>يظهر في البطاقة الكبيرة أعلى الصفحة الرئيسية</p>

    {/* Unsaved changes warning */}
    <AnimatePresence>
      {isDirty && (
        <motion.div
          className={shared.dirtyBar}
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
        >
          ⚠️ لديكِ تغييرات غير محفوظة
        </motion.div>
      )}
    </AnimatePresence>

    {loading ? (
      // Skeleton while loading
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className={shared.skeleton} style={{ width: '100%', height: 100, borderRadius: 13 }} />
        <div className={shared.skeleton} style={{ width: '40%', height: 44, borderRadius: 13 }} />
      </div>
    ) : (
      <>
        {/* Quote text */}
        <label className={shared.label}>نص الاقتباس *</label>
        <textarea
          className={shared.textarea}
          style={{ fontFamily: "'Amiri', serif", fontSize: '1.05rem' }}
          placeholder="أجمل رحلة هي التي تخوضينها للداخل..."
          value={quoteText}
          maxLength={500}
          onChange={e => onTextChange(e.target.value)}
        />
        <div className={`${shared.charCount} ${quoteText.length > 420 ? shared.warn : ''}`}>
          {quoteText.length} / 500
        </div>

        {/* Author */}
        <div style={{ marginTop: 14 }}>
          <label className={shared.label}>التوقيع / المصدر</label>
          <input
            className={shared.input}
            placeholder="Lubna Space"
            value={quoteAuthor}
            onChange={e => onAuthorChange(e.target.value)}
          />
        </div>

        {/* Live preview */}
        <div className={styles.quotePreview}>
          <span className={styles.quoteMark}>"</span>
          <p className={styles.quoteText}>{quoteText || 'نص الاقتباس سيظهر هنا...'}</p>
          <div className={styles.quoteDivider} />
          <p className={styles.quoteAuthor}>{quoteAuthor || 'Lubna Space'}</p>
          <span className={styles.quoteMarkEnd}>"</span>
        </div>

        {/* Save */}
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            className={shared.btnPrimary}
            onClick={onSave}
            disabled={saving || !isDirty}
          >
            {saving
              ? <><span className={shared.spinner} /><span>جاري الحفظ...</span></>
              : <><span>💾</span><span>حفظ الاقتباس</span></>}
          </button>
        </div>

        {/* Last updated timestamp */}
        {updatedAt && (
          <p style={{ fontSize: '0.68rem', color: '#d8b9af', marginTop: 10, textAlign: 'left' }}>
            آخر تعديل: {new Date(updatedAt).toLocaleString('ar-SA')}
          </p>
        )}
      </>
    )}
  </div>
);

export default QuoteSection;