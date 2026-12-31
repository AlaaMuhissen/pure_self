/**
 * MemberPanel.tsx — admin/community/components
 *
 * Everything about one member: status, dates, payments, periods, private
 * notes and change history, plus the actions (record payment, suspend,
 * revoke, reactivate, void a period, add a note). Every action goes through
 * the API, which writes the audit log.
 */

import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import shared from '../../shared/admin.module.css';
import styles from '../adminCommunity.module.css';
import {
  addNote,
  fetchMemberDetail,
  fetchMemberExtras,
  fetchMemberPlayback,
  liftBan,
  setGrant,
  fetchSettings,
  reactivateMember,
  resendReceipt,
  rejectMember,
  unrejectMember,
  updatePeriod,
  voidPayment as voidPaymentApi,
  type MemberPayment,
  resendWelcome,
  fetchReceiptDocument,
  fetchWelcomeDocument,
  type MemberDocument,
  revokeMember,
  suspendMember,
  voidPeriod,
  type CommunitySettings,
  type MemberDetail,
  type MemberExtras,
  type PlaybackLogEntry,
  type SuspendMode,
} from '../../../community/api';
import {
  ACTION_LABEL,
  METHOD_LABEL,
  errMsg,
  formatDate,
  toDateInput,
  formatDateTime,
  formatMoney,
} from '../../../community/format';
import { useTokenCall } from '../../../community/hooks/useTokenCall';
import { useToast } from '../../dashboard/hooks/useToast';
import Modal from './Modal';
import MemberDocumentModal from './MemberDocumentModal';
import PaymentEditForm from './PaymentEditForm';
import PaymentForm from './PaymentForm';
import StatusChip from './StatusChip';
import { BanForm } from './ModerationTab';

type Sub =
  | { kind: 'payment' }
  | { kind: 'grant' }
  | { kind: 'suspend' }
  | { kind: 'revoke' }
  | { kind: 'reactivate' }
  | { kind: 'ban' }
  | { kind: 'void'; periodId: string; hasPayment: boolean }
  | { kind: 'reject' }
  | { kind: 'editPayment'; payment: MemberPayment }
  | { kind: 'voidPayment'; paymentId: string; hasPeriod: boolean }
  | { kind: 'editPeriod'; periodId: string; startsAt: string; endsAt: string }
  | { kind: 'document'; doc: MemberDocument; fileName: string };

/** "iPhone · Safari" from a user agent, good enough to tell devices apart. */
function deviceLabel(ua: string | null): string {
  if (!ua) return '—';
  const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android'
    : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'جهاز';
  const browser = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox'
    : /Safari\//.test(ua) ? 'Safari' : '';
  return browser ? `${os} · ${browser}` : os;
}

/** Latin letters and digits only: some browsers ignore other file names. */
function asciiName(v: string | null | undefined): string {
  const clean = (v ?? '').split('@')[0].replace(/[^A-Za-z0-9_-]+/g, '').slice(0, 30);
  return clean || 'member';
}

interface Props {
  memberId: string;
  onClose: () => void;
  onChanged: () => void;
}

const MemberPanel: React.FC<Props> = ({ memberId, onClose, onChanged }) => {
  const call = useTokenCall();
  const { showToast } = useToast();

  const [detail, setDetail] = useState<MemberDetail | null>(null);
  const [settings, setSettings] = useState<CommunitySettings | null>(null);
  const [extras, setExtras] = useState<MemberExtras | null>(null);
  const [showGrants, setShowGrants] = useState(false);
  const [playback, setPlayback] = useState<PlaybackLogEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sub, setSub] = useState<Sub | null>(null);
  const [busy, setBusy] = useState(false);

  // Sub-form fields
  const [reason, setReason] = useState('');
  const [mode, setMode] = useState<SuspendMode>('keep_past');
  const [voidPayment, setVoidPayment] = useState(true);
  const [note, setNote] = useState('');
  const [showDeleted, setShowDeleted] = useState(false);
  const [periodStart, setPeriodStart] = useState('');
  const [periodEnd, setPeriodEnd] = useState('');

  const load = useCallback(async () => {
    try {
      setError(null);
      const [d, s, x] = await Promise.all([
        call(t => fetchMemberDetail(t, memberId)),
        call(fetchSettings),
        call(t => fetchMemberExtras(t, memberId)),
      ]);
      setDetail(d);
      setSettings(s);
      setExtras(x);
    } catch (e) {
      setError(errMsg(e));
    }
  }, [call, memberId]);

  useEffect(() => { void load(); }, [load]);

  const openSub = (s: Sub) => {
    if (s.kind === 'editPeriod') {
      setPeriodStart(toDateInput(new Date(s.startsAt)));
      setPeriodEnd(toDateInput(new Date(s.endsAt)));
    }
    setReason('');
    setMode('keep_past');
    setVoidPayment(true);
    setSub(s);
  };

  const afterChange = async (msg: string) => {
    showToast(msg, true);
    setSub(null);
    await load();
    onChanged();
  };

  const run = async (fn: () => Promise<void>, msg: string) => {
    setBusy(true);
    try {
      await fn();
      await afterChange(msg);
    } catch (e) {
      showToast(errMsg(e), false);
    } finally {
      setBusy(false);
    }
  };

  const openDocument = async (load: (t: string) => Promise<MemberDocument>, fileName: string) => {
    setBusy(true);
    try {
      const doc = await call(load);
      setSub({ kind: 'document', doc, fileName });
    } catch (e) {
      showToast(errMsg(e), false);
    } finally {
      setBusy(false);
    }
  };

  const submitNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    await run(async () => {
      await call(t => addNote(t, memberId, note.trim()));
      setNote('');
    }, '✓ تمت إضافة الملاحظة');
  };

  if (error) {
    return (
      <Modal title="العضوة" onClose={onClose} className={styles.panel}>
        <div className={shared.errorBanner}>⚠️ {error}</div>
      </Modal>
    );
  }

  if (!detail || !settings) {
    return (
      <Modal title="العضوة" onClose={onClose} className={styles.panel}>
        <div className={shared.skeleton} style={{ height: 60, marginBottom: 12 }} />
        <div className={shared.skeleton} style={{ height: 120 }} />
      </Modal>
    );
  }

  const m = detail.member;
  const name = m.name || m.username || m.email || 'عضوة';
  const statusKey = m.status === 'active' && m.expiring_soon ? 'expiring' : m.status;
  const canPay = m.status !== 'revoked';
  const canSuspend = m.status !== 'suspended' && m.status !== 'revoked';
  const canReactivate = m.status === 'suspended' || m.status === 'revoked';

  return (
    <Modal title={name} onClose={onClose} className={styles.panel}>
      <div className={styles.panelHead}>
        {m.profile_image ? (
          <img className={styles.avatar} src={m.profile_image} alt="" />
        ) : (
          <div className={styles.avatar} aria-hidden>{name.charAt(0)}</div>
        )}
        <div className={styles.rowMain}>
          <div className={styles.rowSub}>{m.email || (m.username ? `@${m.username}` : '')}</div>
        </div>
        <span className={m.is_new ? styles.newTag : styles.renewTag}>
          {m.is_new ? 'عضوة جديدة' : 'تجدّد اشتراكها'}
        </span>
        <StatusChip status={statusKey} />
      </div>

      {m.status === 'rejected' && (
        <div className={styles.noEmailNote}>
          تم رفض طلبها{m.status_reason ? `: ${m.status_reason}` : '.'} ترى في صفحة المجتمع زر «تواصلي مع الفريق عبر واتساب» بدل زر الانضمام.
          تسجيل دفعة أو تفعيل بدون دفعة يُلغي الرفض.
        </div>
      )}

      {m.status_reason && (m.status === 'suspended' || m.status === 'revoked') && (
        <div className={shared.errorBanner}>
          {m.status === 'suspended'
            ? `موقوفة (${m.suspend_mode === 'keep_past' ? 'ترى المحتوى السابق فقط' : 'لا ترى أي محتوى'}): `
            : 'سبب الإلغاء: '}
          {m.status_reason}
        </div>
      )}

      <div className={styles.facts}>
        <div className={styles.fact}>
          <div className={styles.factLabel}>صالحة حتى</div>
          <div className={styles.factValue}>{formatDate(m.entitled_until)}</div>
        </div>
        <div className={styles.fact}>
          <div className={styles.factLabel}>طلبت الانضمام</div>
          <div className={styles.factValue}>{formatDate(m.requested_at)}</div>
        </div>
        <div className={styles.fact}>
          <div className={styles.factLabel}>عضوة منذ</div>
          <div className={styles.factValue}>{formatDate(m.joined_at)}</div>
        </div>
        <div className={styles.fact}>
          <div className={styles.factLabel}>وافقت على الشروط</div>
          <div className={styles.factValue}>{m.terms_accepted_at ? formatDate(m.terms_accepted_at) : 'لا'}</div>
        </div>
      </div>

      {!m.email && (
        <div className={styles.noEmailNote}>
          لا يوجد بريد إلكتروني في حسابها، فلن تصلها رسائل البريد (الترحيب، الإيصال، دعوات اللقاءات). شاركي معها الترحيب والإيصال كملف PDF عبر واتساب.
        </div>
      )}

      {extras?.ban && (
        <div className={shared.errorBanner}>
          ممنوعة من التعليق {extras.ban.until ? `حتى ${formatDate(extras.ban.until)}` : 'حتى رفع المنع'}: {extras.ban.reason}
        </div>
      )}

      <div className={styles.actions}>
        {m.status === 'pending' && (
          <button className={shared.btnOutline} onClick={() => openSub({ kind: 'reject' })}>رفض الطلب</button>
        )}
        {m.status === 'rejected' && (
          <button className={shared.btnOutline} disabled={busy}
            onClick={() => void run(() => call(t => unrejectMember(t, memberId)), '✓ عاد الطلب إلى «بانتظار التفعيل»')}>
            التراجع عن الرفض
          </button>
        )}
        {canPay && (
          <>
            <button className={shared.btnPrimary} onClick={() => openSub({ kind: 'payment' })}>
              تسجيل دفعة
            </button>
            <button className={shared.btnOutline} onClick={() => openSub({ kind: 'grant' })}>
              {m.status === 'active' ? 'تمديد بدون دفعة' : 'تفعيل بدون دفعة'}
            </button>
          </>
        )}
        {m.status === 'active' && (
          <>
            <button className={shared.btnOutline} disabled={busy}
              onClick={() => void openDocument(t => fetchWelcomeDocument(t, memberId), `welcome-${asciiName(m.username || m.email)}`)}>
              رسالة الترحيب (PDF)
            </button>
            {m.email && (
              <button className={shared.btnOutline} disabled={busy}
                onClick={() => void run(async () => { await call(t => resendWelcome(t, memberId)); }, '✓ أُرسلت رسالة الترحيب بالبريد')}>
                إرسال الترحيب بالبريد
              </button>
            )}
          </>
        )}
        {canSuspend && (
          <button className={shared.btnOutline} onClick={() => openSub({ kind: 'suspend' })}>إيقاف مؤقت</button>
        )}
        {canReactivate && (
          <button className={shared.btnOutline} onClick={() => openSub({ kind: 'reactivate' })}>إعادة التفعيل</button>
        )}
        {extras && (extras.ban ? (
          <button className={shared.btnOutline} disabled={busy}
            onClick={() => void run(() => call(t => liftBan(t, extras.ban!.id)), '✓ تم رفع المنع')}>
            رفع منع التعليق
          </button>
        ) : (
          <button className={shared.btnOutline} onClick={() => openSub({ kind: 'ban' })}>منع من التعليق</button>
        ))}
        {m.status !== 'revoked' && (
          <button className={shared.btnDelete} onClick={() => openSub({ kind: 'revoke' })}>إلغاء العضوية</button>
        )}
      </div>

      <section className={styles.section}>
        <div className={styles.sectionHead}>الدفعات</div>
        {detail.payments.length === 0 ? (
          <div className={shared.hint}>لا توجد دفعات مسجّلة.</div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr><th>التاريخ</th><th>المبلغ</th><th>الطريقة</th><th>الإيصال</th><th></th></tr>
              </thead>
              <tbody>
                {detail.payments.filter(p => showDeleted || !p.voided_at).map(p => (
                  <tr key={p.id} className={p.voided_at ? styles.voided : ''} title={p.void_reason ?? p.notes ?? ''}>
                    <td>{formatDate(p.paid_at)}</td>
                    <td>{formatMoney(p.amount, p.currency)}</td>
                    <td>{p.method === 'other' && p.method_detail ? p.method_detail : METHOD_LABEL[p.method]}{p.reference ? ` · ${p.reference}` : ''}</td>
                    <td>
                      {!p.voided_at && p.amount > 0 ? (
                        <span className={styles.cellActions}>
                          <button
                            className={styles.linkBtn}
                            disabled={busy}
                            onClick={() => void openDocument(t => fetchReceiptDocument(t, memberId, p.id), `receipt-${p.receipt_no ? `LS-${String(p.receipt_no).padStart(6, '0')}` : p.id.slice(0, 8)}`)}
                          >
                            PDF
                          </button>
                          {m.email && (
                            <button
                              className={styles.linkBtn}
                              disabled={busy}
                              title={p.receipt_sent_at ? `أُرسل بالبريد في ${formatDate(p.receipt_sent_at)}` : 'لم يُرسل بالبريد بعد'}
                              onClick={() => void run(async () => { await call(t => resendReceipt(t, memberId, p.id)); }, '✓ أُرسل الإيصال')}
                            >
                              {p.receipt_sent_at ? 'إعادة الإرسال' : 'إرسال بالبريد'}
                            </button>
                          )}
                        </span>
                      ) : (
                        <span className={shared.hint}>{p.voided_at ? 'محذوفة' : '—'}</span>
                      )}
                    </td>
                    <td>
                      {!p.voided_at && (
                        <span className={styles.cellActions}>
                          <button className={styles.linkBtn} onClick={() => openSub({ kind: 'editPayment', payment: p })}>تعديل</button>
                          <button className={styles.linkDanger}
                            onClick={() => openSub({ kind: 'voidPayment', paymentId: p.id, hasPeriod: detail.periods.some(x => x.payment_id === p.id && !x.voided_at) })}>
                            حذف
                          </button>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>فترات الاشتراك</div>
        {detail.periods.length === 0 ? (
          <div className={shared.hint}>لا توجد فترات بعد.</div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr><th>من</th><th>إلى</th><th></th></tr>
              </thead>
              <tbody>
                {detail.periods.filter(p => showDeleted || !p.voided_at).map(p => (
                  <tr key={p.id} className={p.voided_at ? styles.voided : ''} title={p.void_reason ?? ''}>
                    <td>{formatDate(p.starts_at)}</td>
                    <td>
                      {formatDate(p.ends_at)}
                      {!p.payment_id && <div className={shared.hint}>بدون دفعة</div>}
                    </td>
                    <td>
                      {p.voided_at ? (
                        <span className={shared.hint}>محذوفة</span>
                      ) : (
                        <span className={styles.cellActions}>
                          <button className={styles.linkBtn}
                            onClick={() => openSub({ kind: 'editPeriod', periodId: p.id, startsAt: p.starts_at, endsAt: p.ends_at })}>
                            تعديل
                          </button>
                          <button className={styles.linkDanger}
                            onClick={() => openSub({ kind: 'void', periodId: p.id, hasPayment: Boolean(p.payment_id) })}>
                            حذف
                          </button>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {(detail.payments.filter(p => p.voided_at).length + detail.periods.filter(p => p.voided_at).length) > 0 && (
        <button className={styles.linkBtn} style={{ marginBottom: 16 }} onClick={() => setShowDeleted(v => !v)}>
          {showDeleted ? 'إخفاء المحذوفة' : `عرض المحذوفة (${(detail.payments.filter(p => p.voided_at).length + detail.periods.filter(p => p.voided_at).length)})`}
        </button>
      )}

      {extras && extras.grantable_posts.length > 0 && (
        <section className={styles.section}>
          <div className={styles.sectionHead}>
            منح منشورات بعد نهاية اشتراكها{' '}
            <button className={styles.linkBtn} style={{ color: '#860f23' }} onClick={() => setShowGrants(v => !v)}>
              {showGrants ? 'إخفاء' : `عرض (${extras.grantable_posts.length})`}
            </button>
          </div>
          {showGrants && (
            <>
              <div className={shared.hint}>للاستثناءات فقط: تفتح لها منشورًا واحدًا دون تمديد اشتراكها.</div>
              {extras.grantable_posts.map(p => (
                <div key={p.id} className={styles.grantRow}>
                  <span>{p.title} · {formatDate(p.publish_at)}</span>
                  <button className={p.granted ? shared.btnDelete : shared.btnEdit} disabled={busy}
                    onClick={() => void run(() => call(t => setGrant(t, memberId, p.id, !p.granted)),
                      p.granted ? '✓ تم سحب المنشور' : '✓ تم منح المنشور')}>
                    {p.granted ? 'سحب' : 'منح'}
                  </button>
                </div>
              ))}
            </>
          )}
        </section>
      )}

      <section className={styles.section}>
        <div className={styles.sectionHead}>ملاحظات خاصة</div>
        {detail.notes.map(n => (
          <div key={n.id} className={styles.note}>
            {n.body}
            <div className={styles.noteMeta}>{n.author_name ?? '—'} · {formatDateTime(n.created_at)}</div>
          </div>
        ))}
        <form className={styles.inlineForm} onSubmit={submitNote}>
          <textarea
            className={shared.textarea}
            value={note}
            maxLength={4000}
            onChange={e => setNote(e.target.value)}
            placeholder="ملاحظة لا تراها العضوة..."
            aria-label="ملاحظة جديدة"
          />
          <button className={shared.btnOutline} type="submit" disabled={busy || !note.trim()}>إضافة</button>
        </form>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>
          آخر المشاهدات{' '}
          {playback === null && (
            <button className={styles.linkBtn} style={{ color: '#860f23' }}
              onClick={() => call(t => fetchMemberPlayback(t, memberId)).then(setPlayback).catch(e => showToast(errMsg(e), false))}>
              عرض
            </button>
          )}
        </div>
        {playback && (playback.length === 0 ? (
          <div className={shared.hint}>لم تشاهد أي فيديو بعد.</div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead><tr><th>الوقت</th><th>الفيديو</th><th>IP</th><th>الجهاز</th><th>انتهت</th></tr></thead>
              <tbody>
                {playback.map(p => (
                  <tr key={p.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(p.started_at)}</td>
                    <td>{p.title}</td>
                    <td dir="ltr">{p.ip ?? '—'}</td>
                    <td title={p.user_agent ?? ''}>{deviceLabel(p.user_agent)}</td>
                    <td>{p.ended_reason === 'replaced' ? 'جهاز آخر' : p.ended_reason === 'revoked' ? 'إيقاف' : p.ended_reason === 'timeout' ? 'انقطاع' : p.ended_reason === 'closed' ? 'أُغلقت' : 'تعمل'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHead}>سجل التغييرات</div>
        <ul className={styles.timeline}>
          {detail.activity.map(a => (
            <li key={a.id}>
              <span>{ACTION_LABEL[a.action] ?? a.action} · {a.actor_name ?? '—'}</span>
              <span>{formatDateTime(a.created_at)}</span>
            </li>
          ))}
        </ul>
      </section>

      <AnimatePresence>
        {sub?.kind === 'payment' && (
          <Modal title={`تسجيل دفعة: ${name}`} onClose={() => setSub(null)}>
            <PaymentForm
              memberId={memberId}
              entitledUntil={m.entitled_until}
              settings={settings}
              onCancel={() => setSub(null)}
              onDone={active => void afterChange(active ? '✓ تم تسجيل الدفعة وتفعيل العضوية، وأُرسلت رسالة الترحيب' : '✓ تم تسجيل الدفعة')}
            />
          </Modal>
        )}

        {sub?.kind === 'grant' && (
          <Modal title={`${m.status === 'active' ? 'تمديد' : 'تفعيل'} بدون دفعة: ${name}`} onClose={() => setSub(null)}>
            <PaymentForm
              mode="grant"
              memberId={memberId}
              entitledUntil={m.entitled_until}
              settings={settings}
              onCancel={() => setSub(null)}
              onDone={active => void afterChange(active ? '✓ تم تفعيل العضوية، وأُرسلت رسالة الترحيب' : '✓ تم تمديد الاشتراك')}
            />
          </Modal>
        )}

        {sub?.kind === 'suspend' && (
          <Modal title="إيقاف العضوية مؤقتًا" onClose={() => setSub(null)}>
            <form
              className={styles.form}
              onSubmit={e => {
                e.preventDefault();
                void run(() => call(t => suspendMember(t, memberId, mode, reason.trim())), '✓ تم إيقاف العضوية');
              }}
            >
              <div className={styles.radioRow} role="radiogroup">
                {([
                  ['keep_past', 'ترى المحتوى السابق فقط', 'يبقى لها ما نُشر حتى اليوم، ولا ترى الجديد ولا تستطيع التعليق.'],
                  ['block_all', 'إيقاف كامل', 'لا ترى أي محتوى حتى تعيدي تفعيلها.'],
                ] as const).map(([value, title, desc]) => (
                  <label key={value} className={`${styles.radio} ${mode === value ? styles.radioChecked : ''}`}>
                    <input type="radio" name="mode" checked={mode === value} onChange={() => setMode(value)} />
                    <span><strong>{title}</strong><br />{desc}</span>
                  </label>
                ))}
              </div>
              <div>
                <label className={shared.label} htmlFor="sus-reason">السبب</label>
                <textarea id="sus-reason" className={shared.textarea} style={{ minHeight: 70 }} required minLength={2}
                  maxLength={500} value={reason} onChange={e => setReason(e.target.value)} />
              </div>
              <div className={styles.formFooter}>
                <button className={shared.btnPrimary} type="submit" disabled={busy || reason.trim().length < 2}>
                  {busy ? <span className={shared.spinner} /> : null} إيقاف
                </button>
                <button className={shared.btnOutline} type="button" onClick={() => setSub(null)}>إلغاء</button>
              </div>
            </form>
          </Modal>
        )}

        {sub?.kind === 'ban' && extras && (
          <Modal title={`منع ${name} من التعليق`} onClose={() => setSub(null)}>
            <BanForm userId={extras.user_id} name={name} onCancel={() => setSub(null)}
              onDone={() => void afterChange('✓ تم المنع')} />
          </Modal>
        )}

        {sub?.kind === 'revoke' && (
          <Modal title="إلغاء العضوية" onClose={() => setSub(null)}>
            <form
              className={styles.form}
              onSubmit={e => {
                e.preventDefault();
                void run(() => call(t => revokeMember(t, memberId, reason.trim())), '✓ تم إلغاء العضوية');
              }}
            >
              <p className={shared.hint} style={{ fontSize: '0.84rem' }}>
                لن ترى {name} أي محتوى ولن تستطيع التعليق. سجل الدفعات يبقى محفوظًا، ويمكنكِ إعادة تفعيلها لاحقًا.
              </p>
              <div>
                <label className={shared.label} htmlFor="rev-reason">السبب</label>
                <textarea id="rev-reason" className={shared.textarea} style={{ minHeight: 70 }} required minLength={2}
                  maxLength={500} value={reason} onChange={e => setReason(e.target.value)} />
              </div>
              <div className={styles.formFooter}>
                <button className={shared.btnDanger} type="submit" disabled={busy || reason.trim().length < 2}>
                  {busy ? <span className={shared.spinner} /> : null} إلغاء العضوية
                </button>
                <button className={shared.btnOutline} type="button" onClick={() => setSub(null)}>رجوع</button>
              </div>
            </form>
          </Modal>
        )}

        {sub?.kind === 'document' && (
          <MemberDocumentModal doc={sub.doc} fileName={sub.fileName} onClose={() => setSub(null)} />
        )}

        {sub?.kind === 'reactivate' && (
          <Modal title="إعادة التفعيل" onClose={() => setSub(null)}>
            <div className={styles.form}>
              <p className={shared.hint} style={{ fontSize: '0.84rem' }}>
                ستعود حالة العضوية حسب فترات الاشتراك المدفوعة: فعّالة إن كان لديها اشتراك ساري، أو منتهية، أو بانتظار التفعيل.
              </p>
              <div className={styles.formFooter}>
                <button
                  className={shared.btnPrimary}
                  disabled={busy}
                  onClick={() => void run(() => call(t => reactivateMember(t, memberId)), '✓ تمت إعادة التفعيل')}
                >
                  {busy ? <span className={shared.spinner} /> : null} إعادة التفعيل
                </button>
                <button className={shared.btnOutline} onClick={() => setSub(null)}>رجوع</button>
              </div>
            </div>
          </Modal>
        )}

        {sub?.kind === 'void' && (
          <Modal title="حذف فترة اشتراك" onClose={() => setSub(null)}>
            <form
              className={styles.form}
              onSubmit={e => {
                e.preventDefault();
                const { periodId, hasPayment } = sub;
                void run(
                  () => call(t => voidPeriod(t, memberId, periodId, reason.trim(), hasPayment && voidPayment)),
                  '✓ تم حذف الفترة',
                );
              }}
            >
              <p className={shared.hint} style={{ fontSize: '0.84rem' }}>
                تختفي الفترة من صفحتها، ويبقى سجلّها محفوظًا (يظهر عند «عرض المحذوفة»).
              </p>
              {sub.hasPayment && (
                <label className={styles.check}>
                  <input type="checkbox" checked={voidPayment} onChange={e => setVoidPayment(e.target.checked)} />
                  حذف الدفعة المرتبطة أيضًا (لا تُحسب في الإيرادات)
                </label>
              )}
              <div>
                <label className={shared.label} htmlFor="void-reason">السبب</label>
                <textarea id="void-reason" className={shared.textarea} style={{ minHeight: 70 }} required minLength={2}
                  maxLength={500} value={reason} onChange={e => setReason(e.target.value)} />
              </div>
              <div className={styles.formFooter}>
                <button className={shared.btnDanger} type="submit" disabled={busy || reason.trim().length < 2}>
                  {busy ? <span className={shared.spinner} /> : null} حذف الفترة
                </button>
                <button className={shared.btnOutline} type="button" onClick={() => setSub(null)}>رجوع</button>
              </div>
            </form>
          </Modal>
        )}
        {sub?.kind === 'reject' && (
          <Modal title={`رفض طلب ${name}`} onClose={() => setSub(null)}>
            <form className={styles.form} onSubmit={e => {
              e.preventDefault();
              void run(() => call(t => rejectMember(t, memberId, reason.trim() || null)), '✓ تم رفض الطلب');
            }}>
              <p className={shared.hint} style={{ fontSize: '0.84rem' }}>
                ترى في صفحة المجتمع «تواصلي مع الفريق عبر واتساب» برسالة الرفض من الإعدادات. يمكنكِ التراجع لاحقًا.
              </p>
              <div>
                <label className={shared.label} htmlFor="reject-reason">السبب (خاص بالإدارة، اختياري)</label>
                <textarea id="reject-reason" className={shared.textarea} style={{ minHeight: 70 }} maxLength={500}
                  value={reason} onChange={e => setReason(e.target.value)} />
              </div>
              <div className={styles.formFooter}>
                <button className={shared.btnDanger} type="submit" disabled={busy}>
                  {busy ? <span className={shared.spinner} /> : null} رفض الطلب
                </button>
                <button className={shared.btnOutline} type="button" onClick={() => setSub(null)}>رجوع</button>
              </div>
            </form>
          </Modal>
        )}

        {sub?.kind === 'editPayment' && (
          <Modal title="تعديل الدفعة" onClose={() => setSub(null)}>
            <PaymentEditForm memberId={memberId} payment={sub.payment}
              onCancel={() => setSub(null)} onDone={() => void afterChange('✓ تم تعديل الدفعة')} />
          </Modal>
        )}

        {sub?.kind === 'voidPayment' && (
          <Modal title="حذف الدفعة" onClose={() => setSub(null)}>
            <form className={styles.form} onSubmit={e => {
              e.preventDefault();
              const { paymentId, hasPeriod } = sub;
              void run(() => call(t => voidPaymentApi(t, memberId, paymentId, reason.trim(), hasPeriod && voidPayment)), '✓ تم حذف الدفعة');
            }}>
              <p className={shared.hint} style={{ fontSize: '0.84rem' }}>
                تختفي الدفعة من صفحتها ولا تُحسب في الإيرادات، ويبقى سجلّها محفوظًا (يظهر عند «عرض المحذوفة»).
              </p>
              {sub.hasPeriod && (
                <label className={styles.check}>
                  <input type="checkbox" checked={voidPayment} onChange={e => setVoidPayment(e.target.checked)} />
                  حذف فترة الاشتراك التي دفعت مقابلها أيضًا
                </label>
              )}
              <div>
                <label className={shared.label} htmlFor="void-pay-reason">السبب</label>
                <textarea id="void-pay-reason" className={shared.textarea} style={{ minHeight: 70 }} required minLength={2}
                  maxLength={500} value={reason} onChange={e => setReason(e.target.value)} />
              </div>
              <div className={styles.formFooter}>
                <button className={shared.btnDanger} type="submit" disabled={busy || reason.trim().length < 2}>
                  {busy ? <span className={shared.spinner} /> : null} حذف الدفعة
                </button>
                <button className={shared.btnOutline} type="button" onClick={() => setSub(null)}>رجوع</button>
              </div>
            </form>
          </Modal>
        )}

        {sub?.kind === 'editPeriod' && (
          <Modal title="تعديل فترة الاشتراك" onClose={() => setSub(null)}>
            <form className={styles.form} onSubmit={e => {
              e.preventDefault();
              const [ys, ms, ds] = periodStart.split('-').map(Number);
              const [ye, me, de] = periodEnd.split('-').map(Number);
              const start = new Date(sub.startsAt); start.setFullYear(ys, ms - 1, ds);
              const end = new Date(sub.endsAt); end.setFullYear(ye, me - 1, de);
              if (end <= start) { showToast('يجب أن ينتهي الاشتراك بعد تاريخ بدايته.', false); return; }
              void run(async () => {
                await call(t => updatePeriod(t, memberId, sub.periodId, { starts_at: start.toISOString(), ends_at: end.toISOString() }));
              }, '✓ تم تعديل الفترة');
            }}>
              <div className={styles.grid2}>
                <div>
                  <label className={shared.label} htmlFor="per-start">يبدأ في</label>
                  <input id="per-start" className={shared.input} type="date" required value={periodStart} onChange={e => setPeriodStart(e.target.value)} />
                </div>
                <div>
                  <label className={shared.label} htmlFor="per-end">ينتهي في</label>
                  <input id="per-end" className={shared.input} type="date" required value={periodEnd} onChange={e => setPeriodEnd(e.target.value)} />
                </div>
              </div>
              <div className={shared.hint}>حالة العضوية تتحدّث حسب التواريخ الجديدة.</div>
              <div className={styles.formFooter}>
                <button className={shared.btnPrimary} type="submit" disabled={busy}>
                  {busy ? <span className={shared.spinner} /> : null} حفظ
                </button>
                <button className={shared.btnOutline} type="button" onClick={() => setSub(null)}>رجوع</button>
              </div>
            </form>
          </Modal>
        )}
      </AnimatePresence>
    </Modal>
  );
};

export default MemberPanel;
