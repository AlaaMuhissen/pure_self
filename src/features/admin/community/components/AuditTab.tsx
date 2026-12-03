/**
 * AuditTab.tsx — admin/community/components
 *
 * Every admin change in the community, newest first.
 */

import React, { useCallback, useEffect, useState } from 'react';
import shared from '../../shared/admin.module.css';
import styles from '../adminCommunity.module.css';
import { fetchAuditLog, type AuditEntry } from '../../../community/api';
import { ACTION_LABEL, errMsg, formatDate, formatDateTime, formatMoney } from '../../../community/format';
import { useTokenCall } from '../../../community/hooks/useTokenCall';

const PAGE = 100;

function describe(e: AuditEntry): string {
  const a = e.after ?? {};
  if (e.action === 'payment.record' && typeof a.amount === 'number') {
    return `${formatMoney(a.amount, String(a.currency ?? ''))}، حتى ${formatDate(String(a.ends_at ?? ''))}`;
  }
  if ((e.action === 'member.suspend' || e.action === 'member.revoke' || e.action === 'period.void') && a.reason) {
    return String(a.reason);
  }
  return '';
}

interface Props {
  onOpenMember: (id: string) => void;
}

const AuditTab: React.FC<Props> = ({ onOpenMember }) => {
  const call = useTokenCall();
  const [items, setItems] = useState<AuditEntry[]>([]);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (offset: number) => {
    setLoading(true);
    try {
      const rows = await call(t => fetchAuditLog(t, PAGE, offset));
      setItems(prev => (offset === 0 ? rows : [...prev, ...rows]));
      setDone(rows.length < PAGE);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, [call]);

  useEffect(() => { void load(0); }, [load]);

  if (error) return <div className={shared.errorBanner}>⚠️ {error}</div>;

  return (
    <section className={shared.sectionCard}>
      {loading && items.length === 0 ? (
        <div className={shared.skeleton} style={{ height: 200 }} />
      ) : items.length === 0 ? (
        <div className={styles.empty}>لا توجد تغييرات بعد.</div>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr><th>الوقت</th><th>الإجراء</th><th>العضوة</th><th>التفاصيل</th><th>بواسطة</th></tr>
            </thead>
            <tbody>
              {items.map(e => (
                <tr key={e.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(e.created_at)}</td>
                  <td>{ACTION_LABEL[e.action] ?? e.action}</td>
                  <td>
                    {e.target_type === 'member' && e.target_id ? (
                      <button className={styles.linkBtn} style={{ color: '#782e36' }} onClick={() => onOpenMember(e.target_id!)}>
                        {e.member_name ?? 'عرض'}
                      </button>
                    ) : '—'}
                  </td>
                  <td>{describe(e)}</td>
                  <td>{e.actor_name ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!done && items.length > 0 && (
        <div className={styles.loadMore}>
          <button className={shared.btnOutline} onClick={() => void load(items.length)} disabled={loading}>عرض المزيد</button>
        </div>
      )}
    </section>
  );
};

export default AuditTab;
