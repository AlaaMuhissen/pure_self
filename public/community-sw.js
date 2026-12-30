/*
 * community-sw.js: service worker for community push notifications.
 * Shows the notification sent by the API and opens the page it points to.
 * It does no caching and handles nothing else.
 */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { title: 'مجتمع أنا', body: event.data && event.data.text() }; }
  const title = data.title || 'مجتمع أنا';
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || '',
      icon: '/ana_logo_2.jpeg',
      badge: '/ana_logo_2.jpeg',
      dir: 'rtl',
      lang: 'ar',
      tag: data.tag || undefined,
      data: { url: data.url || '/community' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  // Always open the path on this site, whatever host the link was built with
  // (the site may be reached through more than one domain).
  let target = '/community';
  try {
    const u = new URL(event.notification.data && event.notification.data.url, self.location.origin);
    target = u.pathname + u.search + u.hash;
  } catch (e) { /* keep default */ }
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (new URL(c.url).origin === self.location.origin && 'focus' in c) {
        await c.focus();
        if ('navigate' in c) return c.navigate(target);
        return undefined;
      }
    }
    return self.clients.openWindow(target);
  })());
});
