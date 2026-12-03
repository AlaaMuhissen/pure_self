/**
 * NextEvent.tsx — features/community/events
 *
 * "اللقاء القادم": the next live session, on the community home above the
 * tabs, so members see it without opening the calendar. Hidden when there
 * is none (or the member has no active subscription).
 */

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { fetchUpcomingEvents, type CommunityEvent } from '../api';
import { useTokenCall } from '../hooks/useTokenCall';
import { dayLabel, phaseOf, PROVIDER_LABEL, shortMonth, timeRange } from './calendar';
import styles from './events.module.css';

const NextEvent: React.FC<{ onOpenCalendar: (id: string) => void }> = ({ onOpenCalendar }) => {
  const call = useTokenCall();
  const [next, setNext] = useState<CommunityEvent | null>(null);

  useEffect(() => {
    let alive = true;
    call(t => fetchUpcomingEvents(t))
      .then(p => { if (alive) setNext(p.items[0] ?? null); })
      .catch(() => { /* optional: the page works without it */ });
    return () => { alive = false; };
  }, [call]);

  if (!next) return null;
  const start = new Date(next.starts_at);
  const phase = phaseOf(next);

  return (
    <motion.section
      className={styles.nextCard}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.15, ease: [0.2, 0.8, 0.2, 1] }}
      aria-label="اللقاء القادم"
    >
      <div className={styles.badge} aria-hidden="true">
        <span className={styles.badgeDay}>{start.getDate()}</span>
        <span className={styles.badgeMonth}>{shortMonth(start)}</span>
      </div>
      <div className={styles.cardBody}>
        <span className={styles.nextLabel}>{phase === 'live' ? 'مباشر الآن' : 'اللقاء القادم'}</span>
        <h3 className={styles.cardTitle}>{next.title}</h3>
        <p className={styles.when}>
          {dayLabel(start)} · <span dir="ltr">{timeRange(next)}</span>
        </p>
        <div className={styles.actions}>
          {(phase === 'live' || phase === 'soon') && (
            <a className={`${styles.join} ${styles.joinNow}`} href={next.meeting_url} target="_blank" rel="noopener noreferrer">
              انضمي الآن <span className={styles.provider}>{PROVIDER_LABEL[next.provider]}</span>
            </a>
          )}
          <button type="button" className={styles.linkBtn} onClick={() => onOpenCalendar(next.id)}>
            التفاصيل في التقويم
          </button>
        </div>
      </div>
    </motion.section>
  );
};

export default NextEvent;
