/**
 * unreadStore.ts — features/community/notifications
 *
 * One shared unread count for every bell on the page (top bar and the
 * floating mobile button), so the API is asked once, not once per bell:
 *   - one request at a time (callers during a request share it)
 *   - one poll every minute while at least one bell is shown
 *   - a refresh when the tab gets focus again
 *   - set() for pages that already know the new count (after "mark read")
 */

type Fetcher = () => Promise<number>;

const POLL_MS = 60_000;
const MIN_GAP_MS = 2_000; // ignore refreshes right after one finished

let count = 0;
let fetcher: Fetcher | null = null;
let inFlight: Promise<void> | null = null;
let lastDone = 0;
let timer: number | null = null;
const listeners = new Set<(n: number) => void>();

function emit() {
  listeners.forEach(l => l(count));
}

export function getUnread() {
  return count;
}

export function setUnread(n: number) {
  count = n;
  lastDone = Date.now();
  emit();
}

export function refreshUnread(force = false): Promise<void> {
  if (!fetcher || document.visibilityState === 'hidden') return Promise.resolve();
  if (inFlight) return inFlight;
  if (!force && Date.now() - lastDone < MIN_GAP_MS) return Promise.resolve();
  const f = fetcher;
  inFlight = f()
    .then(n => setUnread(n))
    .catch(() => undefined)
    .finally(() => { inFlight = null; lastDone = Date.now(); });
  return inFlight;
}

const onFocus = () => void refreshUnread();

/** A bell mounts: start polling with this fetcher if nobody is yet. */
export function subscribeUnread(fn: (n: number) => void, f: Fetcher): () => void {
  fetcher = f;
  listeners.add(fn);
  fn(count);
  if (listeners.size === 1) {
    void refreshUnread(true);
    timer = window.setInterval(() => void refreshUnread(true), POLL_MS);
    window.addEventListener('focus', onFocus);
  }
  return () => {
    listeners.delete(fn);
    if (listeners.size === 0) {
      if (timer !== null) window.clearInterval(timer);
      timer = null;
      window.removeEventListener('focus', onFocus);
    }
  };
}

/** Signed out: forget the count and stop asking. */
export function resetUnread() {
  fetcher = null;
  setUnread(0);
}
