/**
 * ModerationTab.tsx — admin/community/components
 *
 * Reported, hidden and recent comments with actions (hide, restore, delete,
 * dismiss the report, ban the author from commenting), plus the list of
 * active bans. Every decision is written to the change log by the API.
 */

import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import shared from '../../shared/admin.module.css';
import styles from '../adminCommunity.module.css';
import {
  banUser,
  fetchBans,
  fetchModeration,
  liftBan,
  moderate,
  type Ban,
  type ModerationItem,
} from '../../../community/api';
import { errMsg, formatDate, formatDateTime, toDateInput } from '../../../community/format';
import { useTokenCall } from '../../../community/hooks/useTokenCall';
import { useToast } from '../../dashboard/hooks/useToast';
import Modal from './Modal';

type Filter = 'reported' | 'hidden' | 'recent';

export const BanForm: React.FC<{
  userId: string;
  name: string;
  onDone: () => void;
  onCancel: () => void;
}> = ({ userId, name, onDone, onCancel }) => {
  const call = useTokenCall();
  const { showToast } = useToast();
  const [reason, setReason] = useState('');
  const [length, setLength] = useState<'7' | '30' | 'forever' | 'custom'>('7');
  const [until, setUntil] = useState(toDateInput(new Date(Date.now() + 14 * 86400_000)));
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    let end: string | null = null;
    if (length === '7' || length === '30') end = new Date(Date.now() + Number(length) * 86400_000).toISOString();
    if (length === 'custom') {
      const [y, m, d] = until.split('-').map(Number);
      end = new Date(y, m - 1, d, 23, 59).toISOString();
    }
    setBusy(true);
    try {
      await call(t => banUser(t, userId, reason.trim(), end));
      showToast(`✓ تم منع ${name} من التعليق`, true);
      onDone();
    } catch (err) {
      showToast(errMsg(err), false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className={styles.form} onSubmit={submit}>
      <p className={shared.hint} style={{ fontSize: '0.84rem' }}>
        تبقى {name} قادرة على قراءة المحتوى حسب اشتراكها، لكن لا تستطيع التعليق أو الإعجاب.
      </p>
      <div className={styles.radioRow} role="radiogroup">
        {([['7', 'أسبوع'], ['30', 'شهر'], ['forever', 'حتى أرفعه'], ['custom', 'حتى تاريخ']] as const).map(([v, l]) => (
          <label key={v} className={`${styles.radio} ${length === v ? styles.radioChecked : ''}`}>
            <input type="radio" name="ban-length" checked={length === v} onChange={() => setLength(v)} />
            <span>{l}</span>
          </label>
        ))}
      </div>
      {length === 'custom' && (
        <input className={shared.input} type="date" value={until} min={toDateInput(new Date(Date.now() + 86400_000))}
          onChange={e => setUntil(e.target.value)} aria-label="ينتهي المنع في" />
      )}
      <div>
        <label className={shared.label} htmlFor="ban-reason">السبب</label>
        <textarea id="ban-reason" className={shared.textarea} style={{ minHeight: 70 }} required minLength={2}
          maxLength={500} value={reason} onChange={e => setReason(e.target.value)} />
      </div>
      <div className={styles.formFooter}>
        <button className={shared.btnDanger} type="submit" disabled={busy || reason.trim().length < 2}>
          {busy ? <span className={shared.spinner} /> : null} منع من التعليق
        </button>
        <button className={shared.btnOutline} type="button" onClick={onCancel}>إلغاء</button>
      </div>
    </form>
  );
};

interface Props {
  onOpenMember: (id: string) => void;
}

const ModerationTab: React.FC<Props> = ({ onOpenMember }) => {
  const call = useTokenCall();
  const { showToast } = useToast();
  const [filter, setFilter] = useState<Filter>('reported');
  const [items, setItems] = useState<ModerationItem[]>([]);
  const [total, setTotal] = useState(0);
  const [bans, setBans] = useState<Ban[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [banning, setBanning] = useState<ModerationItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [m, b] = await Promise.all([call(t => fetchModeration(t, filter)), call(fetchBans)]);
      setItems(m.items);
      setTotal(m.total);
      setBans(b);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, [call, filter]);

  useEffect(() => { void load(); }, [load]);

  const act = async (item: ModerationItem, action: 'hide' | 'restore' | 'delete' | 'dismiss') => {
    let reason: string | null = null;
    if (action === 'hide') {
      const r = window.prompt('سبب الإخفاء (اختياري، لا تراه العضوة):');
      if (r === null) return;
      reason = r.trim() || null;
    }
    if (action === 'delete' && !window.confirm('حذف التعليق؟ يبقى محفوظًا في السجل.')) return;
    setBusy(item.id);
    try {
      await call(t => moderate(t, item.id, action, reason));
      showToast(
        { hide: '✓ تم إخفاء التعليق', restore: '✓ تم إظهار التعليق', delete: '✓ تم حذف التعليق', dismiss: '✓ تم تجاهل البلاغ' }[action],
        true,
      );
      await load();
    } catch (e) {
      showToast(errMsg(e), false);
    } finally {
      setBusy(null);
    }
  };

  const unban = async (b: Ban) => {
    if (!window.confirm(`رفع المنع عن ${b.name ?? b.email}؟`)) return;
    try {
      await call(t => liftBan(t, b.id));
      showToast('✓ تم رفع المنع', true);
      await load();
    } catch (e) {
      showToast(errMsg(e), false);
    }
  };

  return (
    <>
      <div className={styles.filters} role="tablist" aria-label="قائمة المراجعة">
        {([['reported', 'المُبلَّغ عنها'], ['hidden', 'المخفية'], ['recent', 'أحدث التعليقات']] as const).map(([id, label]) => (
          <button key={id} role="tab" aria-selected={filter === id}
            className={`${styles.filter} ${filter === id ? styles.filterActive : ''}`} onClick={() => setFilter(id)}>
            {label}{filter === id && !loading && <span className={styles.filterCount}>({total})</span>}
          </button>
        ))}
      </div>

      {error && <div className={shared.errorBanner}>⚠️ {error}</div>}

      {loading ? (
        <div className={shared.skeleton} style={{ height: 160 }} />
      ) : items.length === 0 ? (
        <div className={`${shared.sectionCard} ${styles.empty}`}>
          {filter === 'reported' ? 'لا توجد بلاغات مفتوحة.' : filter === 'hidden' ? 'لا توجد تعليقات مخفية.' : 'لا توجد تعليقات بعد.'}
        </div>
      ) : (
        <div className={styles.list}>
          {items.map(c => (
            <div key={c.id} className={styles.modCard}>
              <div className={styles.modHead}>
                <span className={styles.rowName}>{c.author_name ?? c.author_email}</span>
                {c.author_banned && <span className={`${styles.chip} ${styles.chip_danger}`}>ممنوعة من التعليق</span>}
                {c.open_reports > 0 && <span className={`${styles.chip} ${styles.chip_warn}`}>{c.open_reports} بلاغ</span>}
                {c.status !== 'visible' && <span className={`${styles.chip} ${styles.chip_muted}`}>{c.status === 'hidden' ? 'مخفي' : 'محذوف'}</span>}
                <span className={shared.hint}>{formatDateTime(c.created_at)}</span>
              </div>
              <p className={styles.modBody}>{c.body}</p>
              <div className={shared.hint}>
                على: <Link className={styles.postLink} to={`/community/posts/${c.post_id}#comments`} target="_blank">{c.post_title}</Link>
                {c.parent_id && ' (رد)'}
                {c.hidden_reason && ` · سبب الإخفاء: ${c.hidden_reason}`}
              </div>
              {c.reports && c.reports.length > 0 && (
                <ul className={styles.reports}>
                  {c.reports.map((r, i) => (
                    <li key={i}>{r.reporter ?? 'عضوة'}: {r.reason || 'بدون سبب'} · {formatDate(r.created_at)}</li>
                  ))}
                </ul>
              )}
              <div className={styles.actions} style={{ marginBottom: 0, marginTop: 8 }}>
                {c.status === 'visible' && (
                  <button className={shared.btnEdit} disabled={busy === c.id} onClick={() => void act(c, 'hide')}>إخفاء</button>
                )}
                {c.status !== 'visible' && (
                  <button className={shared.btnEdit} disabled={busy === c.id} onClick={() => void act(c, 'restore')}>إظهار</button>
                )}
                {c.status !== 'deleted' && (
                  <button className={shared.btnDelete} disabled={busy === c.id} onClick={() => void act(c, 'delete')}>حذف</button>
                )}
                {c.open_reports > 0 && (
                  <button className={shared.btnOutline} disabled={busy === c.id} onClick={() => void act(c, 'dismiss')}>تجاهل البلاغ</button>
                )}
                {c.author_role !== 'admin' && !c.author_banned && (
                  <button className={shared.btnOutline} onClick={() => setBanning(c)}>منع من التعليق</button>
                )}
                {c.member_id && (
                  <button className={shared.btnOutline} onClick={() => onOpenMember(c.member_id!)}>ملف العضوة</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <section className={shared.sectionCard} style={{ marginTop: 18 }}>
        <div className={shared.sectionTitle}>الممنوعات من التعليق</div>
        {bans.length === 0 ? (
          <div className={shared.hint}>لا يوجد منع حاليًا.</div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead><tr><th>العضوة</th><th>السبب</th><th>حتى</th><th>بواسطة</th><th></th></tr></thead>
              <tbody>
                {bans.map(b => (
                  <tr key={b.id}>
                    <td>{b.name ?? b.email}</td>
                    <td>{b.reason}</td>
                    <td>{b.until ? formatDate(b.until) : 'حتى رفعه'}</td>
                    <td>{b.created_by_name ?? '—'}</td>
                    <td><button className={styles.linkBtn} onClick={() => void unban(b)}>رفع المنع</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <AnimatePresence>
        {banning && (
          <Modal title={`منع ${banning.author_name ?? ''} من التعليق`} onClose={() => setBanning(null)}>
            <BanForm userId={banning.user_id} name={banning.author_name ?? 'العضوة'}
              onCancel={() => setBanning(null)} onDone={() => { setBanning(null); void load(); }} />
          </Modal>
        )}
      </AnimatePresence>
    </>
  );
};

export default ModerationTab;
