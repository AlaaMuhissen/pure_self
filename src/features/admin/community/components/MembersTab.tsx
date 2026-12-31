/**
 * MembersTab.tsx — admin/community/components
 *
 * Member list with status filters, search (debounced) and paging.
 * "Add member" picks an existing account (someone who paid without pressing Join).
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import shared from '../../shared/admin.module.css';
import styles from '../adminCommunity.module.css';
import {
  fetchMembers,
  type MemberFilter,
  type MemberListItem,
} from '../../../community/api';
import { errMsg, formatDate } from '../../../community/format';
import { useTokenCall } from '../../../community/hooks/useTokenCall';
import StatusChip from './StatusChip';
import AddMemberPicker from './AddMemberPicker';

const FILTERS: { id: MemberFilter; label: string }[] = [
  { id: 'all',       label: 'الكل' },
  { id: 'pending',   label: 'بانتظار التفعيل' },
  { id: 'active',    label: 'فعّالة' },
  { id: 'expiring',  label: 'تنتهي قريبًا' },
  { id: 'expired',   label: 'منتهية' },
  { id: 'suspended', label: 'موقوفة' },
  { id: 'revoked',   label: 'ملغاة' },
  { id: 'rejected',  label: 'مرفوضة' },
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

  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [items, setItems] = useState<MemberListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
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
                <span className={styles.rowTags}>
                  {m.is_new && <span className={styles.newTag}>جديدة</span>}
                  {!m.email && <span className={styles.noEmailTag}>بدون بريد</span>}
                  <StatusChip status={m.status === 'active' && m.expiring_soon ? 'expiring' : m.status} />
                </span>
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
          <AddMemberPicker
            onClose={() => setAdding(false)}
            onDone={id => {
              setAdding(false);
              onOpenMember(id);
              void load(0);
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
};

export default MembersTab;
