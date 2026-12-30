/**
 * MembersTab.tsx — admin/community/components
 *
 * Member list with status filters, search (debounced) and paging.
 * "Add member" covers someone who paid without pressing Join.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import shared from '../../shared/admin.module.css';
import styles from '../adminCommunity.module.css';
import {
  addMember,
  fetchMembers,
  type MemberFilter,
  type MemberListItem,
} from '../../../community/api';
import { errMsg, formatDate } from '../../../community/format';
import { useTokenCall } from '../../../community/hooks/useTokenCall';
import { useToast } from '../../dashboard/hooks/useToast';
import StatusChip from './StatusChip';
import Modal from './Modal';

const FILTERS: { id: MemberFilter; label: string }[] = [
  { id: 'all',       label: 'الكل' },
  { id: 'pending',   label: 'بانتظار التفعيل' },
  { id: 'active',    label: 'فعّالة' },
  { id: 'expiring',  label: 'تنتهي قريبًا' },
  { id: 'expired',   label: 'منتهية' },
  { id: 'suspended', label: 'موقوفة' },
  { id: 'revoked',   label: 'ملغاة' },
];

const PAGE = 50;

interface Props {
  filter: MemberFilter;
  onFilterChange: (f: MemberFilter) => void;
  onOpenMember: (id: string) => void;
  refreshKey: number;
}

const MembersTab: React.FC<Props> = ({ filter, onFilterChange, onOpenMember, refreshKey }) => {
  const call = useTokenCall();
  const { showToast } = useToast();

  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [items, setItems] = useState<MemberListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [email, setEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const reqId = useRef(0);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q.trim()), 350);
    return () => clearTimeout(t);
  }, [q]);

  const load = useCallback(async (offset: number) => {
    const id = ++reqId.current;
    setLoading(true);
    setError(null);
    try {
      const res = await call(t => fetchMembers(t, { status: filter, q: debouncedQ, limit: PAGE, offset }));
      if (id !== reqId.current) return; // a newer request superseded this one
      setTotal(res.total);
      setItems(prev => (offset === 0 ? res.items : [...prev, ...res.items]));
    } catch (e) {
      if (id === reqId.current) setError(errMsg(e));
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, [call, filter, debouncedQ]);

  useEffect(() => { void load(0); }, [load, refreshKey]);

  const submitAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await call(t => addMember(t, email.trim()));
      showToast(res.created ? '✓ تمت إضافة العضوة' : 'العضوة موجودة بالفعل', true);
      setAdding(false);
      setEmail('');
      onOpenMember(res.id);
      void load(0);
    } catch (err) {
      showToast(errMsg(err), false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className={styles.toolbar}>
        <input
          className={`${shared.input} ${styles.search}`}
          type="search"
          value={q}
          onChange={e => setQ(e.target.value)}
          placeholder="ابحثي بالاسم أو اسم المستخدم أو البريد..."
          aria-label="بحث"
        />
        <button className={shared.btnPrimary} onClick={() => setAdding(true)}>+ إضافة عضوة</button>
      </div>

      <div className={styles.filters} role="tablist" aria-label="حالة العضوية">
        {FILTERS.map(f => (
          <button
            key={f.id}
            role="tab"
            aria-selected={filter === f.id}
            className={`${styles.filter} ${filter === f.id ? styles.filterActive : ''}`}
            onClick={() => onFilterChange(f.id)}
          >
            {f.label}
            {filter === f.id && !loading && <span className={styles.filterCount}>({total})</span>}
          </button>
        ))}
      </div>

      {error && <div className={shared.errorBanner}>⚠️ {error}</div>}

      {loading && items.length === 0 ? (
        <div className={styles.list}>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className={styles.row}>
              <div className={shared.skeleton} style={{ width: 42, height: 42, borderRadius: 12 }} />
              <div className={styles.rowMain}>
                <div className={shared.skeleton} style={{ width: '40%', height: 14 }} />
                <div className={shared.skeleton} style={{ width: '60%', height: 11, marginTop: 6 }} />
              </div>
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className={`${shared.sectionCard} ${styles.empty}`}>
          {debouncedQ ? 'لا توجد نتائج لهذا البحث.' : 'لا توجد عضوات في هذه القائمة.'}
        </div>
      ) : (
        <>
          <div className={styles.list}>
            {items.map(m => (
              <button key={m.id} className={styles.row} onClick={() => onOpenMember(m.id)}>
                {m.profile_image ? (
                  <img className={styles.avatar} src={m.profile_image} alt="" />
                ) : (
                  <div className={styles.avatar} aria-hidden>{(m.name || m.email || '?').charAt(0)}</div>
                )}
                <div className={styles.rowMain}>
                  <div className={styles.rowName}>{m.name || m.username || m.email}</div>
                  <div className={styles.rowSub}>{m.email || (m.username ? `@${m.username}` : '')}</div>
                </div>
                <div className={styles.rowMeta}>
                  {m.status === 'pending' && m.requested_at && <>طلبت في {formatDate(m.requested_at)}</>}
                  {(m.status === 'active' || m.status === 'expired') && m.entitled_until && (
                    <>{m.status === 'active' ? 'حتى' : 'انتهت'} {formatDate(m.entitled_until)}</>
                  )}
                </div>
                <StatusChip status={m.status === 'active' && m.expiring_soon ? 'expiring' : m.status} />
              </button>
            ))}
          </div>
          {items.length < total && (
            <div className={styles.loadMore}>
              <button className={shared.btnOutline} onClick={() => void load(items.length)} disabled={loading}>
                {loading ? <span className={shared.spinnerDark} /> : null} عرض المزيد
              </button>
            </div>
          )}
        </>
      )}

      <AnimatePresence>
        {adding && (
          <Modal title="إضافة عضوة" onClose={() => setAdding(false)}>
            <form className={styles.form} onSubmit={submitAdd}>
              <div>
                <label className={shared.label} htmlFor="add-email">اسم المستخدم أو البريد الإلكتروني لحسابها</label>
                <input
                  id="add-email"
                  className={shared.input}
                  type="text"
                  dir="ltr"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  required
                  minLength={2}
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="username / name@example.com"
                />
                <div className={shared.hint}>يجب أن يكون لديها حساب في الموقع. بعد الإضافة سجّلي دفعتها لتفعيل العضوية.</div>
              </div>
              <div className={styles.formFooter}>
                <button className={shared.btnPrimary} type="submit" disabled={saving}>
                  {saving ? <span className={shared.spinner} /> : null} إضافة
                </button>
                <button className={shared.btnOutline} type="button" onClick={() => setAdding(false)}>إلغاء</button>
              </div>
            </form>
          </Modal>
        )}
      </AnimatePresence>
    </>
  );
};

export default MembersTab;
