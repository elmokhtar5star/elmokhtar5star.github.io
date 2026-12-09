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
