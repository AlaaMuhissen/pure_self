import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Fresh module state for every test
let store: typeof import('./unreadStore');

beforeEach(async () => {
  vi.resetModules();
  vi.useFakeTimers();
  store = await import('./unreadStore');
});
afterEach(() => vi.useRealTimers());

const flush = () => vi.advanceTimersByTimeAsync(0);

describe('unreadStore', () => {
  it('asks the API once for any number of bells', async () => {
    const fetcher = vi.fn().mockResolvedValue(4);
    const a = vi.fn(), b = vi.fn();
    const offA = store.subscribeUnread(a, fetcher);
    const offB = store.subscribeUnread(b, fetcher);
    await flush();
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(a).toHaveBeenLastCalledWith(4);
    expect(b).toHaveBeenLastCalledWith(4);
    offA(); offB();
  });

  it('shares a request already in flight', async () => {
    let resolve!: (n: number) => void;
    const fetcher = vi.fn(() => new Promise<number>(r => { resolve = r; }));
    const off = store.subscribeUnread(() => {}, fetcher);
    void store.refreshUnread(true);
    void store.refreshUnread(true);
    expect(fetcher).toHaveBeenCalledTimes(1);
    resolve(2);
    await flush();
    off();
  });

  it('polls every minute only while a bell is shown', async () => {
    const fetcher = vi.fn().mockResolvedValue(1);
    const off = store.subscribeUnread(() => {}, fetcher);
    await flush();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fetcher).toHaveBeenCalledTimes(2);
    off();
    await vi.advanceTimersByTimeAsync(180_000);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('skips a refresh right after one finished, unless forced', async () => {
    const fetcher = vi.fn().mockResolvedValue(1);
    const off = store.subscribeUnread(() => {}, fetcher);
    await flush();
    await store.refreshUnread();
    expect(fetcher).toHaveBeenCalledTimes(1);
    await store.refreshUnread(true);
    expect(fetcher).toHaveBeenCalledTimes(2);
    off();
  });

  it('updates every bell when a page sets the count', async () => {
    const fetcher = vi.fn().mockResolvedValue(5);
    const a = vi.fn();
    const off = store.subscribeUnread(a, fetcher);
    await flush();
    store.setUnread(0);
    expect(a).toHaveBeenLastCalledWith(0);
    expect(store.getUnread()).toBe(0);
    off();
  });
});
