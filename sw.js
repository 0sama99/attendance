// Network-first: phones always get the newest version when online; the cached copy opens the page offline
// (punching itself always needs the internet because the time comes from the server).
var CACHE = 'moussa-attendance-v5'; // v5: version.json never cached (open pages reload to the newest build); v4: loans (installments in payroll) (v3: flexible schedule, work days, phone / WhatsApp, map pin; v2: new app icon)
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  // drop older caches (old icons) and take over open pages
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('moussa-attendance-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.indexOf('/attendance/') !== 0) return;
  if (url.pathname.slice(-13) === '/version.json') return; // always from the network (update check)
  e.respondWith(fetch(req).then(function (res) {
    if (res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () { return caches.match(req, { ignoreSearch: true }); }));
});

// Reminders (تنبيهات): the server sends {t: title, b: body, u: url, g: tag, l: 'ar'|'en'}; the phone shows it.
// A tap opens the punch screen (employee) or the live board (manager, u = './#tab=board').
self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { t: e.data ? e.data.text() : '' }; }
  var en = d.l === 'en';
  var opts = { body: d.b || '', data: { u: d.u || './' }, icon: 'icon-192.png', lang: en ? 'en' : 'ar', dir: en ? 'ltr' : 'rtl' };
  if (d.g) { opts.tag = d.g; opts.renotify = true; }
  e.waitUntil(self.registration.showNotification(d.t || (en ? 'Attendance' : 'حضور الموسى'), opts));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = new URL((e.notification.data && e.notification.data.u) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (c.url.indexOf(self.registration.scope) === 0 && 'focus' in c) {
        c.postMessage({ type: 'att-notify-open', url: url });
        return c.focus();
      }
    }
    return self.clients.openWindow ? self.clients.openWindow(url) : null;
  }));
});
