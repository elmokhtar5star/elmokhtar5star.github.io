/* Visitor counter beacon - counts page views for the chef's private dashboard.
   No cookies, no storage, no personal data: only a count is incremented. */
(function () {
  try {
    var NS = 'elmokhtar5star-gh';
    var d = new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    var keys = [
      'total',
      'y-' + d.getFullYear(),
      'm-' + d.getFullYear() + '-' + p(d.getMonth() + 1),
      'd-' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate())
    ];
    for (var i = 0; i < keys.length; i++) {
      try {
        fetch('https://abacus.jasoncameron.dev/hit/' + NS + '/' + keys[i],
              { method: 'GET', mode: 'no-cors', cache: 'no-store', keepalive: true })
          .catch(function () {});
      } catch (e) {}
    }
  } catch (e) {}
})();

/* footer licence line — appears on every page */
(function () {
  function add() {
    var foot = document.querySelector('footer.site-foot .wrap');
    if (!foot || foot.querySelector('.foot-licence')) return;
    var en = (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0;
    var p = document.createElement('p');
    p.className = 'foot-line muted foot-licence';
    p.textContent = en
      ? 'The books are a gift for the sake of God. All rights reserved to Chef Mohamed Elmokhtar. They may not be republished, sold, or reissued under another name.'
      : 'الكتب كلها هدية لوجه الله. الحقوق محفوظة للشيف محمد المختار. ممنوع إعادة نشرها أو بيعها أو تغيير اسمها.';
    var links = foot.querySelector('.foot-links');
    if (links) foot.insertBefore(p, links); else foot.appendChild(p);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add);
  else add();
})();
