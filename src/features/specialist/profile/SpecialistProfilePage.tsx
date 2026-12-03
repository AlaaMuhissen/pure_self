/**
 * SpecialistProfilePage.tsx — features/specialist/profile
 *
 * Edit specialist profile: availability, bio, tags, hourly price.
 * Also manages "Why Choose Us" feature cards (add / edit / delete).
 * Pure composition — all logic in useSpecialistProfile.
 *
 * Tree:
 *   SpecialistProfilePage
 *   ├── useSpecialistProfile  — profile CRUD + cards CRUD + toast
 *   ├── Loading skeleton
 *   ├── Header card
 *   ├── Dirty-changes bar
 *   ├── Availability toggle card
 *   ├── Bio textarea card
 *   ├── Tags card
 *   ├── Price card
 *   ├── Save button
 *   ├── Why-cards section
 *   │   ├── Card rows × N
 *   │   └── Add / edit modal
 *   └── Toast notification
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

import { useSpecialistProfile } from './hooks/useSpecialistProfile';

import shared from '../shared/styles/specialist.module.css';
import styles from './profile.module.css';
import { currencyLabel, DEFAULT_CURRENCY } from '../../../lib/currency';

const SpecialistProfilePage: React.FC = () => {
  const p = useSpecialistProfile();

  /* ── Loading skeleton ── */
  if (p.loading) return (
    <div className={styles.root}>
      <div style={{ background: 'rgba(255,255,255,0.92)', borderRadius: 22, border: '1px solid rgba(190, 160, 136, 0.26)', overflow: 'hidden', marginBottom: 22 }}>
        <div style={{ height: 54, background: 'linear-gradient(135deg,rgba(190, 160, 136, 0.36),rgba(190, 160, 136, 0.24))' }} />
        <div style={{ padding: '16px 22px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className={shared.skeleton} style={{ width: 80,  height: 10 }} />
            <div className={shared.skeleton} style={{ width: 200, height: 28 }} />
          </div>
        </div>
      </div>
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} style={{ background: 'rgba(255,255,255,0.92)', borderRadius: 18, border: '1px solid rgba(190, 160, 136, 0.19)', padding: '20px 22px', marginBottom: 14 }}>
          <div className={shared.skeleton} style={{ width: 90, height: 10, marginBottom: 14, animationDelay: `${i * 0.08}s` }} />
          <div className={shared.skeleton} style={{ width: '100%', height: [28, 110, 60, 52][i], borderRadius: 13, animationDelay: `${i * 0.1}s` }} />
        </div>
      ))}
    </div>
  );

  return (
    <div className={styles.root}>

      {/* ── Header ── */}
      <div className={shared.headerCard}>
        <div className={shared.headerCover} />
        <div className={shared.headerBody}>
          <div className={shared.headerEyebrow}>الملف الشخصي</div>
          <h1 className={shared.headerTitle}>🧘‍♀️ بروفايل المختصة</h1>
          <p className={shared.headerSub}>عدّلي بياناتك المهنية وإتاحتك للجلسات</p>
        </div>
      </div>

      {/* Unsaved changes bar */}
      <AnimatePresence>
        {p.dirty && (
          <motion.div className={styles.dirtyBar}
            initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
            <span>⚠️</span><span>لديكِ تغييرات غير محفوظة</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── 1. Availability ── */}
      <motion.div className={styles.card}
        initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
        <div className={styles.toggleRow}>
          <div>
            <div className={styles.toggleName}>قبول الجلسات الجديدة</div>
            <div className={styles.toggleSub}>
              {p.available
                ? 'أنتِ متاحة حالياً لاستقبال طلبات الجلسات'
                : 'أنتِ غير متاحة — لن تظهري للمستخدمات'}
            </div>
            <div className={`${styles.availBadge} ${p.available ? styles.availBadgeOn : styles.availBadgeOff}`}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor', display: 'inline-block' }} />
              {p.available ? 'متاحة الآن' : 'غير متاحة'}
            </div>
          </div>
          <button
            className={`${styles.toggleTrack} ${p.available ? styles.toggleOn : styles.toggleOff}`}
            onClick={() => p.setAvailable(!p.available)}
            aria-label="تبديل الإتاحة"
          >
            <div className={styles.toggleThumb} />
          </button>
        </div>
      </motion.div>

      {/* ── 2. Bio ── */}
      <motion.div className={styles.card}
        initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
        <div className={styles.cardLabel}>✍️ نبذة تعريفية</div>
        <textarea
          className={shared.textarea}
          placeholder="اكتبي نبذة مختصرة عن تخصصك وأسلوبك في العمل..."
          value={p.bio}
          maxLength={600}
          onChange={e => p.setBio(e.target.value)}
        />
        <div className={`${styles.charCount} ${p.bio.length > 500 ? styles.charCountWarn : ''}`}>
          {p.bio.length} / 600 حرف
        </div>
        <p style={{ fontSize: '0.72rem', color: '#c1ac9b', marginTop: 6 }}>
          تظهر للمستخدمات عند اختيار مختصة للجلسة
        </p>
      </motion.div>

      {/* ── 3. Tags ── */}
      <motion.div className={styles.card}
        initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
        <div className={styles.cardLabel}>🏷️ مجالات التخصص</div>
        <div className={styles.tagRow}>
          <input
            className={shared.input}
            placeholder="مثال: قلق، علاقات، ثقة بالنفس..."
            value={p.tagInput}
            onChange={e => p.setTagInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); p.addTag(); } }}
          />
          <button className={styles.tagAddBtn} onClick={p.addTag}>+ إضافة</button>
        </div>
        <div className={styles.tagsWrap}>
          <AnimatePresence>
            {p.tags.length === 0
              ? <span className={styles.tagsEmpty}>لم تضيفي أي مجال بعد</span>
              : p.tags.map(t => (
                <motion.span key={t} className={styles.tag}
                  initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.75 }} transition={{ duration: 0.2 }}>
                  {t}
                  <button className={styles.tagX} onClick={() => p.removeTag(t)}>×</button>
                </motion.span>
              ))
            }
          </AnimatePresence>
        </div>
        <p style={{ fontSize: '0.72rem', color: '#c1ac9b', marginTop: 6 }}>
          اضغطي Enter أو زر الإضافة لإدراج كل مجال
        </p>
      </motion.div>

      {/* ── 4. Price ── */}
      <motion.div className={styles.card}
        initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
        <div className={styles.cardLabel}>💰 سعر الجلسة</div>
        <div className={styles.priceRow}>
          <input
            type="number" min={0} step="0.5"
            className={shared.input}
            placeholder="0.00"
            value={p.hourlyPrice}
            onChange={e => p.setHourlyPrice(e.target.value)}
            style={{ direction: 'ltr', textAlign: 'right' }}
          />
          <span className={styles.priceUnit}>{currencyLabel(DEFAULT_CURRENCY)} / جلسة</span>
        </div>
        <p style={{ fontSize: '0.72rem', color: '#c1ac9b', marginTop: 6 }}>
          اتركي الحقل فارغاً إذا لم يكن السعر ثابتاً
        </p>
      </motion.div>

      {/* ── Save button ── */}
      <motion.button
        className={shared.btnSave}
        style={{ borderRadius: 14, marginBottom: 8 }}
        onClick={p.handleSave}
        disabled={p.saving || !p.dirty}
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25, duration: 0.4 }}
        whileTap={{ scale: 0.98 }}
      >
        {p.saving
          ? <><span className={shared.spinner} /><span>جاري الحفظ...</span></>
          : <><span>💾</span><span>حفظ التغييرات</span></>}
      </motion.button>

      {/* ════ Why Choose Us section ════ */}
      <div className={styles.divider}>
        <div className={styles.dividerLine} />
        <span className={styles.dividerLabel}>✦ لماذا تختارين الاستشارة معنا؟</span>
        <div className={styles.dividerLine} />
      </div>

      <p style={{ fontSize: '0.78rem', color: '#b63b4f', marginBottom: 16, marginTop: -8 }}>
        هذه البطاقات تظهر للزوار في صفحة الاستشارة. يمكنكِ حذف أي بطاقة لا تريدينها.
      </p>

      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
        <button
          style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '10px 18px', borderRadius: 13, background: 'linear-gradient(135deg,#860f23,#b63b4f)', color: 'white', border: 'none', fontFamily: "'Noto Naskh Arabic',serif", fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer', boxShadow: '0 3px 12px rgba(146, 16, 38,0.22)' }}
          onClick={p.openAdd}
        >
          + إضافة بطاقة
        </button>
      </div>

      {p.cardsLoading ? (
        Array.from({ length: 3 }).map((_, i) => (
          <div key={i} style={{ background: 'rgba(255,255,255,0.92)', borderRadius: 16, border: '1px solid rgba(190, 160, 136, 0.19)', padding: '14px 16px', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 14 }}>
            <div className={shared.skeleton} style={{ width: 44, height: 44, borderRadius: 12, flexShrink: 0, animationDelay: `${i * 0.08}s` }} />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 7 }}>
              <div className={shared.skeleton} style={{ width: '40%', height: 13 }} />
              <div className={shared.skeleton} style={{ width: '70%', height: 10 }} />
            </div>
            <div className={shared.skeleton} style={{ width: 60, height: 30, borderRadius: 10 }} />
          </div>
        ))
      ) : p.cards.length === 0 ? (
        <div className={styles.whyEmpty}>لا توجد بطاقات حالياً</div>
      ) : (
        <AnimatePresence mode="popLayout">
          {p.cards.map((card, i) => (
            <motion.div key={card.id} className={styles.whyRow}
              layout
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: 40 }} transition={{ delay: i * 0.05, duration: 0.3 }}>
              <div className={styles.whyIcon}>{card.icon}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className={styles.whyTitle}>{card.title}</div>
                <div className={styles.whyDesc}>{card.description}</div>
                <div className={styles.whyOrder}>ترتيب: {card.sort_order}</div>
              </div>
              <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                {p.confirmId === card.id ? (
                  <>
                    <button className={shared.btnConfirmDelete} onClick={() => p.deleteCard(card.id)} disabled={p.deletingId === card.id}>
                      {p.deletingId === card.id ? '...' : '🗑 نعم'}
                    </button>
                    <button className={shared.btnCancel} onClick={() => p.setConfirmId(null)}>إلغاء</button>
                  </>
                ) : (
                  <>
                    <button
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '7px 12px', borderRadius: 10, background: 'rgba(190, 160, 136, 0.17)', color: '#860f23', border: '1px solid rgba(190, 160, 136, 0.36)', fontSize: '0.75rem', fontWeight: 700, fontFamily: "'Noto Naskh Arabic',serif", cursor: 'pointer' }}
                      onClick={() => p.openEdit(card)}
                    >
                      ✏️ تعديل
                    </button>
                    <button className={shared.btnDelete} onClick={() => p.setConfirmId(card.id)} disabled={!!p.deletingId}>
                      🗑 حذف
                    </button>
                  </>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      )}

      {/* ── Why-card form modal ── */}
      <AnimatePresence>
        {p.showForm && (
          <motion.div className={styles.modalBackdrop}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={p.closeForm}>
            <motion.div
              className={styles.modalBox}
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0,   scale: 1 }}
              exit={{   opacity: 0, y: 16,   scale: 0.96 }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              onClick={e => e.stopPropagation()}>

              <div className={styles.modalHeader}>
                <span className={styles.modalTitle}>
                  {p.editCard ? '✏️ تعديل البطاقة' : '✦ إضافة بطاقة جديدة'}
                </span>
                <button className={styles.modalCloseBtn} onClick={p.closeForm}>×</button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {/* Icon + order */}
                <div className={styles.modalGrid}>
                  <div>
                    <div className={shared.formLabel}>الأيقونة (إيموجي)</div>
                    <input className={shared.input} placeholder="🔒" value={p.formIcon}
                      onChange={e => p.setFormIcon(e.target.value)}
                      style={{ textAlign: 'center', fontSize: '1.3rem' }} />
                  </div>
                  <div>
                    <div className={shared.formLabel}>الترتيب</div>
                    <input type="number" min={0} className={shared.input}
                      value={p.formOrder} onChange={e => p.setFormOrder(e.target.value)}
                      style={{ direction: 'ltr', textAlign: 'right' }} />
                  </div>
                </div>

                {/* Title */}
                <div>
                  <div className={shared.formLabel}>العنوان *</div>
                  <input className={shared.input} placeholder="خصوصية تامة"
                    value={p.formTitle} onChange={e => p.setFormTitle(e.target.value)} />
                </div>

                {/* Description */}
                <div>
                  <div className={shared.formLabel}>الوصف *</div>
                  <textarea className={shared.textarea} style={{ minHeight: 80 }}
                    placeholder="تشفير كامل لكافة الاتصالات والبيانات."
                    value={p.formDesc} onChange={e => p.setFormDesc(e.target.value)}
                    maxLength={400} />
                  <div className={styles.charCount}>{p.formDesc.length} / 400</div>
                </div>
              </div>

              <div className={styles.modalActions}>
                <button className={shared.btnSave} style={{ margin: 0, flex: 1, borderRadius: 14 }}
                  onClick={p.saveCard} disabled={p.formSaving}>
                  {p.formSaving
                    ? <><span className={shared.spinner} /><span>جاري الحفظ...</span></>
                    : <><span>💾</span><span>{p.editCard ? 'حفظ التعديلات' : 'إضافة البطاقة'}</span></>}
                </button>
                <button className={styles.modalCancelBtn} onClick={p.closeForm}>إلغاء</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {p.toast && (
          <motion.div className={`${shared.toast} ${p.toast.ok ? shared.toastOk : shared.toastErr}`}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10 }}>
            {p.toast.msg}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SpecialistProfilePage;