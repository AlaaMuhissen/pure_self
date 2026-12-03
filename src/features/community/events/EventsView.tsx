/**
 * EventsView.tsx — features/community/events
 *
 * The community calendar ("التقويم" tab): a month grid with a dot on every
 * day that has a session, and the sessions below it (the picked day's, or
 * what is still ahead this month). Admins and specialists add, edit and
 * cancel sessions from here; members are emailed by the server.
 *
 * A link from an email or notification (?view=events&event=<id>) opens the
 * event's month and day and highlights its card.
 *
 * Members without an active subscription see a short note instead (the
 * server sends them no events).
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import { cancelEvent, deleteEvent, fetchEvent, fetchEvents, type CommunityEvent } from '../api';
import { errMsg } from '../format';
import { useTokenCall } from '../hooks/useTokenCall';
import BottomSheet from '../../../shared/motion/BottomSheet';
import { ActivePill } from '../../../shared/motion/effects';
import {
  addMonths, byDay, dayKey, dayLabel, monthGrid, monthLabel, sameDay, startOfMonth, weekdayLetters,
} from './calendar';
import EventCard from './EventCard';
import EventEditor from './EventEditor';
import styles from './events.module.css';

const EventsView: React.FC<{ canManage: boolean }> = ({ canManage }) => {
  const call = useTokenCall();
  const [params, setParams] = useSearchParams();
  const focusId = params.get('event');

  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [dir, setDir] = useState(0);
  const [day, setDay] = useState<Date | null>(null);
  const [events, setEvents] = useState<CommunityEvent[] | null>(null);
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<CommunityEvent | 'new' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);

  const grid = useMemo(() => monthGrid(month), [month]);

  const load = useCallback(async () => {
    setError(null);
    try {
      const from = grid[0];
      const to = new Date(grid[41].getFullYear(), grid[41].getMonth(), grid[41].getDate() + 1);
      const page = await call(t => fetchEvents(t, from, to));
      setLocked(page.locked);
      setEvents(page.items);
    } catch (e) {
      setError(errMsg(e));
      setEvents([]);
    }
  }, [call, grid]);

  useEffect(() => { void load(); }, [load]);

  // Opened from an email or a notification: jump to that event
  useEffect(() => {
    if (!focusId) return;
    let alive = true;
    call(t => fetchEvent(t, focusId))
      .then(e => {
        if (!alive) return;
        const d = new Date(e.starts_at);
        setMonth(startOfMonth(d));
        setDay(d);
        setHighlight(e.id);
        setTimeout(() => document.getElementById(`event-${e.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 450);
      })
      .catch(() => { /* gone or not allowed: the calendar still shows */ });
    return () => { alive = false; };
  }, [call, focusId]);

  const days = useMemo(() => byDay(events ?? []), [events]);
  const today = new Date();

  const list = useMemo(() => {
    if (!events) return [];
    if (day) return days.get(dayKey(day)) ?? [];
    // Still ahead in the shown month
    const now = new Date();
    return events.filter(e => {
      const s = new Date(e.starts_at);
      return s.getMonth() === month.getMonth() && s.getFullYear() === month.getFullYear() && new Date(e.ends_at) > now;
    });
  }, [events, day, days, month]);

  const page = (n: number) => {
    setDir(n);
    setDay(null);
    setMonth(m => addMonths(m, n));
  };

  const pickDay = (d: Date) => {
    if (d.getMonth() !== month.getMonth()) {
      setDir(d < month ? -1 : 1);
      setMonth(startOfMonth(d));
    }
    setDay(prev => (prev && sameDay(prev, d) ? null : d));
  };

  const closeEditor = useCallback(() => setEditing(null), []);

  const onSaved = (e: CommunityEvent, notified: boolean) => {
    setEditing(null);
    setNotice(notified ? 'تم الحفظ. سيصل بريد للعضوات خلال دقائق.' : 'تم الحفظ.');
    const d = new Date(e.starts_at);
    setMonth(startOfMonth(d));
    setDay(d);
    setHighlight(e.id);
    void load();
  };

  const onCancel = async (e: CommunityEvent) => {
    try {
      const r = await call(t => cancelEvent(t, e.id));
      setNotice(r.notified ? 'أُلغي اللقاء. سيصل للعضوات بريد بالإلغاء.' : 'أُلغي اللقاء.');
      await load();
    } catch (err) { setNotice(errMsg(err)); }
  };

  const onDelete = async (e: CommunityEvent) => {
    try {
      await call(t => deleteEvent(t, e.id));
      setNotice('حُذف اللقاء.');
      if (focusId === e.id) { params.delete('event'); setParams(params, { replace: true }); }
      await load();
    } catch (err) { setNotice(errMsg(err)); }
  };

  if (locked) {
    return (
      <div className={styles.locked}>
        <p>التقويم واللقاءات المباشرة متاحة للمشتركات باشتراك فعّال.</p>
      </div>
    );
  }

  const letters = weekdayLetters();

  return (
    <section className={styles.view} aria-label="التقويم">
      {canManage && (
        <button type="button" className={styles.addBtn} onClick={() => setEditing('new')}>
          <span aria-hidden="true">＋</span> لقاء جديد
        </button>
      )}

      {notice && <p className={styles.notice} role="status">{notice}</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}

      <div className={styles.calendar}>
        <div className={styles.monthBar}>
          <button type="button" className={styles.navBtn} onClick={() => page(-1)} aria-label="الشهر السابق">›</button>
          <AnimatePresence mode="popLayout" initial={false} custom={dir}>
            <motion.h3
              key={dayKey(month)}
              className={styles.monthTitle}
              custom={dir}
              initial={{ opacity: 0, x: dir * -24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: dir * 24 }}
              transition={{ duration: 0.25 }}
              aria-live="polite"
            >
              {monthLabel(month)}
            </motion.h3>
          </AnimatePresence>
          <button type="button" className={styles.navBtn} onClick={() => page(1)} aria-label="الشهر التالي">‹</button>
        </div>

        <div className={styles.weekdays} aria-hidden="true">
          {letters.map((l, i) => <span key={i}>{l}</span>)}
        </div>

        <motion.div
          key={dayKey(month)}
          className={styles.grid}
          role="group"
          aria-label={monthLabel(month)}
          initial={{ opacity: 0, x: dir * -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
        >
          {grid.map(d => {
            const evs = days.get(dayKey(d)) ?? [];
            const live = evs.filter(e => e.status === 'scheduled');
            const out = d.getMonth() !== month.getMonth();
            const selected = !!day && sameDay(day, d);
            const isToday = sameDay(d, today);
            return (
              <button
                key={dayKey(d)}
                type="button"
                className={`${styles.day} ${out ? styles.dayOut : ''} ${isToday ? styles.today : ''} ${selected ? styles.daySelected : ''}`}
                onClick={() => pickDay(d)}
                aria-pressed={selected}
                aria-label={`${dayLabel(d)}${evs.length ? `، ${evs.length === 1 ? 'لقاء واحد' : `${evs.length} لقاءات`}` : ''}`}
              >
                {selected && <ActivePill id="calendar-day-pill" className={styles.dayPill} />}
                <span className={styles.dayNum}>{d.getDate()}</span>
                {evs.length > 0 && (
                  <span className={styles.dots} aria-hidden="true">
                    {evs.slice(0, 3).map(e => (
                      <span key={e.id} className={`${styles.dot} ${live.includes(e) ? '' : styles.dotOff}`} />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </motion.div>
      </div>

      <div className={styles.listHead}>
        <h3>{day ? dayLabel(day) : 'القادمة هذا الشهر'}</h3>
        {day && <button type="button" className={styles.linkBtn} onClick={() => setDay(null)}>كل الشهر</button>}
      </div>

      {events === null ? (
        <div className={styles.skeleton} />
      ) : list.length === 0 ? (
        <p className={styles.empty}>
          {day ? 'لا لقاءات في هذا اليوم.' : 'لا لقاءات قادمة في هذا الشهر.'}
          {canManage && !day && ' أضيفي لقاءً ليظهر هنا ويصل للعضوات.'}
        </p>
      ) : (
        <div className={styles.list}>
          {list.map(e => (
            <EventCard
              key={e.id}
              event={e}
              highlight={highlight === e.id}
              onEdit={canManage ? x => setEditing(x) : undefined}
              onCancel={canManage ? onCancel : undefined}
              onDelete={canManage ? onDelete : undefined}
            />
          ))}
        </div>
      )}

      <AnimatePresence>
        {editing && (
          <BottomSheet label={editing === 'new' ? 'لقاء جديد' : 'تعديل اللقاء'} onClose={closeEditor}>
            <EventEditor
              event={editing === 'new' ? null : editing}
              defaultDay={day}
              onSaved={onSaved}
              onClose={closeEditor}
            />
          </BottomSheet>
        )}
      </AnimatePresence>
    </section>
  );
};

export default EventsView;
