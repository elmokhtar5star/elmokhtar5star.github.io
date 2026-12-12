/* Interface strings: Arabic by default; the English page supplies window.SITE_STRINGS. */
function siteStrings() {
  var d = {
    download: '\u062a\u062d\u0645\u064a\u0644 PDF',
    soon: '\u0642\u0631\u064a\u0628\u064b\u0627',
    open: '\u0627\u0644\u0643\u062a\u0627\u0628 \u0645\u062a\u0627\u062d \u0644\u0644\u062a\u062d\u0645\u064a\u0644.',
    locked: '\u0627\u0644\u062a\u062d\u0645\u064a\u0644 \u0645\u0642\u0641\u0648\u0644 \u062d\u0627\u0644\u064a\u064b\u0627 \u2014 \u0627\u0644\u0643\u062a\u0627\u0628 \u0647\u064a\u062a\u0641\u062a\u062d \u0644\u0645\u0627 \u0646\u0648\u0627\u0641\u0642 \u0639\u0644\u064a\u0647.',
    share: '\u0645\u0634\u0627\u0631\u0643\u0629',
    copy: '\u0646\u0633\u062e \u0627\u0644\u0644\u064a\u0646\u0643',
    copied: '\u062a\u0645 \u0646\u0633\u062e \u0627\u0644\u0644\u064a\u0646\u0643',
    whatsapp: '\u0648\u0627\u062a\u0633\u0627\u0628',
    brand: '\u0627\u0644\u0634\u064a\u0641 \u0645\u062d\u0645\u062f \u0627\u0644\u0645\u062e\u062a\u0627\u0631'
  };
  var o = window.SITE_STRINGS || {};
  for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) d[k] = o[k];
  return d;
}

(function () {
  /* Library search */
  var input = document.getElementById('book-search');
  if (input) {
    var countEl = document.getElementById('count');
    var emptyEl = document.getElementById('empty');
    var entries = Array.prototype.slice.call(document.querySelectorAll('.entry'));
    var shelves = Array.prototype.slice.call(document.querySelectorAll('.shelf'));
    var apply = function () {
      var q = input.value.trim().toLowerCase();
      var shown = 0;
      entries.forEach(function (el) {
        var hay = (el.getAttribute('data-search') || '').toLowerCase();
        var hit = !q || hay.indexOf(q) !== -1;
        el.hidden = !hit;
        if (hit) shown++;
      });
      shelves.forEach(function (s) {
        var any = Array.prototype.some.call(s.querySelectorAll('.entry'), function (e) {
          return !e.hidden;
        });
        s.hidden = !any;
      });
      if (countEl) countEl.textContent = shown;
      if (emptyEl) emptyEl.hidden = shown !== 0;
    };
    input.addEventListener('input', apply);
  }

  /* A book opens when its switch in data/published.js is 1, or when a published
     GitHub release tagged with its number exists. When a release exists its
     first asset is the file; books/ stays as a fallback for a file uploaded the
     old way. A book with neither shows nothing. */
  var REPO = 'elmokhtar5star/elmokhtar5star.github.io';
  var openTags = Array.prototype.slice.call(document.querySelectorAll('[data-download]'));

  function showLink(tag, url) {
    if (!/^https:\/\/github\.com\//.test(url) && url.indexOf('books/') !== 0) return;
    var a = document.createElement('a');
    a.className = 'tag tag-live';
    a.href = url;
    a.setAttribute('download', '');
    a.textContent = tag.getAttribute('data-label') || siteStrings().download;
    var row = tag.closest('.entry');
    if (row) row.setAttribute('data-open-url', url);
    tag.replaceWith(a);
  }

  function numFromTag(name) {
    /* Accept the number in English or Arabic-Indic digits, at the end of the
       tag: "12", "book-12", "v12", "كتاب 12", "١٢". */
    var s = String(name || '').replace(/[\u0660-\u0669\u06F0-\u06F9]/g, function (c) {
      var base = c.charCodeAt(0) >= 0x06F0 ? 0x06F0 : 0x0660;
      return String.fromCharCode(c.charCodeAt(0) - base + 48);
    });
    var m = s.match(/(\d{1,2})\s*$/);
    if (!m) return '';
    var n = parseInt(m[1], 10);
    return n >= 1 && n <= 99 ? String(n) : '';
  }

  function applyOpenings(releaseUrls) {
    openTags.forEach(function (tag) {
      var num = String(tag.getAttribute('data-num') || '');
      if (releaseUrls[num]) { showLink(tag, releaseUrls[num]); return; }
      if (String((window.PUBLISHED || {})[num]) !== '1') return;
      var file = tag.getAttribute('data-file');
      if (!file) return;
      var url = 'books/' + encodeURIComponent(file);
      fetch(url, { method: 'HEAD' })
        .then(function (r) { if (r.ok) showLink(tag, url); })
        .catch(function () {});
    });
  }

  var releaseUrls = {};
  var fromNetwork = false;
  if (typeof fetch === 'function') {
    fetch('https://api.github.com/repos/' + REPO + '/releases?per_page=100', {
      headers: { 'Accept': 'application/vnd.github+json' }
    })
      .then(function (r) { fromNetwork = !!r.ok; return r.ok ? r.json() : []; })
      .then(function (list) {
        (list || []).forEach(function (rel) {
          if (!rel || rel.draft) return;
          var num = numFromTag(rel.tag_name);
          var asset = (rel.assets || [])[0];
          if (num && asset && asset.browser_download_url) releaseUrls[num] = asset.browser_download_url;
        });
      })
      .catch(function () {
        /* Keep working if GitHub's API is rate limited or offline: reuse the
           last good list this browser saw. */
        try {
          var cached = window.localStorage.getItem('openBooks');
          if (cached) releaseUrls = JSON.parse(cached) || {};
        } catch (e) {}
      })
      .then(function () {
        try {
          if (Object.keys(releaseUrls).length) window.localStorage.setItem('openBooks', JSON.stringify(releaseUrls));
        } catch (e) {}
        applyOpenings(releaseUrls);
        markNew(releaseUrls, fromNetwork);
      });
  } else {
    applyOpenings(releaseUrls);
  }

  /* «جديد» — books that opened since this browser last looked at the library.
     The release list above is already fetched, so nothing extra is requested and
     nothing is stored anywhere but this browser. A first visit records the list
     without marking anything. */
  var SEEN_KEY = 'librarySeen';
  var EN = (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0;

  function newLine(n) {
    if (EN) return n === 1 ? 'A new book has opened since your last visit' : n + ' new books have opened since your last visit';
    if (n === 1) return 'فيه كتاب جديد اتفتح من آخر زيارة';
    if (n === 2) return 'فيه كتابين جداد اتفتحوا من آخر زيارة';
    if (n <= 10) return 'فيه ' + n + ' كتب جديدة اتفتحت من آخر زيارة';
    return 'فيه ' + n + ' كتاب جديد اتفتحوا من آخر زيارة';
  }

  function markNew(urls, authoritative) {
    var nums = Object.keys(urls || {}).sort(function (a, b) { return parseInt(a, 10) - parseInt(b, 10); });
    var seen = null;
    try {
      var raw = window.localStorage.getItem(SEEN_KEY);
      seen = raw ? JSON.parse(raw) : null;
    } catch (e) {}
    var haveSeen = Object.prototype.toString.call(seen) === '[object Array]';
    var fresh = [];
    if (haveSeen) {
      nums.forEach(function (n) { if (seen.indexOf(String(n)) === -1) fresh.push(String(n)); });
    }
    if (authoritative) {
      try { window.localStorage.setItem(SEEN_KEY, JSON.stringify(nums)); } catch (e) {}
    }
    if (!fresh.length) return;

    fresh.forEach(function (num) {
      var tag = document.querySelector('.entry .tag[data-num="' + num + '"]');
      var row = tag ? tag.closest('.entry') : null;
      if (!row) return;
      var foot = row.querySelector('.entry-foot');
      if (!foot || foot.querySelector('.tag-new')) return;
      var pill = document.createElement('span');
      pill.className = 'tag tag-new';
      pill.textContent = EN ? 'New' : 'جديد';
      foot.insertBefore(pill, foot.firstChild);
    });

    var note = document.querySelector('.library-note');
    if (note && !document.querySelector('.library-new')) {
      var line = document.createElement('p');
      line.className = 'library-new';
      line.textContent = newLine(fresh.length);
      note.parentNode.insertBefore(line, note.nextSibling);
    }
  }
})();

/* Book details: every row opens its own details sheet. Nothing here
   touches the download switch; a closed book stays closed. */
(function () {
  var dlg = document.getElementById('book-dialog');
  if (!dlg || typeof dlg.showModal !== 'function') return;

  var elNum = document.getElementById('bd-num');
  var elSec = document.getElementById('bd-section');
  var elTitle = document.getElementById('bd-title');
  var elMeta = document.getElementById('bd-meta');
  var elBlurb = document.getElementById('bd-blurb');
  var elCover = document.getElementById('bd-cover');
  var lastBtn = null;
  var currentNum = '';
  var origTitle = document.title;
  var metaDesc = document.querySelector('meta[name="description"]');
  var origDesc = metaDesc ? metaDesc.getAttribute('content') : '';

  /* Share row: native share (where the device has it), copy link, WhatsApp. */
  var shareBox = document.createElement('div');
  shareBox.className = 'bd-share';
  var btnShare = document.createElement('button');
  btnShare.type = 'button'; btnShare.className = 'bd-sharebtn';
  var btnCopy = document.createElement('button');
  btnCopy.type = 'button'; btnCopy.className = 'bd-sharebtn';
  var linkWa = document.createElement('a');
  linkWa.className = 'bd-sharebtn';
  linkWa.target = '_blank'; linkWa.rel = 'noopener noreferrer';
  var shareUrl = '', shareText = '';
  btnShare.textContent = siteStrings().share;
  btnCopy.textContent = siteStrings().copy;
  linkWa.textContent = siteStrings().whatsapp;
  if (typeof navigator.share === 'function') shareBox.appendChild(btnShare);
  shareBox.appendChild(btnCopy);
  shareBox.appendChild(linkWa);
  var isAr = (document.documentElement.lang || '').indexOf('ar') === 0;
  var pageLink = document.createElement('a');
  pageLink.className = 'bd-sharebtn';
  pageLink.textContent = isAr ? '\u0635\u0641\u062d\u0629 \u0627\u0644\u0643\u062a\u0627\u0628' : 'Book page';
  shareBox.appendChild(pageLink);
  var actions = dlg.querySelector('.bd-actions');
  if (actions && actions.parentNode) actions.parentNode.insertBefore(shareBox, actions);

  function updateShare(num, title) {
    var pageNum = String(num).replace(/[\u0660-\u0669\u06F0-\u06F9]/g, function (c) {
      var base = c.charCodeAt(0) >= 0x06F0 ? 0x06F0 : 0x0660;
      return String.fromCharCode(c.charCodeAt(0) - base + 48);
    }).replace(/^0+(?=\d)/, '');
    pageLink.href = (isAr ? '/book/' : '/en/book/') + pageNum + '.html';
    shareUrl = location.origin + location.pathname + '#book-' + num;
    shareText = title + ' \u2014 ' + siteStrings().brand;
    linkWa.href = 'https://wa.me/?text=' + encodeURIComponent(shareText + '\n' + shareUrl);
    btnCopy.textContent = siteStrings().copy;
  }
  btnShare.addEventListener('click', function () {
    navigator.share({ title: shareText, text: shareText, url: shareUrl }).catch(function () {});
  });
  btnCopy.addEventListener('click', function () {
    var done = function () {
      btnCopy.textContent = siteStrings().copied;
      setTimeout(function () { btnCopy.textContent = siteStrings().copy; }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(shareUrl).then(done, function () { fallbackCopy(); });
    } else { fallbackCopy(); }
    function fallbackCopy() {
      var ta = document.createElement('textarea');
      ta.value = shareUrl; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      dlg.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (err) {}
      dlg.removeChild(ta);
    }
  });

  function openFromHash() {
    var m = /^#book-(\d{1,2})$/.exec(location.hash || '');
    if (!m || dlg.open) return;
    var li = document.getElementById('book-' + parseInt(m[1], 10));
    var b = li ? li.querySelector('[data-details]') : null;
    if (b) b.click();
  }
  window.addEventListener('hashchange', openFromHash);

  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('[data-details]') : null;
    if (!btn) return;
    e.preventDefault();

    var row = btn.closest('.entry');
    var shelf = row ? row.closest('.shelf') : null;
    var num = btn.getAttribute('data-num') || '';
    var titleEl = row ? row.querySelector('.entry-title') : null;
    var metaEl = row ? row.querySelector('.entry-meta') : null;
    var coverEl = row ? row.querySelector('.entry-cover') : null;

    elNum.textContent = num.length === 1 ? '0' + num : num;
    elSec.textContent = shelf ? (shelf.getAttribute('data-section') || '') : '';
    elTitle.textContent = titleEl ? titleEl.textContent.trim() : '';
    elMeta.textContent = metaEl ? metaEl.textContent.trim() : '';

    var blurb = (window.BOOK_DETAILS && window.BOOK_DETAILS[num]) || '';
    elBlurb.textContent = blurb;
    elBlurb.hidden = !blurb;

    if (coverEl && coverEl.getAttribute('src')) {
      elCover.setAttribute('src', coverEl.getAttribute('src'));
      elCover.setAttribute('alt', elTitle.textContent);
      elCover.hidden = false;
    } else {
      elCover.hidden = true;
    }

    var openUrl = row ? row.getAttribute('data-open-url') : '';
    var status = document.getElementById('bd-status');
    if (status) {
      status.textContent = '';
      var chip, note;
      if (openUrl) {
        chip = document.createElement('a');
        chip.className = 'tag tag-live';
        chip.href = openUrl;
        chip.setAttribute('download', '');
        chip.textContent = siteStrings().download;
        note = siteStrings().open;
      } else {
        chip = document.createElement('span');
        chip.className = 'tag';
        chip.textContent = siteStrings().soon;
        note = siteStrings().locked;
      }
      status.appendChild(chip);
      var noteEl = document.createElement('span');
      noteEl.className = 'bd-note';
      noteEl.textContent = note;
      status.appendChild(noteEl);
    }

    lastBtn = btn;
    dlg.showModal();
    dlg.focus();
    currentNum = num;
    updateShare(num, titleEl ? titleEl.textContent.trim() : '');
    try { history.replaceState(null, '', '#book-' + num); } catch (err) {}
    document.title = (titleEl ? titleEl.textContent.trim() : '') + ' \u2014 ' + siteStrings().brand;
    if (metaDesc && blurb) metaDesc.setAttribute('content', blurb.length > 200 ? blurb.slice(0, 197) + '...' : blurb);
  });

  dlg.addEventListener('click', function (e) {
    if (e.target === dlg || (e.target.hasAttribute && e.target.hasAttribute('data-close'))) {
      dlg.close();
    }
  });

  dlg.addEventListener('close', function () {
    if (lastBtn && lastBtn.focus) lastBtn.focus();
    document.title = origTitle;
    if (metaDesc) metaDesc.setAttribute('content', origDesc);
    if (/^#book-\d+$/.test(location.hash)) {
      try { history.replaceState(null, '', location.pathname + location.search); } catch (err) {}
    }
  });
  openFromHash();
})();
