/**
 * OverviewTab.tsx — admin/community/components
 *
 * Real numbers from GET /admin/community/overview: members by status,
 * revenue recorded this month, pending requests and memberships ending soon.
 * Detailed analytics (growth, retention, top posts) arrive in Phase 5.
 */

import React, { useCallback, useEffect, useState } from 'react';
import shared from '../../shared/admin.module.css';
import styles from '../adminCommunity.module.css';
import { fetchOverview, type CommunityOverview, type MemberFilter } from '../../../community/api';
import { errMsg, formatDate, formatMoney } from '../../../community/format';
import { useTokenCall } from '../../../community/hooks/useTokenCall';

/** Arabic count wording: دفعة واحدة، دفعتان، 3 دفعات، 11 دفعة */
function paymentsLabel(n: number): string {
  if (n === 0) return 'لا دفعات بعد';
  if (n === 1) return 'دفعة واحدة';
  if (n === 2) return 'دفعتان';
  if (n <= 10) return `${n} دفعات`;
  return `${n} دفعة`;
}

interface Props {
  onOpenMember: (id: string) => void;
  onShowMembers: (filter: MemberFilter) => void;
  refreshKey: number;
}

const OverviewTab: React.FC<Props> = ({ onOpenMember, onShowMembers, refreshKey }) => {
  const call = useTokenCall();
  const [data, setData] = useState<CommunityOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      setData(await call(fetchOverview));
    } catch (e) {
      setError(errMsg(e));
    }
  }, [call]);

  useEffect(() => { void load(); }, [load, refreshKey]);

  if (error) return <div className={shared.errorBanner}>⚠️ {error}</div>;
  if (!data) {
    return (
      <div className={styles.stats}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className={styles.stat}><div className={shared.skeleton} style={{ height: 52 }} /></div>
        ))}
      </div>
    );
  }

  const revenue = data.revenue_this_month;
  const cards: { label: string; value: string; sub?: string; filter?: MemberFilter }[] = [
    { label: 'عضوات فعّالات', value: String(data.counts.active), filter: 'active' },
    { label: 'بانتظار التفعيل', value: String(data.counts.pending), filter: 'pending' },
    {
      label: 'تنتهي قريبًا',
      value: String(data.counts.expiring),
      sub: `خلال ${data.settings.expiry_warning_days} أيام`,
      filter: 'expiring',
    },
    { label: 'منتهية', value: String(data.counts.expired), filter: 'expired' },
    {
      label: 'إيرادات هذا الشهر',
      value: revenue.length ? formatMoney(revenue[0].total, revenue[0].currency) : formatMoney(0, data.settings.currency),
      sub: revenue.length > 1
        ? revenue.slice(1).map(r => formatMoney(r.total, r.currency)).join(' + ')
        : paymentsLabel(revenue.reduce((n, r) => n + r.payments, 0)),
    },
    { label: 'عضوات جديدات هذا الشهر', value: String(data.new_members_this_month) },
  ];

  return (
    <>
      <div className={styles.stats}>
        {cards.map(c =>
          c.filter ? (
            <button key={c.label} className={styles.stat} onClick={() => onShowMembers(c.filter!)}>
              <div className={styles.statLabel}>{c.label}</div>
              <div className={styles.statValue}>{c.value}</div>
              {c.sub && <div className={styles.statSub}>{c.sub}</div>}
            </button>
          ) : (
            <div key={c.label} className={styles.stat}>
              <div className={styles.statLabel}>{c.label}</div>
              <div className={styles.statValue}>{c.value}</div>
              {c.sub && <div className={styles.statSub}>{c.sub}</div>}
            </div>
          ),
        )}
      </div>

      <div className={styles.twoCol}>
        <section className={shared.sectionCard}>
          <div className={shared.sectionTitle}>طلبات الانضمام الأخيرة</div>
          {data.pending_requests.length === 0 ? (
            <div className={styles.empty}>لا توجد طلبات جديدة.</div>
          ) : (
            <div className={styles.list}>
              {data.pending_requests.map(m => (
                <button key={m.id} className={styles.row} onClick={() => onOpenMember(m.id)}>
                  <div className={styles.rowMain}>
                    <div className={styles.rowName}>{m.name || m.email}</div>
                    <div className={styles.rowSub}>{m.email}</div>
                  </div>
                  <div className={styles.rowMeta}>{formatDate(m.requested_at)}</div>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className={shared.sectionCard}>
          <div className={shared.sectionTitle}>اشتراكات تنتهي قريبًا</div>
          {data.expiring_soon.length === 0 ? (
            <div className={styles.empty}>لا توجد اشتراكات تنتهي خلال {data.settings.expiry_warning_days} أيام.</div>
          ) : (
            <div className={styles.list}>
              {data.expiring_soon.map(m => (
                <button key={m.id} className={styles.row} onClick={() => onOpenMember(m.id)}>
                  <div className={styles.rowMain}>
                    <div className={styles.rowName}>{m.name || m.email}</div>
                    <div className={styles.rowSub}>{m.email}</div>
                  </div>
                  <div className={styles.rowMeta}>{formatDate(m.entitled_until)}</div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
};

export default OverviewTab;
