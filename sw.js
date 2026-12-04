// Birthdays service worker — standalone PWA
// Purpose: cache the app shell offline, handle scheduled notification
// triggers (showTrigger) registered by the main thread, and open the
// app when a notification is tapped.
//
// Scheduled notifications (Android Chrome installed only): when installed
// as a PWA, the browser keeps the SW registration. Main thread registers
// showTrigger notifications for each upcoming birthday at 09:00 (minus
// lead days). The browser fires them even if the tab is closed, as long
// as the PWA stays installed. iOS Safari does not support showTrigger.
// No server push exists on static GitHub Pages — triggers must be
// re-registered by opening the app (see app.js scheduleTriggers on load).
//
// Fallback: if triggers are unsupported, main thread fires the
// notification immediately on open and still shows the in-page banner.

const CACHE = 'birthdays-standalone-v5';
const SHELL = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './seed-data.js',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './favicon.ico'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // Network-first for navigation, cache-first for assets
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request).then((r) => {
        const copy = r.clone();
        caches.open(CACHE).then((c) => c.put('./index.html', copy));
        return r;
      }).catch(() => caches.match('./index.html'))
    );
    return;
  }
  e.respondWith(
    caches.match(e.request).then((hit) => hit || fetch(e.request))
  );
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeControlled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) {
          try {
            client.focus();
            if ('navigate' in client) client.navigate(url).catch(() => {});
            return;
          } catch (_) {}
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(url);
    })
  );
});

self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

// Periodic Background Sync limitation (Chrome Android, best-effort):
// the SW has no access to localStorage birthday data, so this handler
// cannot re-register missed showTrigger notifications and cannot play a
// ringtone. Missed triggers are not recovered in the background — the
// main thread must re-register on next open (scheduleTriggers on load).
// This stub intentionally does nothing: it must not claim to re-check
// birthdays it cannot see.
self.addEventListener('periodicsync', (e) => {
  if (e.tag === 'birthdays-check') {
    e.waitUntil(Promise.resolve());
  }
});
