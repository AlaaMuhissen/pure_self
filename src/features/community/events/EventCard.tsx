/**
 * EventCard.tsx — features/community/events
 *
 * One live session in the calendar: date badge, title, time in the
 * member's own time zone, who leads it, the description, and the join
 * button (Zoom, Google Meet...). The button glows from 15 minutes before
 * the start and pulses while the session is live. "Add to my calendar"
 * offers Google Calendar and a calendar file (Apple, Outlook).
 *
 * Staff who can edit the event also get edit, cancel (asks first, since
 * members are emailed) and delete (only once it is cancelled or over).
 */

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import type { CommunityEvent } from '../api';
import { dayLabel, googleCalendarUrl, icsFile, phaseOf, PROVIDER_LABEL, shortMonth, timeRange } from './calendar';
import styles from './events.module.css';

interface Props {
  event: CommunityEvent;
  highlight?: boolean;
  onEdit?: (e: CommunityEvent) => void;
  onCancel?: (e: CommunityEvent) => Promise<void>;
  onDelete?: (e: CommunityEvent) => Promise<void>;
}

function downloadIcs(e: CommunityEvent) {
  const blob = new Blob([icsFile(e)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'lubna-space-event.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

const PHASE_CHIP: Partial<Record<ReturnType<typeof phaseOf>, string>> = {
  live: 'مباشر الآن',
  soon: 'يبدأ قريبًا',
  over: 'انتهى',
  cancelled: 'أُلغي',
};

const EventCard: React.FC<Props> = ({ event: e, highlight, onEdit, onCancel, onDelete }) => {
  const phase = phaseOf(e);
  const start = new Date(e.starts_at);
  const [confirm, setConfirm] = useState<'cancel' | 'delete' | null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const joinable = phase === 'upcoming' || phase === 'soon' || phase === 'live';

  const run = async (fn?: (e: CommunityEvent) => Promise<void>) => {
    if (!fn) return;
    setBusy(true);
    try { await fn(e); } finally { setBusy(false); setConfirm(null); }
  };

  return (
    <motion.article
      id={`event-${e.id}`}
      className={`${styles.card} ${styles[`phase_${phase}`] ?? ''} ${highlight ? styles.highlight : ''}`}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}
      layout="position"
    >
      <div className={styles.badge} aria-hidden="true">
        <span className={styles.badgeDay}>{start.getDate()}</span>
        <span className={styles.badgeMonth}>{shortMonth(start)}</span>
      </div>

      <div className={styles.cardBody}>
        <div className={styles.cardTop}>
          <h3 className={styles.cardTitle}>{e.title}</h3>
          {PHASE_CHIP[phase] && <span className={`${styles.phaseChip} ${styles[`chip_${phase}`]}`}>{PHASE_CHIP[phase]}</span>}
        </div>
        <p className={styles.when}>
          <time dateTime={e.starts_at}>{dayLabel(start)}</time>
          <span aria-hidden="true"> · </span>
          <span dir="ltr">{timeRange(e)}</span>
        </p>
        {e.host_name && <p className={styles.host}>مع {e.host_name}</p>}
        {e.description && (
          <>
            <p className={`${styles.desc} ${open ? '' : styles.descClamp}`}>{e.description}</p>
            {e.description.length > 140 && (
              <button type="button" className={styles.more} onClick={() => setOpen(o => !o)} aria-expanded={open}>
                {open ? 'أقل' : 'المزيد'}
              </button>
            )}
          </>
        )}

        {joinable && (
          <div className={styles.actions}>
            <a
              className={`${styles.join} ${phase === 'live' || phase === 'soon' ? styles.joinNow : ''}`}
              href={e.meeting_url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {phase === 'live' ? 'انضمي الآن' : 'رابط اللقاء'}
              <span className={styles.provider}>{PROVIDER_LABEL[e.provider]}</span>
            </a>
            <details className={styles.addCal}>
              <summary>أضيفي إلى تقويمكِ</summary>
              <div className={styles.addCalMenu}>
                <a href={googleCalendarUrl(e)} target="_blank" rel="noopener noreferrer">Google Calendar</a>
                <button type="button" onClick={() => downloadIcs(e)}>Apple / Outlook</button>
              </div>
            </details>
          </div>
        )}

        {e.can_edit && (onEdit || onCancel || onDelete) && (
          <div className={styles.staff}>
            {confirm ? (
              <div className={styles.confirm} role="alert">
                <span>
                  {confirm === 'cancel'
                    ? 'إلغاء اللقاء؟ سيصل للعضوات بريد بالإلغاء ويُحذف من تقويمهن.'
                    : 'حذف اللقاء نهائيًا من التقويم؟'}
                </span>
                <button type="button" className={styles.danger} disabled={busy}
                  onClick={() => void run(confirm === 'cancel' ? onCancel : onDelete)}>
                  {confirm === 'cancel' ? 'نعم، ألغي اللقاء' : 'نعم، احذفي'}
                </button>
                <button type="button" className={styles.ghost} disabled={busy} onClick={() => setConfirm(null)}>تراجع</button>
              </div>
            ) : (
              <>
                {e.status === 'scheduled' && phase !== 'over' && onEdit && (
                  <button type="button" className={styles.ghost} onClick={() => onEdit(e)}>تعديل</button>
                )}
                {e.status === 'scheduled' && phase !== 'over' && onCancel && (
                  <button type="button" className={styles.ghost} onClick={() => setConfirm('cancel')}>إلغاء اللقاء</button>
                )}
                {(e.status === 'cancelled' || phase === 'over') && onDelete && (
                  <button type="button" className={styles.ghost} onClick={() => setConfirm('delete')}>حذف</button>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </motion.article>
  );
};

export default EventCard;
