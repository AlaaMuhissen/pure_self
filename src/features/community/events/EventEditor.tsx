/**
 * EventEditor.tsx — features/community/events
 *
 * Add or edit a live session (admins and specialists), shown in a bottom
 * sheet. Date and times are in the editor's own time zone; members see them
 * converted to theirs.
 *
 * "Email the members" is on by default. When editing, members are emailed
 * only if the title, time or link changed (the server decides), so fixing a
 * typo in the description never sends anything.
 */

import React, { useMemo, useState } from 'react';
import { saveEvent, type CommunityEvent } from '../api';
import { errMsg } from '../format';
import { useTokenCall } from '../hooks/useTokenCall';
import { checkMeetingUrl, toLocalInput } from './calendar';
import styles from './events.module.css';

interface Props {
  event: CommunityEvent | null;
  /** Day picked in the calendar, used as the default date for a new event. */
  defaultDay?: Date | null;
  onSaved: (e: CommunityEvent, notified: boolean) => void;
  onClose: () => void;
}

function initialStart(day?: Date | null): Date {
  const now = new Date();
  const d = day && day > now ? new Date(day) : new Date(now.getTime() + 864e5);
  d.setHours(19, 0, 0, 0);
  return d;
}

const EventEditor: React.FC<Props> = ({ event, defaultDay, onSaved, onClose }) => {
  const call = useTokenCall();
  const start0 = useMemo(() => (event ? new Date(event.starts_at) : initialStart(defaultDay)), [event, defaultDay]);
  const end0 = useMemo(() => (event ? new Date(event.ends_at) : new Date(start0.getTime() + 3600_000)), [event, start0]);

  const [title, setTitle] = useState(event?.title ?? '');
  const [description, setDescription] = useState(event?.description ?? '');
  const [date, setDate] = useState(toLocalInput(start0).slice(0, 10));
  const [from, setFrom] = useState(toLocalInput(start0).slice(11));
  const [to, setTo] = useState(toLocalInput(end0).slice(11));
  const [url, setUrl] = useState(event?.meeting_url ?? '');
  const [host, setHost] = useState(event?.host_name ?? '');
  const [notify, setNotify] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setError(null);
    if (!title.trim()) return setError('اكتبي عنوان اللقاء.');
    const link = checkMeetingUrl(url);
    if (!link.ok) return setError(link.error);
    const starts = new Date(`${date}T${from}`);
    let ends = new Date(`${date}T${to}`);
    if (Number.isNaN(starts.getTime()) || Number.isNaN(ends.getTime())) return setError('اختاري التاريخ والوقت.');
    // A session that ends after midnight (e.g. 23:00 to 00:30) ends the next day
    if (ends <= starts) ends = new Date(ends.getTime() + 864e5);
    if (ends.getTime() - starts.getTime() > 12 * 3600_000) return setError('يمكن أن يستمر اللقاء 12 ساعة على الأكثر.');
    if (ends <= new Date()) return setError('هذا الوقت قد مضى.');

    setSaving(true);
    try {
      const saved = await call(t => saveEvent(t, {
        title: title.trim(),
        description: description.trim(),
        starts_at: starts.toISOString(),
        ends_at: ends.toISOString(),
        meeting_url: link.url,
        host_name: host.trim() || null,
        notify,
      }, event?.id));
      onSaved(saved, saved.notified);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className={styles.form} onSubmit={e => void submit(e)} noValidate>
      <h2 className={styles.formTitle}>{event ? 'تعديل اللقاء' : 'لقاء جديد'}</h2>

      <label className={styles.field}>
        <span>العنوان</span>
        <input value={title} onChange={e => setTitle(e.target.value)} maxLength={200} required placeholder="مثال: لقاء التنفّس الجماعي" />
      </label>

      <div className={styles.row3}>
        <label className={styles.field}>
          <span>التاريخ</span>
          <input type="date" value={date} onChange={e => setDate(e.target.value)} required />
        </label>
        <label className={styles.field}>
          <span>من</span>
          <input type="time" value={from} onChange={e => setFrom(e.target.value)} required />
        </label>
        <label className={styles.field}>
          <span>إلى</span>
          <input type="time" value={to} onChange={e => setTo(e.target.value)} required />
        </label>
      </div>

      <label className={styles.field}>
        <span>رابط اللقاء (Zoom أو Google Meet)</span>
        <input type="url" inputMode="url" dir="ltr" value={url} onChange={e => setUrl(e.target.value)}
          placeholder="https://zoom.us/j/…" required maxLength={500} />
      </label>

      <label className={styles.field}>
        <span>تقدّمه <small>(اختياري)</small></span>
        <input value={host} onChange={e => setHost(e.target.value)} maxLength={120} placeholder="اسم المختصة" />
      </label>

      <label className={styles.field}>
        <span>التفاصيل <small>(اختياري)</small></span>
        <textarea value={description} onChange={e => setDescription(e.target.value)} maxLength={4000} rows={4}
          placeholder="عن ماذا سيكون اللقاء، وما الذي تحتاجه العضوات" />
      </label>

      <label className={styles.check}>
        <input type="checkbox" checked={notify} onChange={e => setNotify(e.target.checked)} />
        <span>
          {event
            ? 'أبلغي العضوات بالبريد إن تغيّر العنوان أو الموعد أو الرابط'
            : 'أرسلي بريدًا لكل العضوات المشتركات مع دعوة للتقويم'}
        </span>
      </label>

      {error && <p className={styles.error} role="alert">{error}</p>}

      <div className={styles.formActions}>
        <button type="submit" className={styles.primary} disabled={saving}>
          {saving ? 'جارٍ الحفظ…' : event ? 'حفظ التغييرات' : 'إضافة اللقاء'}
        </button>
        <button type="button" className={styles.ghost} onClick={onClose} disabled={saving}>إغلاق</button>
      </div>
    </form>
  );
};

export default EventEditor;
