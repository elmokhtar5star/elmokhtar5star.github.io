(function () {
  /* Library search */
  var input = document.getElementById('book-search');
  if (input) {
    var countEl = document.getElementById('count');
    var emptyEl = document.getElementById('empty');
    var cards = Array.prototype.slice.call(document.querySelectorAll('.card'));
    var shelves = Array.prototype.slice.call(document.querySelectorAll('.shelf'));

    var apply = function () {
      var q = input.value.trim().toLowerCase();
      var shown = 0;
      cards.forEach(function (card) {
        var hay = (card.getAttribute('data-search') || '').toLowerCase();
        var hit = !q || hay.indexOf(q) !== -1;
        card.hidden = !hit;
        if (hit) shown++;
      });
      shelves.forEach(function (shelf) {
        var any = Array.prototype.some.call(shelf.querySelectorAll('.card'), function (c) {
          return !c.hidden;
        });
        shelf.hidden = !any;
      });
      if (countEl) countEl.textContent = shown;
      if (emptyEl) emptyEl.hidden = shown !== 0;
    };

    input.addEventListener('input', apply);
  }

  /* Download switch: the chef flips one book in data/published.js.
     The button only opens when the switch is 1 AND the PDF really exists. */
  var btn = document.querySelector('[data-download]');
  if (!btn || !window.PUBLISHED) return;
  var slug = btn.getAttribute('data-slug');
  if (window.PUBLISHED[slug] !== 1) return;
  var url = btn.getAttribute('data-download');
  fetch(url, { method: 'HEAD' })
    .then(function (r) {
      if (!r.ok) return;
      var a = document.createElement('a');
      a.className = 'btn';
      a.href = url;
      a.setAttribute('download', '');
      a.textContent = btn.getAttribute('data-label') || 'PDF';
      btn.replaceWith(a);
    })
    .catch(function () {});
})();
