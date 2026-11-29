/**
 * AnalyticsTab.tsx — admin/community/components/analytics
 *
 * GET /admin/community/analytics for a date range: paying members over time,
 * revenue, renewals, member activity, top posts and videos. One range control
 * scopes every number on the tab. Each chart's numbers are also available as
 * a table.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import shared from '../../../shared/admin.module.css';
import styles from '../../adminCommunity.module.css';
import a from './analytics.module.css';
import { fetchAnalytics, type AnalyticsBucket, type CommunityAnalytics } from '../../../../community/api';
import { errMsg, formatDate, formatDuration, formatMoney, POST_TYPE_LABEL } from '../../../../community/format';
import { useTokenCall } from '../../../../community/hooks/useTokenCall';
import TimeChart, { type ChartPoint } from './TimeChart';

type Preset = '30d' | '90d' | '12m' | 'custom';

const PRESETS: { id: Preset; label: string }[] = [
  { id: '30d', label: 'آخر 30 يومًا' },
  { id: '90d', label: 'آخر 90 يومًا' },
  { id: '12m', label: 'آخر 12 شهرًا' },
  { id: 'custom', label: 'فترة محددة' },
];

function isoDay(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function presetRange(p: Exclude<Preset, 'custom'>): { from: string; to: string } {
  const to = new Date();
  const from = new Date(to);
  if (p === '30d') from.setDate(from.getDate() - 29);
  else if (p === '90d') from.setDate(from.getDate() - 89);
  else { from.setMonth(from.getMonth() - 11); from.setDate(1); }
  return { from: isoDay(from), to: isoDay(to) };
}

const monthShort = new Intl.DateTimeFormat('ar', { calendar: 'gregory', numberingSystem: 'latn', month: 'short', timeZone: 'UTC' });
const monthLong = new Intl.DateTimeFormat('ar', { calendar: 'gregory', numberingSystem: 'latn', month: 'long', year: 'numeric', timeZone: 'UTC' });
const dayLong = new Intl.DateTimeFormat('ar', { calendar: 'gregory', numberingSystem: 'latn', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

function bucketLabels(b: AnalyticsBucket, bucket: 'day' | 'month') {
  const d = new Date(`${b.start}T00:00:00Z`);
  if (bucket === 'month') return { label: monthShort.format(d), title: monthLong.format(d) };
  return { label: `${d.getUTCDate()}/${d.getUTCMonth() + 1}`, title: dayLong.format(d) };
}

const num = (n: number) => n.toLocaleString('en-US');

/** Arabic count wording for "member": عضوة، عضوتان، 3 عضوات، 11 عضوة */
function membersWord(n: number): string {
  if (n === 1) return 'عضوة واحدة';
  if (n === 2) return 'عضوتان';
  if (n >= 3 && n <= 10) return `${n} عضوات`;
  return `${num(n)} عضوة`;
}

const Stat: React.FC<{ label: string; value: React.ReactNode; sub?: React.ReactNode }> = ({ label, value, sub }) => (
  <div className={styles.stat}>
    <div className={styles.statLabel}>{label}</div>
    <div className={styles.statValue}>{value}</div>
    {sub && <div className={styles.statSub}>{sub}</div>}
  </div>
);

const ChartCard: React.FC<{ title: string; note?: string; children: React.ReactNode }> = ({ title, note, children }) => (
  <section className={a.chartCard}>
    <div className={a.chartTitle}>{title}</div>
    {note && <div className={shared.hint}>{note}</div>}
    {children}
  </section>
);

const AnalyticsTab: React.FC = () => {
  const call = useTokenCall();
  const [preset, setPreset] = useState<Preset>('30d');
  const [custom, setCustom] = useState(() => presetRange('90d'));
  const [data, setData] = useState<CommunityAnalytics | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showTable, setShowTable] = useState(false);
  const reqId = useRef(0);

  const range = preset === 'custom' ? custom : presetRange(preset);
  const customInvalid = preset === 'custom' && (!custom.from || !custom.to || custom.from > custom.to);

  useEffect(() => {
    if (customInvalid) return;
    const id = ++reqId.current;
    setLoading(true);
    call(t => fetchAnalytics(t, range.from, range.to))
      .then(d => { if (id === reqId.current) { setData(d); setError(null); } })
      .catch(e => { if (id === reqId.current) setError(errMsg(e)); })
      .finally(() => { if (id === reqId.current) setLoading(false); });
    // range is derived from preset/custom; re-run when they change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [call, preset, custom.from, custom.to, customInvalid]);

  const charts = useMemo(() => {
    if (!data) return null;
    const pts = (pick: (b: AnalyticsBucket) => number | null): ChartPoint[] =>
      data.series.map(b => ({ key: b.start, ...bucketLabels(b, data.range.bucket), value: pick(b) }));
    const currencies = data.summary.revenue.map(r => r.currency);
    return {
      paying: pts(b => b.paying_members),
      active: pts(b => b.active_members),
      minutes: pts(b => b.minutes_watched),
      revenue: currencies.map(c => ({ currency: c, points: pts(b => b.revenue[c] ?? 0) })),
    };
  }, [data]);

  const S = data?.summary;
  const E = data?.engagement;
  const unit = data?.range.bucket === 'month' ? 'شهر' : 'يوم';

  return (
    <div>
      {/* One row of filters, scoping everything below */}
      <div className={a.filters}>
        <div className={`${styles.segmented} ${a.presets}`} role="radiogroup" aria-label="الفترة">
          {PRESETS.map(p => (
            <button key={p.id} role="radio" aria-checked={preset === p.id}
              className={`${styles.segment} ${preset === p.id ? styles.segmentOn : ''}`}
              onClick={() => setPreset(p.id)}>
              {p.label}
            </button>
          ))}
        </div>
        {preset === 'custom' && (
          <div className={a.customRange}>
            <label>
              <span>من</span>
              <input type="date" className={shared.input} value={custom.from} max={custom.to || undefined}
                onChange={e => setCustom(c => ({ ...c, from: e.target.value }))} />
            </label>
            <label>
              <span>إلى</span>
              <input type="date" className={shared.input} value={custom.to} min={custom.from || undefined}
                onChange={e => setCustom(c => ({ ...c, to: e.target.value }))} />
            </label>
          </div>
        )}
        {loading && data && <span className={shared.hint}>جارٍ التحديث…</span>}
      </div>

      {customInvalid && <div className={shared.errorBanner}>تاريخ البداية يجب أن يكون قبل تاريخ النهاية.</div>}
      {error && <div className={shared.errorBanner}>⚠️ {error}</div>}

      {!data ? (
        !error && (
          <>
            <div className={styles.stats}>{[0, 1, 2, 3].map(i => <div key={i} className={shared.skeleton} style={{ height: 92 }} />)}</div>
            <div className={shared.skeleton} style={{ height: 260 }} />
          </>
        )
      ) : (
        <div className={a.body} style={{ opacity: loading ? 0.55 : 1 }} aria-busy={loading}>
          <div className={shared.hint} style={{ marginBottom: 10 }}>
            {formatDate(`${data.range.from}T12:00:00Z`)} إلى {formatDate(`${data.range.to}T12:00:00Z`)} · مجمّعة حسب ال{unit} · بتوقيت {data.range.timezone}
          </div>

          <div className={styles.stats}>
            <Stat label="مشتركات الآن" value={num(S!.paying_now)} sub={S!.paying_at_start ? `${membersWord(S!.paying_at_start)} في بداية الفترة` : 'لا مشتركات في بداية الفترة'} />
            <Stat label="عضوات جديدات" value={num(S!.new_members)} sub="أول تفعيل خلال الفترة" />
            <Stat
              label="الإيرادات"
              value={S!.revenue.length ? (
                <span className={a.moneyList}>
                  {S!.revenue.map(r => <span key={r.currency}>{formatMoney(r.amount, r.currency)}</span>)}
                </span>
              ) : '0'}
              sub={`${num(S!.payments)} دفعة، منها ${num(S!.renewal_payments)} تجديد`}
            />
            <Stat
              label="نسبة التجديد"
              value={S!.renewal_rate === null ? '—' : `${S!.renewal_rate}%`}
              sub={S!.renewals_due ? `جدّدت ${num(S!.renewals_done)} من ${num(S!.renewals_due)} انتهت فتراتهن` : 'لم تنتهِ فترات خلال هذه المدة'}
            />
            <Stat label="انتهى اشتراكهن" value={num(S!.lapsed)} sub="ولم يجدّدن بعد" />
            <Stat label="عضوات تفاعلن" value={num(E!.active_members)} sub="فتحن منشورًا أو فيديو أو علّقن أو أعجبن" />
          </div>

          <div className={a.toolbar}>
            <button className={shared.btnEdit} onClick={() => setShowTable(s => !s)} aria-pressed={showTable}>
              {showTable ? 'عرض الرسوم' : 'عرض كجدول'}
            </button>
          </div>

          {showTable ? (
            <div className={`${styles.tableWrap} ${a.chartCard}`}>
              <table className={styles.table}>
                <caption className={a.srOnly}>أرقام الفترة حسب ال{unit}</caption>
                <thead>
                  <tr>
                    <th>ال{unit}</th><th>مشتركات</th><th>جديدات</th><th>دفعات</th>
                    {S!.revenue.map(r => <th key={r.currency}>إيرادات {r.currency}</th>)}
                    <th>تفاعلن</th><th>دقائق المشاهدة</th>
                  </tr>
                </thead>
                <tbody>
                  {data.series.map(b => (
                    <tr key={b.start}>
                      <td>{bucketLabels(b, data.range.bucket).title}</td>
                      <td>{b.paying_members ?? '—'}</td>
                      <td>{b.new_members}</td>
                      <td>{b.payments}</td>
                      {S!.revenue.map(r => <td key={r.currency}>{num(b.revenue[r.currency] ?? 0)}</td>)}
                      <td>{b.active_members}</td>
                      <td>{num(b.minutes_watched)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className={a.chartGrid}>
              <ChartCard title="المشتركات" note={`عدد العضوات بفترة مدفوعة في نهاية كل ${unit}`}>
                <TimeChart kind="line" points={charts!.paying} format={v => membersWord(v)} ariaLabel="المشتركات عبر الزمن" />
              </ChartCard>
              {charts!.revenue.length === 0 ? (
                <ChartCard title="الإيرادات">
                  <div className={styles.empty}>لا توجد دفعات في هذه الفترة.</div>
                </ChartCard>
              ) : (
                charts!.revenue.map(r => (
                  <ChartCard key={r.currency} title={charts!.revenue.length > 1 ? `الإيرادات (${r.currency})` : 'الإيرادات'}
                    note={charts!.revenue.length > 1 ? 'كل عملة في رسم منفصل، دون تحويل' : undefined}>
                    <TimeChart kind="column" points={r.points} format={v => formatMoney(v, r.currency)} ariaLabel={`الإيرادات بعملة ${r.currency}`} />
                  </ChartCard>
                ))
              )}
              <ChartCard title="عضوات تفاعلن" note={`عدد العضوات المختلفات في كل ${unit}`}>
                <TimeChart kind="column" points={charts!.active} format={v => membersWord(v)} ariaLabel="العضوات المتفاعلات" />
              </ChartCard>
              <ChartCard title="دقائق المشاهدة" note="وقت التشغيل الفعلي، دون الإيقاف المؤقت والتقديم السريع">
                <TimeChart kind="column" points={charts!.minutes} format={v => `${num(v)} دقيقة`} ariaLabel="دقائق المشاهدة" />
              </ChartCard>
            </div>
          )}

          <section className={shared.sectionCard}>
            <div className={shared.sectionTitle}>التفاعل في الفترة</div>
            <div className={a.inlineStats}>
              <span><strong>{num(E!.views)}</strong> مشاهدة منشور</span>
              <span><strong>{num(E!.likes)}</strong> إعجاب</span>
              <span><strong>{num(E!.comments)}</strong> تعليق</span>
              <span><strong>{num(E!.plays)}</strong> تشغيل فيديو</span>
              <span><strong>{num(E!.completions)}</strong> فيديو مكتمل</span>
              <span><strong>{num(E!.minutes_watched)}</strong> دقيقة مشاهدة</span>
            </div>
            <div className={shared.hint}>تُحسب العضوات فقط، دون الإدارة والمختصات. التعليقات المخفية لا تُحسب.</div>
          </section>

          <section className={shared.sectionCard}>
            <div className={shared.sectionTitle}>أكثر المنشورات مشاهدة</div>
            <div className={shared.hint} style={{ marginBottom: 8 }}>المنشورات التي نُشرت خلال الفترة، مع تفاعلها حتى الآن.</div>
            {data.top_posts.length === 0 ? (
              <div className={styles.empty}>لم يُنشر شيء خلال هذه الفترة.</div>
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead><tr><th>المنشور</th><th>النوع</th><th>النشر</th><th>مشاهدات</th><th>إعجابات</th><th>تعليقات</th></tr></thead>
                  <tbody>
                    {data.top_posts.map(p => (
                      <tr key={p.id}>
                        <td>{p.title}</td>
                        <td>{p.is_video ? 'فيديو' : POST_TYPE_LABEL[p.type]}</td>
                        <td>{formatDate(p.publish_at)}</td>
                        <td>{num(p.views)}</td>
                        <td>{num(p.likes)}</td>
                        <td>{num(p.comments)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className={shared.sectionCard}>
            <div className={shared.sectionTitle}>الفيديوهات</div>
            <div className={shared.hint} style={{ marginBottom: 8 }}>
              المشاهدات والإكمال منذ النشر؛ الدقائق خلال الفترة. يُعدّ الفيديو مكتملًا عند مشاهدة 90% منه.
            </div>
            {data.videos.length === 0 ? (
              <div className={styles.empty}>لا توجد فيديوهات منشورة بعد.</div>
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead><tr><th>الفيديو</th><th>المدة</th><th>شاهدنه</th><th>أكملنه</th><th>متوسط ما شوهد</th><th>دقائق في الفترة</th></tr></thead>
                  <tbody>
                    {data.videos.map(v => (
                      <tr key={v.id}>
                        <td>{v.title}</td>
                        <td dir="ltr">{formatDuration(v.duration_seconds)}</td>
                        <td>{num(v.watchers)}</td>
                        <td>{v.watchers ? `${num(v.completed)} (${Math.round((100 * v.completed) / v.watchers)}%)` : '—'}</td>
                        <td>
                          {v.watchers ? (
                            <span className={a.meter} aria-label={`${v.avg_percent}%`}>
                              <span className={a.meterTrack}><span className={a.meterFill} style={{ width: `${v.avg_percent}%` }} /></span>
                              <span>{v.avg_percent}%</span>
                            </span>
                          ) : '—'}
                        </td>
                        <td>{num(v.minutes_in_range)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

export default AnalyticsTab;
