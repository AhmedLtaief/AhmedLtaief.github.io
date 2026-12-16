/* GesTalk push worker (13 Dec 2026): shows "ring" notifications sent by the Edge Function 'ring' (Web Push),
   and (14 Dec) "<name> needs you" notifications from a friend, sent by the Edge Function 'notify_friend' (kind 'friend').
   Its own scope (/app/push/) so it never replaces Flutter's service worker for the app itself. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : '' }; }
  const kind = d.kind === 'friend' ? 'friend' : 'ring';
  const title = String(d.title || 'GesTalk').slice(0, 60);
  const body = String(d.body || (kind === 'friend' ? 'A friend needs you' : 'Gesture: ring')).slice(0, 160);
  e.waitUntil(self.registration.showNotification(title, {
    body, tag: 'nidham-' + kind, renotify: true, requireInteraction: true,
    vibrate: [800, 200, 800, 200, 800], data: { url: d.url || '../#' + kind, kind },
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const data = e.notification.data || {};
  const kind = data.kind === 'friend' ? 'friend' : 'ring';
  const url = new URL(data.url || '../#' + kind, self.registration.scope).href;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (c.url.includes('/app/')) { try { await c.focus(); c.postMessage({ nidham: kind }); return; } catch (err) {} }
    }
    await self.clients.openWindow(url);
  })());
});
