/**
 * AdminDashboard.tsx — features/admin
 *
 * Root component. Pure composition — no logic here.
 *
 * Tree:
 *   AdminDashboard
 *   ├── useLibrary      — content list + delete + togglePublish
 *   ├── useStats        — subscriber & session counters
 *   ├── useContentForm  — add/edit modal state + image/pdf upload
 *   ├── StatCard        — animated counter tile (×4)
 *   ├── ContentForm     — modal form (image file picker + all fields)
 *   └── ContentTable    — desktop table + mobile cards
 */

import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

import { useLibrary }     from './hooks/useLibrary';
import { useStats }       from './hooks/useStats';
import { useContentForm } from './hooks/useContentForm';

import StatCard     from './components/StatCard';
import ContentTable from './components/ContentTable';
import ContentForm  from './components/ContentForm';

import styles from './AdminDashboard.module.css';

const AdminDashboard: React.FC = () => {
  const { library, loading, error: libraryError, setError, reload, remove, togglePublish } = useLibrary();
  const { subscribers, todaySessions } = useStats();
  const form = useContentForm(reload);

  const error = libraryError ?? form.error;

  // Derive published / draft counts directly from the library array
  const publishedCount = library.filter(x => x.is_published).length;
  const draftCount     = library.filter(x => !x.is_published).length;

  const stats = useMemo(() => [
    { label: 'المشتركات',      value: String(subscribers),    icon: '👥', bg: 'rgba(255,255,255,0.92)', color: '#4a2c1a' },
    { label: 'المحتوى النشط',  value: String(publishedCount), icon: '📚', bg: 'rgba(255,255,255,0.92)', color: '#7b4a2d' },
    { label: 'المسودات',       value: String(draftCount),     icon: '📝', bg: 'rgba(255,255,255,0.92)', color: '#9E7660' },
    { label: 'جلسات اليوم',    value: String(todaySessions),  icon: '🗓', bg: 'rgba(255,255,255,0.92)', color: '#9E7660' },
  ], [subscribers, publishedCount, draftCount, todaySessions]);

  return (
    <div className={styles.root}>

      {/* Header */}
      <div className={styles.headerCard}>
        <div className={styles.headerCover} />
        <div className={styles.headerBody}>
          <div>
            <div className={styles.eyebrow}>لوحة الإدارة</div>
            <h1 className={styles.pageTitle}>لوحة التحكم</h1>
            <p className={styles.pageSubtitle}>تحليلات وإدارة منصة أنا</p>
          </div>
          <button className={styles.btnAdd} onClick={form.open}>
            <span>+</span> إضافة محتوى
          </button>
        </div>
      </div>

      {/* Error — click to dismiss */}
      <AnimatePresence>
        {error && (
          <motion.div
            className={styles.error}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            onClick={() => setError(null)}
          >
            <span>⚠️</span> {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stats — update live as togglePublish flips is_published */}
      <div className={styles.statsGrid}>
        {stats.map((s, i) => (
          <StatCard key={s.label} {...s} delay={i * 0.07} />
        ))}
      </div>

      {/* Add / edit modal */}
      <ContentForm
        isOpen={form.isOpen}
        isEditing={form.isEditing}
        values={form.formValues}
        submitting={form.submitting}
        imagePreview={form.imagePreview}
        onImageChange={form.handleImageFile}
        onPdfChange={form.setPdfFile}
        onChange={form.patch}
        onTypeChange={form.changeType}
        onSubmit={form.submit}
        onClose={form.close}
      />

      {/* Content table */}
      <ContentTable
        library={library}
        loading={loading}
        onEdit={form.openEdit}
        onDelete={remove}
        onTogglePublish={togglePublish}
      />

    </div>
  );
};

export default AdminDashboard;