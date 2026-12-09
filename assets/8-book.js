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
    ? 'الكتاب جزء من مكتبة ٨٦ مرجعًا في فنون الطهي والضيافة، هدية لوجه الله.'
    : 'This book is part of a library of 86 reference books on culinary arts and hospitality, a gift.';
})();
