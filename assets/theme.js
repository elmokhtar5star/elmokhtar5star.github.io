/* ============================================================
   الوضع الليلي — بيتحدد قبل ما الصفحة ترسم، عشان مفيش لمعة بيضا.
   بيقرا الاختيار المحفوظ، ولو مفيش اختيار بيمشي على إعداد الجهاز.
   ============================================================ */
(function () {
  'use strict';
  var root = document.documentElement;
  var mode = 'light';
  try {
    var saved = window.localStorage.getItem('theme');
    if (saved === 'dark' || saved === 'light') {
      mode = saved;
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      mode = 'dark';
    }
  } catch (e) {}
  root.setAttribute('data-theme', mode);
  root.style.colorScheme = mode;
})();
