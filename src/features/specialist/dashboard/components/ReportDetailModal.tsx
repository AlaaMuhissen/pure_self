/**
 * ReportDetailModal.tsx — features/specialist/dashboard/components
 *
 * Centred modal showing full details of a single report.
 * Supports inline edit mode (toggle summary + recs textareas).
 *
 * All state lives in useDashboard — this is purely presentational.
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import shared from '../../shared/styles/specialist.module.css';
import styles from '../dashboard.module.css';

interface ReportData {
  id: string;
  report_date: string;
  summary: string;
  recommendations: string | null;
}

interface Props {
  open: boolean;
  report: ReportData | null;
  loading: boolean;
  editMode: boolean;
  editSummary: string;
  editRecs: string;
  saving: boolean;
  onClose: () => void;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onEditSummaryChange: (v: string) => void;
  onEditRecsChange: (v: string) => void;
  onSave: () => void;
}

const ReportDetailModal: React.FC<Props> = ({
  open, report, loading, editMode,
  editSummary, editRecs, saving,
  onClose, onStartEdit, onCancelEdit,
  onEditSummaryChange, onEditRecsChange, onSave,
}) => (
  <AnimatePresence>
    {open && (
      <motion.div
        className={styles.modalBackdrop}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          className={styles.modal}
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className={styles.modalHeader}>
            <div>
              <div className={styles.modalTitle}>تفاصيل التقرير</div>
              {report && (
                <div className={styles.modalDate}>
                  {new Date(report.report_date).toLocaleString('ar-SA')}
                </div>
              )}
            </div>
            <button className={shared.drawerClose} onClick={onClose}>✕</button>
          </div>

          {/* Body */}
          {loading ? (
            <div style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[100, 80, 140].map((h, i) => (
                <div key={i} className={shared.skeleton} style={{ height: h, borderRadius: 16, animationDelay: `${i * 0.1}s` }} />
              ))}
            </div>
          ) : report ? (
            <div className={styles.modalBody}>
              {/* Summary block */}
              <div className={styles.detailBlock}>
                <div className={styles.detailBlockHead}>
                  <div className={styles.detailBlockTitle}><span>📝</span> الملخص</div>
                  {!editMode ? (
                    <button className={shared.btnEdit} onClick={onStartEdit}>تعديل</button>
                  ) : (
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className={shared.btnCancel} onClick={onCancelEdit}>إلغاء</button>
                      <button
                        className={styles.confirmEditBtn}
                        onClick={onSave}
                        disabled={saving || !editSummary.trim()}
                      >
                        {saving ? <><span className={shared.spinner} /><span>حفظ</span></> : 'حفظ'}
                      </button>
                    </div>
                  )}
                </div>
                {!editMode
                  ? <div className={styles.detailText}>{report.summary}</div>
                  : <textarea
                      className={shared.textarea}
                      style={{ minHeight: 110 }}
                      value={editSummary}
                      onChange={e => onEditSummaryChange(e.target.value)}
                      placeholder="ملخص التقرير..."
                    />
                }
              </div>

              {/* Recommendations block */}
              <div className={styles.detailBlock}>
                <div className={styles.detailBlockHead}>
                  <div className={styles.detailBlockTitle}><span>💡</span> التوصيات</div>
                </div>
                {!editMode
                  ? <div className={styles.detailText}>{report.recommendations ?? '—'}</div>
                  : <textarea
                      className={shared.textarea}
                      style={{ minHeight: 80 }}
                      value={editRecs}
                      onChange={e => onEditRecsChange(e.target.value)}
                      placeholder="توصيات (اختياري)..."
                    />
                }
              </div>
            </div>
          ) : null}
        </motion.div>
      </motion.div>
    )}
  </AnimatePresence>
);

export default ReportDetailModal;