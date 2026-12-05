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
