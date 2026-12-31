/**
 * CommunityPage.tsx — features/community/page
 *
 * /community
 *   - Visitors, pending, revoked and fully suspended members see the landing
 *     page: what the community offers, the price, the terms and Join.
 *   - Members with access (active, lapsed with past content, suspended with
 *     past content, and admins) see their membership card, "continue
 *     watching", and either the feed or the video library (?view=videos).
 *
 * Access is decided by the API; this page only reflects it.
 */

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';

import AmbientBackground from '../../public/shared/components/AmbientBackground';
import { useMembership } from '../hooks/useMembership';
import Feed from '../feed/Feed';
import VideoLibrary, { ContinueWatching } from '../videos/VideoLibrary';
import videoStyles from '../videos/videos.module.css';
import { STATUS_META, formatDate, formatMoney } from '../format';
import type { CommunityLanding, MyMembership } from '../api';
import { ActivePill, CountUp, FillBar } from '../../../shared/motion/effects';

import EventsView from '../events/EventsView';
import NextEvent from '../events/NextEvent';
import styles from './community.module.css';
import WhatsAppButton from './WhatsAppButton';

const DEFAULT_BENEFITS = [
  'منشورات وإعلانات حصرية من الفريق',
  'مكتبة فيديوهات قصيرة تُضاف شهريًا',
  'تعليقات ونقاشات مع الفريق',
];

const fadeUp = {
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const },
};

// ─────────────────────────────────────────
// Status chip
// ─────────────────────────────────────────

const StatusChip: React.FC<{ me: MyMembership }> = ({ me }) => {
  const key = me.status === 'active' && me.expiring_soon ? 'expiring' : me.status;
  const meta = STATUS_META[key];
  return <span className={`${styles.chip} ${styles[`chip_${meta.tone}`]}`}>{meta.label}</span>;
};

// ─────────────────────────────────────────
// Landing (not a member yet, or no access)
// ─────────────────────────────────────────

const Landing: React.FC<{
  landing: CommunityLanding;
  me: MyMembership | null;
  isSignedIn: boolean;
  joining: boolean;
  joinNotice: string | null;
  onJoin: (opensWhatsapp: boolean) => void;
}> = ({ landing, me, isSignedIn, joining, joinNotice, onJoin }) => {
  const navigate = useNavigate();
  const [accepted, setAccepted] = useState(false);

  const title = landing.landing_content.title || 'المجتمع';
  const subtitle =
    landing.landing_content.subtitle ||
    'مساحة خاصة وآمنة للمشتركات، بمحتوى جديد كل شهر.';
  const benefits = landing.landing_content.benefits?.length
    ? landing.landing_content.benefits
    : DEFAULT_BENEFITS;

  const status = me?.status ?? 'none';
  const blocked = status === 'revoked' || status === 'suspended';
  const pending = status === 'pending';
  const rejected = status === 'rejected';

  return (
    <>
      <motion.header className={styles.hero} {...fadeUp}>
        <span className={styles.eyebrow}>مجتمع خاص للمشتركات</span>
        <h1 className={styles.heroTitle}>{title}</h1>
        <p className={styles.heroSubtitle}>{subtitle}</p>
        <div className={styles.pricePill}>
          <strong>{formatMoney(landing.price, landing.currency)}</strong>
          <span>/ {landing.period_days} يومًا</span>
        </div>
      </motion.header>

      <motion.section className={styles.card} {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.1 }}>
        <h2 className={styles.cardTitle}>ماذا ستجدين في المجتمع؟</h2>
        <ul className={styles.benefits}>
          {benefits.map(b => (
            <li key={b}><span className={styles.benefitDot} aria-hidden>✦</span>{b}</li>
          ))}
        </ul>
      </motion.section>

      <motion.section className={styles.card} {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.2 }}>
        <h2 className={styles.cardTitle}>كيف أنضم؟</h2>
        <ol className={styles.steps}>
          <li>اضغطي «انضمي الآن» وسيُفتح واتساب برسالة جاهزة.</li>
          <li>أكملي الدفع مع الفريق عبر واتساب.</li>
          <li>بعد تأكيد الدفع تُفعَّل عضويتكِ ويظهر لكِ كل المحتوى.</li>
        </ol>

        {joinNotice && <div className={styles.notice}>{joinNotice}</div>}

        {blocked && (
          <div className={styles.noticeDanger}>
            {status === 'revoked'
              ? 'عضويتكِ في المجتمع ملغاة. للاستفسار تواصلي مع الفريق.'
              : 'عضويتكِ موقوفة حاليًا. للاستفسار تواصلي مع الفريق.'}
          </div>
        )}

        {rejected && (
          <div className={styles.notice}>
            لم يتم قبول طلب انضمامكِ حاليًا. للاستفسار تواصلي مع الفريق عبر واتساب.
          </div>
        )}

        {pending && !joinNotice && (
          <div className={styles.notice}>
            طلبكِ مسجّل منذ {formatDate(me?.requested_at)} وبانتظار تأكيد الدفع.
            إن لم تُكملي التواصل بعد، يمكنكِ فتح واتساب مرة أخرى.
          </div>
        )}

        {!isSignedIn ? (
          <button className={styles.btnPrimary} onClick={() => navigate('/auth')}>
            سجّلي الدخول للانضمام
          </button>
        ) : blocked ? null : rejected ? (
          me?.contact_whatsapp_link ? (
            <a className={styles.btnPrimary} href={me.contact_whatsapp_link} target="_blank" rel="noopener noreferrer">
              تواصلي مع الفريق عبر واتساب
            </a>
          ) : null
        ) : (
          <>
            <details className={styles.terms}>
              <summary>شروط المجتمع</summary>
              <p>{landing.terms_text}</p>
            </details>
            <label className={styles.checkRow}>
              <input
                type="checkbox"
                checked={accepted || Boolean(me?.terms_accepted)}
                onChange={e => setAccepted(e.target.checked)}
                disabled={Boolean(me?.terms_accepted)}
              />
              <span>قرأتُ شروط المجتمع وأوافق عليها، ومنها عدم تسجيل الفيديوهات أو مشاركة الحساب.</span>
            </label>
            <WhatsAppButton
              link={me?.join_whatsapp_link}
              label={pending ? 'فتح واتساب مرة أخرى' : 'انضمي الآن عبر واتساب'}
              disabled={!(accepted || me?.terms_accepted)}
              busy={joining}
              onSave={onJoin}
            />
            {!landing.whatsapp_available && (
              <p className={styles.hint}>
                سيتم حفظ طلبكِ وسيتواصل معكِ الفريق.
              </p>
            )}
          </>
        )}
      </motion.section>
    </>
  );
};

// ─────────────────────────────────────────
// Member home (has access)
// ─────────────────────────────────────────

const MemberHome: React.FC<{
  me: MyMembership;
  landing: CommunityLanding;
  joining: boolean;
  joinNotice: string | null;
  onRenew: (opensWhatsapp: boolean) => void;
}> = ({ me, landing, joining, joinNotice, onRenew }) => {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const v = params.get('view');
  const view = v === 'videos' || v === 'events' ? v : 'posts';
  const title = landing.landing_content.title || 'المجتمع';
  const lapsed = me.status === 'expired' || me.status === 'suspended';
  const showRenew = !me.is_admin && !me.is_specialist && (lapsed || me.expiring_soon) && me.status !== 'suspended';

  return (
    <>
      <motion.header className={styles.hero} {...fadeUp}>
        <span className={styles.eyebrow}>أهلًا بكِ في</span>
        <h1 className={styles.heroTitle}>{title}</h1>
      </motion.header>

      <motion.section className={styles.card} {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.1 }}>
        <div className={styles.statusRow}>
          <h2 className={styles.cardTitle}>عضويتي</h2>
          {me.is_admin ? <span className={`${styles.chip} ${styles.chip_info}`}>مديرة</span>
            : me.is_specialist ? <span className={`${styles.chip} ${styles.chip_info}`}>مختصة</span>
            : <StatusChip me={me} />}
        </div>

        {me.is_admin ? (
          <>
            <p className={styles.muted}>أنتِ ترين المجتمع كمديرة، ولديكِ وصول كامل لكل المحتوى.</p>
            <button className={styles.btnOutline} onClick={() => navigate('/admin/community')}>
              إدارة المجتمع
            </button>
          </>
        ) : me.is_specialist ? (
          <>
            <p className={styles.muted}>لديكِ وصول كامل كمختصة. يمكنكِ نشر المنشورات والفيديوهات والرد على العضوات وتثبيت التعليقات.</p>
            <button className={styles.btnOutline} onClick={() => navigate('/specialist/community')}>
              منشوراتي وفيديوهاتي
            </button>
          </>
        ) : (
          <dl className={styles.facts}>
            {me.status === 'active' && (
              <>
                <div><dt>صالحة حتى</dt><dd>{formatDate(me.entitled_until)}</dd></div>
                <div><dt>الأيام المتبقية</dt><dd>{me.days_left != null ? <CountUp value={me.days_left} /> : '—'}</dd></div>
              </>
            )}
            {me.status === 'expired' && (
              <div className={styles.factWide}>
                <dt>انتهى اشتراككِ في</dt>
                <dd>{formatDate(me.entitled_until)}</dd>
              </div>
            )}
            {me.status === 'suspended' && (
              <div className={styles.factWide}>
                <dt>عضويتكِ موقوفة</dt>
                <dd>يمكنكِ مشاهدة ما نُشر حتى {formatDate(me.access_cutoff)} فقط.</dd>
              </div>
            )}
            {me.joined_at && <div><dt>عضوة منذ</dt><dd>{formatDate(me.joined_at)}</dd></div>}
            {me.progress && me.progress.videos_available > 0 && (
              <div>
                <dt>الفيديوهات المكتملة</dt>
                <dd>
                  {me.progress.videos_completed} من {me.progress.videos_available}
                  <span
                    className={styles.progressTrack}
                    role="progressbar"
                    aria-label="الفيديوهات المكتملة"
                    aria-valuemin={0}
                    aria-valuemax={me.progress.videos_available}
                    aria-valuenow={me.progress.videos_completed}
                  >
                    <FillBar
                      className={styles.progressFill}
                      percent={Math.round((100 * me.progress.videos_completed) / me.progress.videos_available)}
                      delay={0.4}
                    />
                  </span>
                </dd>
              </div>
            )}
          </dl>
        )}

        {me.status === 'expired' && (
          <div className={styles.notice}>
            ما زال بإمكانكِ مشاهدة كل ما نُشر حتى {formatDate(me.access_cutoff)}.
            جدّدي اشتراككِ لفتح المحتوى الجديد.
          </div>
        )}
        {me.status === 'active' && me.expiring_soon && (
          <div className={styles.noticeWarn}>
            اشتراككِ ينتهي خلال {me.days_left} {me.days_left === 1 ? 'يوم' : 'أيام'}. جدّديه لتستمري بالوصول للمحتوى الجديد.
          </div>
        )}
        {joinNotice && <div className={styles.notice}>{joinNotice}</div>}

        {showRenew && (
          <WhatsAppButton
            link={me.renew_whatsapp_link}
            label="جدّدي الاشتراك عبر واتساب"
            busy={joining}
            onSave={onRenew}
          />
        )}
      </motion.section>

      <NextEvent onOpenCalendar={id => setParams({ view: 'events', event: id }, { replace: true })} />

      <ContinueWatching />

      <div className={videoStyles.viewSwitch} role="tablist" aria-label="عرض">
        {([['posts', 'المنشورات'], ['videos', 'الفيديوهات'], ['events', 'التقويم']] as const).map(([v, label]) => (
          <button key={v} role="tab" aria-selected={view === v}
            className={`${videoStyles.viewBtn} ${view === v ? videoStyles.viewBtnOn : ''}`}
            onClick={() => setParams(v === 'posts' ? {} : { view: v }, { replace: true })}>
            {view === v && <ActivePill id="community-view-pill" className={videoStyles.viewPill} />}
            <span className={videoStyles.viewLabel}>{label}</span>
          </button>
        ))}
      </div>

      <motion.div key={view} {...fadeUp} transition={{ ...fadeUp.transition, delay: 0.1 }}>
        {view === 'videos' ? <VideoLibrary />
          : view === 'events' ? <EventsView canManage={me.is_admin || me.is_specialist} />
          : <Feed canInteract={me.can_interact} isAdmin={me.is_admin || me.is_specialist} />}
      </motion.div>
    </>
  );
};

// ─────────────────────────────────────────
// Page
// ─────────────────────────────────────────

const CommunityPage: React.FC = () => {
  const { landing, me, loading, error, isSignedIn, joining, joinNotice, join, reload } = useMembership();

  return (
    <div className={styles.root}>
      <AmbientBackground variant="landing" />
      <div className={styles.inner}>
        {loading && !landing ? (
          <div className={styles.card}>
            <div className={styles.skeleton} style={{ width: '40%', height: 26 }} />
            <div className={styles.skeleton} style={{ width: '85%', height: 14, marginTop: 14 }} />
            <div className={styles.skeleton} style={{ width: '70%', height: 14, marginTop: 8 }} />
          </div>
        ) : error && !landing ? (
          <div className={styles.card}>
            <div className={styles.noticeDanger}>{error}</div>
            <button className={styles.btnOutline} onClick={() => void reload()}>إعادة المحاولة</button>
          </div>
        ) : landing ? (
          <>
            {error && <div className={styles.noticeDanger}>{error}</div>}
            {me?.has_access ? (
              <MemberHome me={me} landing={landing} joining={joining} joinNotice={joinNotice} onRenew={opens => void join(opens)} />
            ) : (
              <Landing
                landing={landing}
                me={me}
                isSignedIn={isSignedIn}
                joining={joining}
                joinNotice={joinNotice}
                onJoin={opens => void join(opens)}
              />
            )}
          </>
        ) : null}
      </div>
    </div>
  );
};

export default CommunityPage;
