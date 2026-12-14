/* copy-link button on single book pages */
(function () {
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var url = btn.getAttribute('data-copy') || location.href;
      var done = function () {
        var old = btn.textContent;
        btn.textContent = btn.getAttribute('data-copied') || 'Copied';
        setTimeout(function () { btn.textContent = old; }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done, done);
      } else {
        var t = document.createElement('textarea');
        t.value = url; document.body.appendChild(t); t.select();
        try { document.execCommand('copy'); } catch (e) {}
        document.body.removeChild(t); done();
      }
    });
  });
})();

/* keep the library count current without regenerating every page */
(function () {
  var el = document.querySelector('.bk-more-lead');
  if (!el) return;
  var ar = (document.documentElement.lang || '').indexOf('ar') === 0;
  el.textContent = ar
    ? 'الكتاب جزء من مكتبة ١٠١ مرجعًا في فنون الطهي والضيافة، هدية لوجه الله.'
    : 'This book is part of a library of 101 reference books on culinary arts and hospitality, a gift.';
})();

/* open state: when a published GitHub release exists for this book number,
   swap the closed status for a real download link. No release keeps the page
   exactly as written (closed). */
(function () {
  var st = document.querySelector('.bk-status');
  var m = location.pathname.match(/\/book\/(\d{1,3})\.html$/);
  if (!st || !m || typeof fetch !== 'function') return;
  var num = String(parseInt(m[1], 10));
  var ar = (document.documentElement.lang || '').indexOf('ar') === 0;
  var REPO = 'elmokhtar5star/elmokhtar5star.github.io';
  function digits(s) {
    return String(s || '').replace(/[\u0660-\u0669\u06F0-\u06F9]/g, function (c) {
      return String.fromCharCode(c.charCodeAt(0) - (c.charCodeAt(0) >= 0x06F0 ? 0x06F0 : 0x0660) + 48);
    });
  }
  function open(url) {
    if (!/^https:\/\/github\.com\//.test(url)) return;
    while (st.firstChild) st.removeChild(st.firstChild);
    var pill = document.createElement('span');
    pill.className = 'bk-pill';
    pill.textContent = ar ? 'متاح' : 'Available';
    st.appendChild(pill);
    st.appendChild(document.createTextNode(ar ? 'الكتاب متاح للتحميل الآن. ' : 'The book is available to download now. '));
    var a = document.createElement('a');
    a.className = 'btn';
    a.href = url;
    a.setAttribute('download', '');
    a.textContent = ar ? 'تحميل PDF' : 'Download PDF';
    st.appendChild(a);
  }
  fetch('https://api.github.com/repos/' + REPO + '/releases?per_page=100', {
    headers: { 'Accept': 'application/vnd.github+json' }
  }).then(function (r) { return r.ok ? r.json() : []; }).then(function (list) {
    var url = '';
    (list || []).forEach(function (rel) {
      if (!rel || rel.draft || url) return;
      var t = digits(rel.tag_name).match(/(\d{1,3})\s*$/);
      var asset = (rel.assets || [])[0];
      if (t && String(parseInt(t[1], 10)) === num && asset && asset.browser_download_url) url = asset.browser_download_url;
    });
    if (url) open(url);
  }).catch(function () {});
})();


/* contact link in the book-page nav */
(function () {
  var nav = document.querySelector('nav.site-nav');
  if (!nav) return;
  if (nav.querySelector('a[href="/contact.html"]')) return;
  var en = (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0;
  var a = document.createElement('a');
  a.href = en ? '/en/contact.html' : '/contact.html';
  a.textContent = en ? 'Contact' : 'تواصل';
  var sw = nav.querySelector('.lang-switch');
  if (sw) nav.insertBefore(a, sw); else nav.appendChild(a);
})();

/* opening-date note + facebook follow button, under the share row of every book page */
(function () {
  var share = document.querySelector('.bk-share');
  if (!share || document.querySelector('.bk-fb')) return;
  var en = (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0;
  var box = document.createElement('div');
  box.className = 'bk-fb';
  var note = document.createElement('p');
  note.className = 'bk-fb-note';
  note.textContent = en
    ? 'The opening date of each book follows a teaching plan from the chef in charge, and is announced on his personal Facebook page. To know when a book opens, tap the Follow button below.'
    : 'ميعاد فتح الكتاب هيكون حسب خطة تعليمية من الشيف المسؤول، ويعلن عنه على صفحته الشخصية على فيسبوك. لمعرفة ميعاد فتح الكتاب اضغط على زر المتابعة أدناه.';
  var a = document.createElement('a');
  a.className = 'bk-fb-btn';
  a.href = 'https://www.facebook.com/Abomawada5star';
  a.target = '_blank';
  a.rel = 'noopener';
  var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 320 512');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', 'M279.14 288l14.22-92.66h-88.91v-60.13c0-25.35 12.42-50.06 52.24-50.06h40.42V6.26S260.43 0 225.36 0c-73.22 0-121.08 44.38-121.08 124.72v70.62H22.89V288h81.39v224h100.17V288z');
  svg.appendChild(p);
  a.appendChild(svg);
  a.appendChild(document.createTextNode(en ? 'Follow on Facebook' : 'متابعة على فيسبوك'));
  box.appendChild(note);
  box.appendChild(a);
  share.parentNode.insertBefore(box, share.nextSibling);
})();

/* مشاركة الكتاب من زر المشاركة الأصلي في الموبايل (نفس لينك الصفحة + اسم الكتاب)،
   والصورة الجاهزة للنشر — الاتنين بيتضافوا فوق صف المشاركة الموجود،
   وروابط واتساب/فيسبوك/نسخ اللينك بتفضل زي ما هي لو الجهاز مش بيدعم المشاركة الأصلية. */
(function () {
  var share = document.querySelector('.bk-share');
  if (!share) return;
  var en = (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0;
  var titleEl = document.querySelector('.bk-title');
  var bookTitle = (titleEl ? titleEl.textContent : document.title || '').replace(/\s+/g, ' ').trim();
  var pageUrl = location.href;

  if (typeof navigator.share === 'function') {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bk-share-primary';
    btn.textContent = en ? 'Share' : 'مشاركة';
    btn.addEventListener('click', function () {
      var data = { title: bookTitle, text: bookTitle, url: pageUrl };
      var p;
      try { p = navigator.share(data); } catch (e) { return; }
      if (p && typeof p.catch === 'function') p.catch(function () {});
    });
    share.insertBefore(btn, share.firstChild);
  }

  var m = location.pathname.match(/\/book\/(\d{1,3})\.html$/);
  if (!m) return;
  var num = String(parseInt(m[1], 10));
  var a = document.createElement('a');
  a.className = 'bk-share-poster';
  a.href = '/posters/' + (num.length < 2 ? '0' + num : num) + '.jpg';
  a.setAttribute('download', (en ? 'book-' : 'kitab-') + num + '.jpg');
  a.textContent = en ? 'Book image' : 'صورة الكتاب للنشر';
  share.appendChild(a);

  var story = document.createElement('a');
  story.className = 'bk-share-poster bk-share-poster--story';
  story.href = '/posters/' + (num.length < 2 ? '0' + num : num) + '-story.jpg';
  story.setAttribute('download', (en ? 'book-' : 'kitab-') + num + '-story.jpg');
  story.textContent = en ? 'Story 1080×1350' : 'ستوري ١٠٨٠×١٣٥٠';
  share.appendChild(story);
})();

/* English book pages: keep nav links and PWA metadata on the English version.
   Arabic pages are untouched (guarded by lang). */
(function () {
  var en = (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0;
  if (!en) return;
  var nav = document.querySelector('nav.site-nav');
  if (nav) {
    var books = nav.querySelector('a[href="#books"]');
    if (books) books.setAttribute('href', '../#books');
    var about = nav.querySelector('a[href="#about"]');
    if (about) about.setAttribute('href', '../#about');
  }
  var title = document.querySelector('meta[name="apple-mobile-web-app-title"]');
  if (title) title.setAttribute('content', "Chef's Library");
  var man = document.querySelector('link[rel="manifest"]');
  if (man) man.setAttribute('href', '../manifest.json');
})();
