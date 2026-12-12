/* ============================================================
   PWA — تسجيل السيرفس ووركر + شريط «ثبّت التطبيق»
   ملف إضافي فقط: مفيش فيه أي تغيير على سلوك الصفحات الموجودة،
   ولا بيمس أي حاجة خاصة بفتح أو قفل الكتب.
   ============================================================ */
(function () {
  'use strict';

  var root = document.documentElement;
  var isEn = (root.getAttribute('lang') || '').toLowerCase().indexOf('en') === 0;
  var T = isEn
    ? {
        title: 'Keep the library on your phone',
        note: 'An icon on your home screen that opens straight away, like an app.',
        iosNote: 'In Safari: tap Share, then “Add to Home Screen”.',
        yes: 'Install',
        later: 'Later',
        ok: 'OK',
        installed: 'Already on this device',
        manualChrome: 'From the Chrome menu (⋮) choose “Install app” or “Add to Home screen”.',
        manualSafari: 'In Safari: tap Share, then “Add to Home Screen”.'
      }
    : {
        title: 'خلّي المكتبة تطبيق على الموبايل',
        note: 'أيقونة على شاشة الموبايل، وتفتح على طول من غير متصفح.',
        iosNote: 'في سفاري: اضغط زر المشاركة، وبعدها «إضافة إلى الشاشة الرئيسية».',
        yes: 'تثبيت',
        later: 'لاحقًا',
        ok: 'تمام',
        installed: 'التطبيق متثبت على جهازك',
        manualChrome: 'من قائمة كروم (⋮) اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».',
        manualSafari: 'في سفاري: اضغط زر المشاركة، وبعدها «إضافة إلى الشاشة الرئيسية».'
      };

  /* ---------- 1) السيرفس ووركر ---------- */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {});
    });
  }

  /* ---------- 2) شريط التثبيت ---------- */
  var HIDE_KEY = 'pwa-install-hidden';

  function readHidden() {
    try { return window.localStorage.getItem(HIDE_KEY) === '1'; } catch (e) { return false; }
  }

  function writeHidden() {
    try { window.localStorage.setItem(HIDE_KEY, '1'); } catch (e) {}
  }

  function isStandalone() {
    try {
      if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
      if (window.matchMedia && window.matchMedia('(display-mode: fullscreen)').matches) return true;
      if (window.matchMedia && window.matchMedia('(display-mode: minimal-ui)').matches) return true;
    } catch (e) {}
    return window.navigator.standalone === true;
  }

  var banner = null;
  var promptEvent = null;

  /* ---------- 2ب) بطاقة التثبيت الثابتة في الصفحة ----------
     الصفحة اللي فيها البطاقة مبيظهرش فيها البانر العائم.
     البطاقة: الأيقونة + العنوان + سطر قصير + زرار التثبيت، ومفيش كلام تاني.
     لو كروم مش باعت beforeinstallprompt، الزرار بيفضل ظاهر زي ما هو،
     وأول ما يتداس بيظهر سطر واحد فيه خطوات التثبيت اليدوي. */
  var card = document.querySelector('[data-pwa-card]');
  var cardBtn = card ? card.querySelector('[data-pwa-install]') : null;
  var cardNote = card ? card.querySelector('[data-pwa-note]') : null;

  function cardSay(text) {
    if (!cardNote) return;
    cardNote.textContent = text;
    cardNote.hidden = false;
  }

  function cardInstalled() {
    if (!cardBtn) return;
    cardBtn.textContent = T.installed;
    cardBtn.disabled = true;
  }

  function promptInstall(done) {
    if (!promptEvent) {
      if (done) done('hint');
      return;
    }
    var ev = promptEvent;
    promptEvent = null;
    var choice = null;
    try { ev.prompt(); } catch (e) {}
    try { choice = ev.userChoice; } catch (e) {}
    if (choice && typeof choice.then === 'function') {
      choice.then(function (res) {
        if (done) done(res && res.outcome === 'accepted' ? 'done' : 'hint');
      }).catch(function () {
        if (done) done('hint');
      });
    } else if (done) {
      done('hint');
    }
  }

  function build(ios) {
    banner = document.createElement('div');
    banner.className = 'pwa-install';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-label', T.title);

    var icon = document.createElement('img');
    icon.className = 'pwa-install__icon';
    icon.src = '/assets/icons/icon-192.png';
    icon.alt = '';
    icon.width = 44;
    icon.height = 44;

    var text = document.createElement('div');
    text.className = 'pwa-install__text';

    var title = document.createElement('span');
    title.className = 'pwa-install__title';
    title.textContent = T.title;

    var note = document.createElement('span');
    note.className = 'pwa-install__note';
    note.textContent = ios ? T.iosNote : T.note;

    text.appendChild(title);
    text.appendChild(note);

    var actions = document.createElement('div');
    actions.className = 'pwa-install__actions';

    var yes = document.createElement('button');
    yes.type = 'button';
    yes.className = 'pwa-install__yes';
    yes.textContent = ios ? T.ok : T.yes;

    var later = document.createElement('button');
    later.type = 'button';
    later.className = 'pwa-install__later';
    later.textContent = ios ? T.later : T.later;

    actions.appendChild(yes);
    actions.appendChild(later);

    banner.appendChild(icon);
    banner.appendChild(text);
    banner.appendChild(actions);

    yes.addEventListener('click', function () {
      if (promptEvent) {
        var ev = promptEvent;
        promptEvent = null;
        hide();
        try { ev.prompt(); } catch (e) {}
      } else {
        hide();
        writeHidden();
      }
    });

    later.addEventListener('click', function () {
      hide();
      writeHidden();
    });

    document.body.appendChild(banner);
  }

  function show(ios) {
    /* الصفحة اللي فيها بطاقة ثابتة مش محتاجة البانر العائم */
    if (card) return;
    if (isStandalone() || readHidden()) return;
    if (!banner) build(!!ios);
    banner.classList.add('is-on');
  }

  function hide() {
    if (banner) banner.classList.remove('is-on');
  }

  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    promptEvent = event;
    if (card) return;
    show(false);
  });

  window.addEventListener('appinstalled', function () {
    promptEvent = null;
    hide();
    writeHidden();
    cardInstalled();
  });

  /* سفاري على الآيفون مش بيبعت beforeinstallprompt: بنشرح الطريقة اليدوية. */
  var ua = navigator.userAgent || '';
  var isIOS = /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isSafari = /safari/i.test(ua) && !/chrome|crios|fxios|edgios|android/i.test(ua);

  if (isIOS && isSafari) {
    window.addEventListener('load', function () {
      window.setTimeout(function () { show(true); }, 1500);
    });
  }

  /* ---------- 2ج) تشغيل بطاقة التثبيت ---------- */
  if (card) {
    if (isStandalone()) cardInstalled();

    if (cardBtn) {
      cardBtn.addEventListener('click', function () {
        if (promptEvent) {
          promptInstall(function (result) {
            if (result === 'done') cardInstalled();
            else cardSay(isIOS && isSafari ? T.manualSafari : T.manualChrome);
          });
          return;
        }
        cardSay(isIOS && isSafari ? T.manualSafari : T.manualChrome);
      });
    }
  }
  /* ---------- 4) إشعار الكتب الجديدة ----------
     بيظهر مرة واحدة جوه التطبيق المتثبت على صفحة المكتبة، وبيسأل لوحده.
     الاشتراك بيتحفظ في الـWorker المجاني، ومفيش أي علاقة ليه بفتح أو قفل الكتب. */
  var PUSH_URL = 'https://book-push.almokhtar5star.workers.dev';
  var VAPID_PUBLIC = 'BO3odRAI7v6U2AcXMpQztOyFdKRWYMBu1V22hnIUUwPz0iD-ejHvfmhAoY5gq0JuhuS1leLWV3s35iFKmQreu-w';
  var ASKED_KEY = 'push-asked';

  function pushAsked() {
    try { return window.localStorage.getItem(ASKED_KEY) === '1'; } catch (e) { return true; }
  }

  function pushMarkAsked() {
    try { window.localStorage.setItem(ASKED_KEY, '1'); } catch (e) {}
  }

  function keyToBytes(b64) {
    var pad = '===='.slice(0, (4 - (b64.length % 4)) % 4);
    var s2 = (b64 + pad).replace(/-/g, '+').replace(/_/g, '/');
    var raw = atob(s2);
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  var PT = isEn
    ? {
        title: 'Get new-book notifications?',
        note: 'We will tell you when a new book opens in the library. Nothing else.',
        yes: 'Turn on',
        later: 'Not now',
        done: 'Done. You will hear from us when a new book opens.',
        denied: 'Notifications are turned off in your browser settings.'
      }
    : {
        title: 'توصلك إشعارات الكتب الجديدة؟',
        note: 'هنبعتلك إشعار لما كتاب جديد يتفتح في المكتبة. مفيش رسايل تانية.',
        yes: 'فعّل الإشعارات',
        later: 'مش دلوقتي',
        done: 'تم. هنبعتلك إشعار لما كتاب جديد يتفتح.',
        denied: 'الإشعارات مقفولة من إعدادات المتصفح.'
      };

  function subscribePush() {
    return navigator.serviceWorker.ready.then(function (reg) {
      return reg.pushManager.getSubscription().then(function (existing) {
        if (existing) return existing;
        return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBytes(VAPID_PUBLIC) });
      });
    }).then(function (sub) {
      return fetch(PUSH_URL + '/subscribe', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(sub)
      });
    });
  }

  function showPushAsk() {
    if (!('Notification' in window) || !('serviceWorker' in navigator) || !navigator.serviceWorker) return;
    if (!('PushManager' in window)) return;
    if (!document.querySelector('.library')) return;
    if (!isStandalone()) return;
    if (Notification.permission !== 'default') return;
    if (pushAsked()) return;
    if (document.querySelector('.pwa-push')) return;

    var box = document.createElement('div');
    box.className = 'pwa-push';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', PT.title);

    var text = document.createElement('div');
    text.className = 'pwa-push__text';
    var t = document.createElement('span');
    t.className = 'pwa-push__title';
    t.textContent = PT.title;
    var n = document.createElement('span');
    n.className = 'pwa-push__note';
    n.textContent = PT.note;
    text.appendChild(t);
    text.appendChild(n);

    var actions = document.createElement('div');
    actions.className = 'pwa-push__actions';
    var yes = document.createElement('button');
    yes.type = 'button';
    yes.className = 'pwa-push__yes';
    yes.textContent = PT.yes;
    var later = document.createElement('button');
    later.type = 'button';
    later.className = 'pwa-push__later';
    later.textContent = PT.later;
    actions.appendChild(yes);
    actions.appendChild(later);

    box.appendChild(text);
    box.appendChild(actions);
    document.body.appendChild(box);

    function close(ms) {
      window.setTimeout(function () {
        if (box && box.parentNode) box.parentNode.removeChild(box);
      }, ms || 0);
    }

    yes.addEventListener('click', function () {
      yes.disabled = true;
      Notification.requestPermission().then(function (res) {
        if (res !== 'granted') {
          n.textContent = PT.denied;
          pushMarkAsked();
          close(2600);
          return;
        }
        return subscribePush().then(function () {
          t.textContent = PT.done;
          n.textContent = '';
          pushMarkAsked();
          close(3200);
        }).catch(function () {
          pushMarkAsked();
          close(0);
        });
      }).catch(function () {
        pushMarkAsked();
        close(0);
      });
    });

    later.addEventListener('click', function () {
      pushMarkAsked();
      close(0);
    });
  }

  if (document.querySelector('.library')) {
    window.addEventListener('load', function () {
      window.setTimeout(showPushAsk, 1500);
      /* خفيف: بيخلّي الـWorker يبص على إصدارات GitHub ويبعت إشعار لو فيه
         كتاب جديد. الـWorker بيتأكد بنفسه، فالتكرار مش بيبعت مرتين. */
      try {
        fetch(PUSH_URL + '/sync', { method: 'GET', mode: 'cors', cache: 'no-store' }).catch(function () {});
      } catch (e) {}
    });
  }

  /* ---------- 3) الوضع الليلي ---------- */
  var THEME_KEY = 'theme';
  var TT = isEn
    ? { toDark: 'Night', toLight: 'Day', labelDark: 'Switch to night mode', labelLight: 'Switch to day mode' }
    : { toDark: 'ليلي', toLight: 'نهاري', labelDark: 'تحويل للوضع الليلي', labelLight: 'تحويل للوضع النهاري' };

  function themeNow() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function themeApply(mode) {
    document.documentElement.setAttribute('data-theme', mode);
    document.documentElement.style.colorScheme = mode;
  }

  var themeBtn = null;

  var ICON_MOON = '<svg class="theme-toggle__ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<path d="M20.2 14.6A8.6 8.6 0 1 1 9.4 3.8a6.9 6.9 0 0 0 10.8 10.8z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>';
  var ICON_SUN = '<svg class="theme-toggle__ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<circle cx="12" cy="12" r="4.1" fill="none" stroke="currentColor" stroke-width="1.7"/>' +
    '<path d="M12 2.8v2.1M12 19.1v2.1M4.9 12H2.8M21.2 12h-2.1M6.6 6.6 5.1 5.1M18.9 18.9l-1.5-1.5M17.4 6.6l1.5-1.5M5.1 18.9l1.5-1.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';

  function themePaint() {
    if (!themeBtn) return;
    var dark = themeNow() === 'dark';
    themeBtn.innerHTML = (dark ? ICON_SUN : ICON_MOON) + '<span class="theme-toggle__txt"></span>';
    var label = themeBtn.querySelector('.theme-toggle__txt');
    if (label) label.textContent = dark ? TT.toLight : TT.toDark;
    themeBtn.setAttribute('aria-label', dark ? TT.labelLight : TT.labelDark);
    themeBtn.setAttribute('title', dark ? TT.labelLight : TT.labelDark);
    themeBtn.setAttribute('aria-pressed', dark ? 'true' : 'false');
  }

  var themeNav = document.querySelector('nav.site-nav');
  if (themeNav) {
    themeBtn = document.createElement('button');
    themeBtn.type = 'button';
    themeBtn.className = 'theme-toggle';
    themeBtn.addEventListener('click', function () {
      var next = themeNow() === 'dark' ? 'light' : 'dark';
      themeApply(next);
      try { window.localStorage.setItem(THEME_KEY, next); } catch (e) {}
      themePaint();
    });
    themePaint();
    var themeSw = themeNav.querySelector('.lang-switch');
    if (themeSw) themeNav.insertBefore(themeBtn, themeSw);
    else themeNav.appendChild(themeBtn);
  }

  /* لو المستخدم لسه ما اختارش بنفسه، بنمشي ورا إعداد الجهاز لو اتغيّر */
  try {
    if (window.matchMedia) {
      var mq = window.matchMedia('(prefers-color-scheme: dark)');
      var onSystemTheme = function (e) {
        var saved = null;
        try { saved = window.localStorage.getItem(THEME_KEY); } catch (err) {}
        if (saved === 'dark' || saved === 'light') return;
        themeApply(e.matches ? 'dark' : 'light');
        themePaint();
      };
      if (mq.addEventListener) mq.addEventListener('change', onSystemTheme);
      else if (mq.addListener) mq.addListener(onSystemTheme);
    }
  } catch (e) {}

})();
