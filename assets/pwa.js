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
        ok: 'OK'
      }
    : {
        title: 'خلّي المكتبة تطبيق على الموبايل',
        note: 'أيقونة على شاشة الموبايل، وتفتح على طول من غير متصفح.',
        iosNote: 'في سفاري: اضغط زر المشاركة، وبعدها «إضافة إلى الشاشة الرئيسية».',
        yes: 'تثبيت',
        later: 'لاحقًا',
        ok: 'تمام'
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
     لو الصفحة فيها بطاقة مكتوبة في الـHTML، البانر العائم مبيظهرش خالص،
     والبطاقة هي اللي بتشيل زرار التثبيت. نفس حدث beforeinstallprompt. */
  var card = document.querySelector('[data-pwa-card]');
  var cardBtn = card ? card.querySelector('[data-pwa-install]') : null;
  var cardHint = card ? card.querySelector('[data-pwa-hint]') : null;
  var cardSteps = card ? card.querySelector('[data-pwa-steps]') : null;
  var cardDone = card ? card.querySelector('[data-pwa-done]') : null;

  /* ready: الزرار شغال | hint: نص إرشادي | steps: خطوات الآيفون | done: متثبت */
  function setCard(state) {
    if (!card) return;
    if (cardBtn) cardBtn.hidden = state !== 'ready';
    if (cardHint) cardHint.hidden = state !== 'hint';
    if (cardSteps) cardSteps.hidden = state !== 'steps';
    if (cardDone) cardDone.hidden = state !== 'done';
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
    if (card) {
      setCard('ready');
      return;
    }
    show(false);
  });

  window.addEventListener('appinstalled', function () {
    promptEvent = null;
    hide();
    writeHidden();
    setCard('done');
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
    if (isStandalone()) {
      setCard('done');
    } else if (isIOS && isSafari) {
      setCard('steps');
    } else {
      setCard('hint');
    }

    if (cardBtn) {
      cardBtn.addEventListener('click', function () {
        promptInstall(function (result) { setCard(result); });
      });
    }
  }
})();
