/**
 * AdminUsersPage.tsx — features/users
 *
 * Root component for the user management page.
 * Wires together useUserSearch and useContentAccess.
 * No business logic here — only composition and layout.
 *
 * Tree:
 *   AdminUsersPage
 *   ├── AdminHeader          (shared)
 *   ├── Search input
 *   ├── Error banner
 *   ├── Hint / empty states
 *   ├── Skeleton cards       (while searching)
 *   ├── UserCard × N         ← each includes ContentAccessPanel
 *   └── AdminToast           (shared)
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '../dashboard/hooks/useToast';

import { useUserSearch }    from './hooks/useUserSearch';
import { useContentAccess } from './hooks/useContentAccess';
import UserCard             from './components/UserCard';

import shared from '../shared/admin.module.css';
import styles from './users.module.css';
import AdminHeader from '../dashboard/components/AdminHeader';
import AdminToast from '../dashboard/components/AdminToast';

const AdminUsersPage: React.FC = () => {
  const { toast } = useToast();

  const {
    query, setQuery,
    users, searching, hasSearched, error,
    updating, updateSubscription,
  } = useUserSearch();

  const {
    contents, accessByUser, openUserId, accessUpdating,
    openPanel, toggleAccess,
  } = useContentAccess();

  return (
    <>
      <div className={shared.root}>

        <AdminHeader
          title="إدارة المستخدمين"
          subtitle="ابحثي عن مستخدمة وفعّلي أو أوقفي اشتراكها."
        />

        {/* ── Search input ── */}
        <div className={styles.searchWrap}>
          <span className={styles.searchIcon}>🔍</span>
          <input
            className={styles.searchInput}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="ابحثي بالاسم، اسم المستخدمة، أو البريد..."
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
          />
          {searching && <span className={styles.searchSpinner} />}
        </div>

        {/* ── Error banner ── */}
        <AnimatePresence>
          {error && (
            <motion.div
              className={shared.errorBanner}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <span>⚠️</span> {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Prompt before first search ── */}
        {!hasSearched && !searching && (
          <div className={styles.hint}>
            <div className={styles.hintIcon}>👥</div>
            <div className={styles.hintTitle}>ابدئي البحث</div>
            <p className={styles.hintSub}>اكتبي اسماً أو بريداً للبحث عن مستخدمة</p>
          </div>
        )}

        {/* ── No results ── */}
        {hasSearched && !searching && users.length === 0 && (
          <motion.div className={styles.hint} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}>
            <div className={styles.hintIcon}>🔎</div>
            <div className={styles.hintTitle}>لا توجد نتائج</div>
            <p className={styles.hintSub}>جربي كلمة بحث مختلفة</p>
          </motion.div>
        )}

        {/* ── Skeleton while loading ── */}
        {searching && users.length === 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} style={{ background: 'rgba(255,255,255,0.9)', borderRadius: 18, border: '1px solid rgba(190, 160, 136, 0.19)', padding: '14px 16px', display: 'flex', gap: 12, alignItems: 'center' }}>
                <div className={shared.skeleton} style={{ width: 50, height: 50, borderRadius: 14, flexShrink: 0, animationDelay: `${i * 0.08}s` }} />
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 7 }}>
                  <div className={shared.skeleton} style={{ width: '42%', height: 16 }} />
                  <div className={shared.skeleton} style={{ width: '62%', height: 12 }} />
                  <div className={shared.skeleton} style={{ width: '30%', height: 10 }} />
                </div>
                <div className={shared.skeleton} style={{ width: 80, height: 28, borderRadius: 100, flexShrink: 0 }} />
              </div>
            ))}
          </div>
        )}

        {/* ── Results list ── */}
        {users.length > 0 && (
          <>
            <div className={styles.count}>
              <strong>{users.length}</strong> نتيجة
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <AnimatePresence mode="popLayout">
                {users.map((user, idx) => (
                  <UserCard
                    key={user.id}
                    user={user}
                    index={idx}
                    isUpdating={updating === user.id}
                    onToggleSubscription={updateSubscription}
                    isAccessOpen={openUserId === user.id}
                    onToggleAccess={() => openPanel(user.id)}
                    contents={contents}
                    accessSet={accessByUser[user.id] ?? new Set()}
                    accessUpdating={accessUpdating}
                    onToggleContentAccess={contentId => toggleAccess(user.id, contentId)}
                  />
                ))}
              </AnimatePresence>
            </div>
          </>
        )}

      </div>

      <AdminToast toast={toast} />
    </>
  );
};

export default AdminUsersPage;