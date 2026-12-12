/* ============================================================
   Service worker — مكتبة الشيف محمد المختار
   ------------------------------------------------------------
   بيخلّي الموقع يتثبت كتطبيق ويشتغل من غير نت.
   مهم: مفيش أي حاجة هنا بتفتح كتاب أو بتقفل كتاب.
   فتح وقفل الكتب بيتحقق من GitHub مباشرة كل مرة،
   والسيرفس ووركر مش بيلمس أي طلب بره الموقع ولا أي طلب HEAD.
   ============================================================ */
'use strict';

var VERSION = 'v5';
var SHELL = 'chef-shell-' + VERSION;
var PAGES = 'chef-pages-' + VERSION;
var FILES = 'chef-files-' + VERSION;

/* ملفات أساسية تتخزن مع التثبيت. لو واحد منها ناقص التثبيت بيكمل عادي. */
var PRECACHE = [
  '/offline.html',
  '/assets/style.css',
  '/assets/pwa.css',
  '/assets/theme.js',
  '/manifest.json',
  '/assets/icons/icon-192.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(SHELL).then(function (cache) {
      return Promise.all(PRECACHE.map(function (url) {
        return fetch(new Request(url, { cache: 'reload' }))
          .then(function (res) { if (res && res.ok) return cache.put(url, res); })
          .catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

/* بيحدّث نسخة الملفات الأساسية في الخلفية، عشان صفحة «مفيش نت»
   وملفات التنسيق تفضل مطابقة للموقع بعد أي تعديل. */
var refreshed = false;

function refreshShell() {
  if (refreshed) return;
  refreshed = true;
  caches.open(SHELL).then(function (cache) {
    return Promise.all(PRECACHE.map(function (url) {
      return fetch(new Request(url, { cache: 'reload' }))
        .then(function (res) { if (res && res.ok) return cache.put(url, res); })
        .catch(function () {});
    }));
  }).catch(function () {});
}

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (key) {
        if (key !== SHELL && key !== PAGES && key !== FILES) return caches.delete(key);
        return null;
      }));
    }).then(function () { return self.clients.claim(); })
  );
  refreshShell();
});

self.addEventListener('message', function (event) {
  var data = event.data || {};
  if (data.type === 'SKIP_WAITING') self.skipWaiting();
});

function cachePut(name, request, response) {
  if (!response || !response.ok || response.type !== 'basic') return;
  var copy = response.clone();
  caches.open(name).then(function (cache) { cache.put(request, copy); }).catch(function () {});
}

function offlinePage() {
  return caches.match('/offline.html').then(function (hit) {
    return hit || new Response('', { status: 503, statusText: 'Offline' });
  });
}

/* صفحات HTML: الشبكة الأول، ولو مفيش نت نعرض آخر نسخة محفوظة. */
function networkFirst(request) {
  return fetch(request).then(function (response) {
    cachePut(PAGES, request, response);
    return response;
  }).catch(function () {
    return caches.match(request).then(function (hit) {
      if (hit) return hit;
      var path = new URL(request.url).pathname;
      return caches.match(path).then(function (samePath) {
        if (samePath) return samePath;
        return offlinePage();
      });
    });
  });
}

/* ملفات ثابتة (أغلفة، خطوط، أيقونات): من الكاش الأول وبعدها الشبكة. */
function cacheFirst(request) {
  return caches.match(request).then(function (hit) {
    if (hit) return hit;
    return fetch(request).then(function (response) {
      cachePut(FILES, request, response);
      return response;
    });
  });
}

/* ---------- إشعارات الكتب الجديدة (Web Push) ----------
   بتوصل من الـWorker المجاني لما كتاب يتفتح. مفيش أي علاقة ليها بفتح
   أو قفل الكتب: الإشعار بيقول بس إن فيه كتاب جديد اتفتح. */
self.addEventListener('push', function (event) {
  var data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) {}
  var title = data.title || 'مكتبة الشيف محمد المختار';
  var body = data.body || 'فيه جديد في المكتبة.';
  var url = data.url || '/index.html#books';
  event.waitUntil(
    self.registration.showNotification(title, {
      body: body,
      icon: '/assets/icons/icon-192.png',
      badge: '/assets/icons/icon-192.png',
      dir: 'rtl',
      lang: 'ar',
      tag: data.tag || 'library',
      data: { url: url }
    })
  );
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var url = (event.notification.data && event.notification.data.url) || '/index.html#books';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        if (c.url.indexOf(self.location.origin) === 0 && 'focus' in c) {
          if ('navigate' in c) { try { c.navigate(url); } catch (e) {} }
          return c.focus();
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(url);
    })
  );
});

self.addEventListener('fetch', function (event) {
  var request = event.request;

  /* أي طلب مش GET (زي فحص وجود ملف PDF بـ HEAD) يروح للشبكة زي ما هو. */
  if (request.method !== 'GET') return;

  var url;
  try { url = new URL(request.url); } catch (e) { return; }

  /* بره الموقع (GitHub API، عداد الزوار، روابط التحميل): ممنوع نتدخل. */
  if (url.origin !== self.location.origin) return;

  /* لوحة الزوار الخاصة: ممنوع تتخزن. */
  if (/^\/stats-[^/]*\.html$/.test(url.pathname)) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request));
    refreshShell();
    return;
  }

  /* ملف صغير بيحدد الوضع الليلي قبل الرسم: من الكاش على طول عشان مفيش لمعة. */
  if (url.pathname === '/assets/theme.js') {
    event.respondWith(cacheFirst(request));
    return;
  }

  if (/^\/(covers|assets\/fonts|assets\/icons)\//.test(url.pathname)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  event.respondWith(networkFirst(request));
});
