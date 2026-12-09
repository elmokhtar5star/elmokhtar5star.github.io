/* Interface strings: Arabic by default; the English page supplies window.SITE_STRINGS. */
function siteStrings() {
  return window.SITE_STRINGS || {
    download: 'تحميل PDF',
    soon: 'قريبًا',
    open: 'الكتاب متاح للتحميل.',
    locked: 'التحميل مقفول حاليًا — الكتاب هيتفتح لما نوافق عليه.'
  };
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
    return n >= 1 && n <= 66 ? String(n) : '';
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
  if (typeof fetch === 'function') {
    fetch('https://api.github.com/repos/' + REPO + '/releases?per_page=100', {
      headers: { 'Accept': 'application/vnd.github+json' }
    })
      .then(function (r) { return r.ok ? r.json() : []; })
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
      });
  } else {
    applyOpenings(releaseUrls);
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
  });

  dlg.addEventListener('click', function (e) {
    if (e.target === dlg || (e.target.hasAttribute && e.target.hasAttribute('data-close'))) {
      dlg.close();
    }
  });

  dlg.addEventListener('close', function () {
    if (lastBtn && lastBtn.focus) lastBtn.focus();
  });
})();
