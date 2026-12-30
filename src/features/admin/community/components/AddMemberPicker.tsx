/**
 * AddMemberPicker.tsx — admin/community/components
 *
 * "Add member": the admin searches the site's accounts (name, username or
 * email) and picks one. Accounts without an email are marked, because they
 * get no welcome or receipt emails. Accounts that are already members open
 * their panel instead.
 */

import React, { useEffect, useRef, useState } from 'react';
import shared from '../../shared/admin.module.css';
import styles from '../adminCommunity.module.css';
import { addMember, searchUsers, type PickableUser } from '../../../community/api';
import { errMsg } from '../../../community/format';
import { useTokenCall } from '../../../community/hooks/useTokenCall';
import { useToast } from '../../dashboard/hooks/useToast';
import Modal from './Modal';
import StatusChip from './StatusChip';

interface Props {
  onClose: () => void;
  /** Called with the member id: new member, or the one that already existed. */
  onDone: (memberId: string, created: boolean) => void;
}

const AddMemberPicker: React.FC<Props> = ({ onClose, onDone }) => {
  const call = useTokenCall();
  const { showToast } = useToast();

  const [q, setQ] = useState('');
  const [results, setResults] = useState<PickableUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<PickableUser | null>(null);
  const [saving, setSaving] = useState(false);
  const reqId = useRef(0);

  // Debounced search; an empty box lists the newest accounts
  useEffect(() => {
    const id = ++reqId.current;
    const t = setTimeout(async () => {
      try {
        setError(null);
        const rows = await call(tk => searchUsers(tk, q.trim()));
        if (id === reqId.current) setResults(rows);
      } catch (e) {
        if (id === reqId.current) setError(errMsg(e));
      }
    }, q ? 300 : 0);
    return () => clearTimeout(t);
  }, [call, q]);

  const choose = (u: PickableUser) => {
    if (u.member_id) {
      onDone(u.member_id, false);
      return;
    }
    setPicked(prev => (prev?.id === u.id ? null : u));
  };

  const submit = async () => {
    if (!picked) return;
    setSaving(true);
    try {
      const res = await call(t => addMember(t, picked.id));
      showToast(res.created ? '✓ تمت إضافة العضوة' : 'العضوة موجودة بالفعل', true);
      onDone(res.id, res.created);
    } catch (e) {
      showToast(errMsg(e), false);
    } finally {
      setSaving(false);
    }
  };

  const label = (u: PickableUser) => u.name || u.username || u.email || 'بدون اسم';

  return (
    <Modal title="إضافة عضوة" onClose={onClose}>
      <div className={styles.form}>
        <div>
          <label className={shared.label} htmlFor="pick-q">ابحثي عن حسابها</label>
          <input
            id="pick-q"
            className={shared.input}
            type="search"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={q}
            onChange={e => setQ(e.target.value)}
            placeholder="الاسم أو اسم المستخدم أو البريد"
          />
        </div>

        {error && <div className={shared.errorBanner}>⚠️ {error}</div>}

        <div className={styles.pickList} role="listbox" aria-label="الحسابات">
          {results === null ? (
            <div className={shared.hint}>جارٍ التحميل...</div>
          ) : results.length === 0 ? (
            <div className={shared.hint}>لا توجد حسابات بهذا الاسم. يجب أن تنشئ حسابًا في الموقع أولًا.</div>
          ) : (
            results.map(u => (
              <button
                key={u.id}
                type="button"
                role="option"
                aria-selected={picked?.id === u.id}
                className={`${styles.pickRow} ${picked?.id === u.id ? styles.pickRowOn : ''}`}
                onClick={() => choose(u)}
              >
                {u.profile_image ? (
                  <img className={styles.avatar} src={u.profile_image} alt="" />
                ) : (
                  <div className={styles.avatar} aria-hidden>{label(u).charAt(0)}</div>
                )}
                <div className={styles.rowMain}>
                  <div className={styles.rowName}>{label(u)}</div>
                  <div className={styles.rowSub} dir="ltr">
                    {[u.username && `@${u.username}`, u.email].filter(Boolean).join('  ·  ')}
                  </div>
                </div>
                <div className={styles.pickTags}>
                  {!u.has_email && <span className={styles.noEmailTag}>بدون بريد</span>}
                  {u.member_status && <StatusChip status={u.member_status} />}
                </div>
              </button>
            ))
          )}
        </div>

        {picked && !picked.has_email && (
          <div className={styles.noEmailNote}>
            لا يوجد بريد في حساب {label(picked)}، فلن تصلها رسالة الترحيب والإيصال بالبريد. يمكنكِ تنزيلهما كملف PDF من صفحتها ومشاركتهما عبر واتساب.
          </div>
        )}

        <div className={styles.formFooter}>
          <button className={shared.btnPrimary} type="button" disabled={!picked || saving} onClick={() => void submit()}>
            {saving ? <span className={shared.spinner} /> : null} {picked ? `إضافة ${label(picked)}` : 'اختاري حسابًا'}
          </button>
          <button className={shared.btnOutline} type="button" onClick={onClose}>إلغاء</button>
        </div>
        <div className={shared.hint}>بعد الإضافة سجّلي دفعتها لتفعيل العضوية. العضوات الحاليات تفتح صفحتهن عند الضغط.</div>
      </div>
    </Modal>
  );
};

export default AddMemberPicker;
