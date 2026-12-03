/**
 * WhyCardsSection.tsx — features/landing/components
 *
 * Displays the list of "Why Ana?" cards with edit/delete actions,
 * and the add/edit modal form.
 *
 * All state and API logic lives in useWhyCards — this component
 * is purely presentational.
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { WhyCard } from '../../../../types';
import shared from '../../shared/admin.module.css';
import styles from '../landing.module.css';

interface Props {
  cards: WhyCard[];
  loading: boolean;
  deletingId: string | null;
  confirmId: string | null;
  showForm: boolean;
  editCard: WhyCard | null;
  formIcon: string;
  formTitle: string;
  formDesc: string;
  formOrder: string;
  formSaving: boolean;
  onSetConfirmId: (id: string | null) => void;
  onOpenAdd: () => void;
  onOpenEdit: (card: WhyCard) => void;
  onCloseForm: () => void;
  onDeleteCard: (id: string) => void;
  onSaveCard: () => void;
  onFormIconChange: (v: string) => void;
  onFormTitleChange: (v: string) => void;
  onFormDescChange: (v: string) => void;
  onFormOrderChange: (v: string) => void;
}

const WhyCardsSection: React.FC<Props> = ({
  cards, loading, deletingId, confirmId,
  showForm, editCard, formIcon, formTitle, formDesc, formOrder, formSaving,
  onSetConfirmId, onOpenAdd, onOpenEdit, onCloseForm,
  onDeleteCard, onSaveCard,
  onFormIconChange, onFormTitleChange, onFormDescChange, onFormOrderChange,
}) => (
  <>
    {/* ── Section card ── */}
    <div className={shared.sectionCard}>
      {/* Header row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div className={shared.sectionTitle}><span>✦</span> بطاقات "لماذا هذه المساحة؟"</div>
          <p className={shared.sectionSubtitle} style={{ marginBottom: 0 }}>
            البطاقات التي تظهر في قسم الأسباب بالصفحة الرئيسية
          </p>
        </div>
        <button className={shared.btnPrimary} onClick={onOpenAdd}>+ إضافة بطاقة</button>
      </div>

      {/* Card list */}
      <div style={{ marginTop: 16 }}>
        {loading ? (
          // Skeleton rows while loading
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className={styles.whyRow}>
              <div className={shared.skeleton} style={{ width: 52, height: 52, borderRadius: 14, flexShrink: 0, animationDelay: `${i * 0.08}s` }} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div className={shared.skeleton} style={{ width: '40%', height: 14 }} />
                <div className={shared.skeleton} style={{ width: '70%', height: 11 }} />
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <div className={shared.skeleton} style={{ width: 64, height: 32, borderRadius: 10 }} />
                <div className={shared.skeleton} style={{ width: 56, height: 32, borderRadius: 10 }} />
              </div>
            </div>
          ))
        ) : cards.length === 0 ? (
          <div className={styles.whyEmpty}>لا توجد بطاقات — أضيفي أول بطاقة!</div>
        ) : (
          <AnimatePresence mode="popLayout">
            {cards.map((card, i) => (
              <motion.div
                key={card.id}
                className={styles.whyRow}
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: 50 }}
                transition={{ delay: i * 0.04, duration: 0.28 }}
              >
                {/* Icon */}
                <div className={styles.whyIconBox}>{card.icon}</div>

                {/* Info */}
                <div className={styles.whyInfo}>
                  <div className={styles.whyTitle}>{card.title}</div>
                  <div className={styles.whyDesc}>{card.description}</div>
                  <div className={styles.whyOrder}>{card.sort_order}</div>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: 6, flexShrink: 0, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  {confirmId === card.id ? (
                    // Delete confirmation state
                    <>
                      <button
                        className={shared.btnDanger}
                        onClick={() => onDeleteCard(card.id)}
                        disabled={deletingId === card.id}
                      >
                        {deletingId === card.id ? '...' : '🗑 نعم'}
                      </button>
                      <button className={shared.btnOutline} onClick={() => onSetConfirmId(null)}>
                        إلغاء
                      </button>
                    </>
                  ) : (
                    <>
                      <button className={shared.btnEdit} onClick={() => onOpenEdit(card)}>✏️ تعديل</button>
                      <button
                        className={shared.btnDelete}
                        onClick={() => onSetConfirmId(card.id)}
                        disabled={!!deletingId}
                      >
                        🗑 حذف
                      </button>
                    </>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>
    </div>

    {/* ══ Add / Edit Modal ══ */}
    <AnimatePresence>
      {showForm && (
        <motion.div
          className={shared.modalBackdrop}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onCloseForm}
        >
          <motion.div
            className={shared.modal}
            initial={{ opacity: 0, y: 28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0,  scale: 1    }}
            exit={{    opacity: 0, y: 20,  scale: 0.96 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
            onClick={e => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className={shared.modalHeader}>
              <span className={shared.modalTitle}>
                {editCard ? '✏️ تعديل البطاقة' : '✦ إضافة بطاقة جديدة'}
              </span>
              <button className={shared.modalClose} onClick={onCloseForm}>×</button>
            </div>

            {/* Form fields */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

              {/* Icon + order — side by side */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className={shared.label}>الأيقونة (إيموجي) *</label>
                  <input
                    className={shared.input}
                    placeholder="🌿"
                    value={formIcon}
                    onChange={e => onFormIconChange(e.target.value)}
                    style={{ textAlign: 'center', fontSize: '1.4rem' }}
                  />
                </div>
                <div>
                  <label className={shared.label}>الترتيب</label>
                  <input
                    type="number" min={0}
                    className={shared.input}
                    value={formOrder}
                    onChange={e => onFormOrderChange(e.target.value)}
                    style={{ direction: 'ltr', textAlign: 'right' }}
                  />
                </div>
              </div>

              {/* Icon preview circle */}
              {formIcon && (
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <div className={styles.iconPreview}>{formIcon}</div>
                </div>
              )}

              {/* Title */}
              <div>
                <label className={shared.label}>العنوان *</label>
                <input
                  className={shared.input}
                  placeholder="هدوء نفسي"
                  value={formTitle}
                  onChange={e => onFormTitleChange(e.target.value)}
                  maxLength={120}
                />
              </div>

              {/* Description */}
              <div>
                <label className={shared.label}>الوصف *</label>
                <textarea
                  className={shared.textarea}
                  style={{ minHeight: 80, fontFamily: "'Noto Naskh Arabic', serif", fontSize: '0.88rem' }}
                  placeholder="محتوى مخصص لتهدئة العقل..."
                  value={formDesc}
                  onChange={e => onFormDescChange(e.target.value)}
                  maxLength={400}
                />
                <div className={shared.charCount}>{formDesc.length} / 400</div>
              </div>

              {/* Live card preview */}
              {(formIcon || formTitle || formDesc) && (
                <div className={styles.cardPreview}>
                  <p className={styles.cardPreviewLabel}>معاينة</p>
                  {formIcon  && <div style={{ fontSize: '1.8rem', marginBottom: 8 }}>{formIcon}</div>}
                  {formTitle && <div className={styles.cardPreviewTitle}>{formTitle}</div>}
                  {formDesc  && <div className={styles.cardPreviewDesc}>{formDesc}</div>}
                </div>
              )}
            </div>

            {/* Form actions */}
            <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
              <button
                className={shared.btnPrimary}
                style={{ flex: 1 }}
                onClick={onSaveCard}
                disabled={formSaving}
              >
                {formSaving
                  ? <><span className={shared.spinner} /><span>جاري الحفظ...</span></>
                  : <><span>💾</span><span>{editCard ? 'حفظ التعديلات' : 'إضافة البطاقة'}</span></>}
              </button>
              <button className={shared.btnOutline} style={{ flex: 1 }} onClick={onCloseForm}>
                إلغاء
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  </>
);

export default WhyCardsSection;