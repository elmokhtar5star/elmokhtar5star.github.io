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

  /* Download switch: the chef flips one book number in data/published.js.
     A book opens only when its switch is 1 AND the PDF really exists. */
  if (!window.PUBLISHED) return;
  Array.prototype.slice.call(document.querySelectorAll('[data-download]')).forEach(function (tag) {
    var num = tag.getAttribute('data-num');
    if (String(window.PUBLISHED[num]) !== '1') return;
    var file = tag.getAttribute('data-file');
    if (!file) return;
    var url = 'books/' + encodeURIComponent(file);
    fetch(url, { method: 'HEAD' })
      .then(function (r) {
        if (!r.ok) return;
        var a = document.createElement('a');
        a.className = 'tag tag-live';
        a.href = url;
        a.setAttribute('download', '');
        a.textContent = tag.getAttribute('data-label') || 'تحميل PDF';
        tag.replaceWith(a);
      })
      .catch(function () {});
  });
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
