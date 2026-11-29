/* Home page: the page template is rendered by a runtime that may rebuild its nodes, so keep the Product Tour section filled
   (and visible) for as long as there is something published. With nothing published the section stays hidden. */
(function () {
  var ticks = 0, t = setInterval(function () {
    if (++ticks > 75) return clearInterval(t);                       // ~30 s is plenty for the page to settle
    var el = document.getElementById('tour-home'); if (!el || !window.LSTour) return;
    var sec = el.closest('[data-tour-section]'), shown = function () { if (sec) sec.style.display = ''; };
    if (el.firstChild) { if (el.getAttribute('data-ready') === '1' && sec && sec.style.display === 'none') shown(); return; }
    if (el.getAttribute('data-busy') === '1') return;
    el.setAttribute('data-busy', '1');
    window.LSTour.home(el, function () { el.setAttribute('data-ready', '1'); shown(); });
  }, 400);
})();
