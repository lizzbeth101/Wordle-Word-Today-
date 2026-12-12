(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function setTile(t, show) {
    if (show) { t.textContent = t.getAttribute('data-l'); t.classList.add('tile-revealed', 'tile-flip'); t.removeAttribute('aria-hidden'); }
    else { t.textContent = '?'; t.classList.remove('tile-revealed', 'tile-flip'); t.setAttribute('aria-hidden', 'true'); }
  }
  // ----- answer reveal -----
  $$('[data-answer-root]').forEach(function (root) {
    var tiles = $$('[data-l]', root), n = 0, status = $('[data-ans-status]', root), one = $('[data-ans="one"]', root);
    function render() {
      tiles.forEach(function (t, i) { setTile(t, i < n); });
      if (one) one.disabled = n >= tiles.length;
      if (status) status.textContent = n === tiles.length ? status.getAttribute('data-full') : n > 0 ? n + ' of ' + tiles.length + ' letters revealed.' : 'The answer stays hidden until you reveal it.';
    }
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ans]'); if (!b) return;
      var a = b.getAttribute('data-ans');
      n = a === 'one' ? Math.min(tiles.length, n + 1) : a === 'all' ? tiles.length : 0; render();
    });
  });
  // ----- hints -----
  function hintSet(card, show) {
    var t = $('[data-hint-text]', card), h = $('[data-hint-hidden]', card), b = $('[data-hint-toggle]', card);
    if (!t) return; t.hidden = !show; h.hidden = show; b.textContent = show ? 'Hide hint' : 'Reveal hint';
  }
  $$('[data-hints-root]').forEach(function (root) {
    root.addEventListener('click', function (e) {
      var tg = e.target.closest('[data-hint-toggle]');
      if (tg) { var c = tg.closest('article'); hintSet(c, $('[data-hint-text]', c).hidden); return; }
      if (e.target.closest('[data-hint-all]')) $$('article', root).forEach(function (c) { hintSet(c, true); });
    });
  });
  // ----- generic reveal-tiles (e.g. yesterday teaser, table rows) -----
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-toggle-tiles]');
    if (b) {
      var box = $(b.getAttribute('data-toggle-tiles')), ts = $$('[data-l]', box), show = !ts[0].classList.contains('tile-revealed');
      ts.forEach(function (t) { setTile(t, show); }); b.textContent = show ? b.getAttribute('data-hide') : b.getAttribute('data-show');
    }
    var r = e.target.closest('[data-row-reveal]');
    if (r) { var cell = r.parentNode; $$('[data-l]', cell).forEach(function (t) { setTile(t, true); }); r.remove(); }
    var f = e.target.closest('[data-faq-btn]');
    if (f) {
      var panel = f.nextElementSibling, open = !panel.hidden;
      panel.hidden = open; f.setAttribute('aria-expanded', String(!open));
      $('[data-chev]', f).style.transform = open ? '' : 'rotate(180deg)';
    }
  });
  // ----- table search -----
  $$('[data-table-root]').forEach(function (root) {
    var input = $('[data-table-search]', root); if (!input) return;
    var rows = $$('[data-row]', root), empty = $('[data-empty]', root);
    input.addEventListener('input', function () {
      var q = input.value.trim().toLowerCase(), any = false;
      rows.forEach(function (r) { var m = !q || r.getAttribute('data-s').indexOf(q) > -1; r.hidden = !m; if (m) any = true; });
      if (empty) empty.hidden = any;
    });
  });
  // ----- countdown -----
  var cd = $('[data-countdown]');
  if (cd) {
    var p = function (n) { return String(n).padStart(2, '0'); };
    var tick = function () {
      var now = new Date(), next = new Date(now); next.setHours(24, 0, 0, 0);
      var d = Math.max(0, next - now);
      cd.textContent = p(Math.floor(d / 3600000)) + ':' + p(Math.floor(d % 3600000 / 60000)) + ':' + p(Math.floor(d % 60000 / 1000));
    };
    tick(); setInterval(tick, 1000);
  }
  // ----- unused words filter -----
  var uw = $('[data-unused-search]');
  if (uw) {
    var chips = $$('[data-chip]'), groups = $$('[data-group]'), cnt = $('[data-unused-count]');
    uw.addEventListener('input', function () {
      var q = uw.value.trim().toLowerCase(), shown = 0;
      chips.forEach(function (c) { var m = !q || c.getAttribute('data-chip').indexOf(q) > -1; c.hidden = !m; if (m) shown++; });
      groups.forEach(function (g) { g.hidden = !$$('[data-chip]:not([hidden])', g).length; });
      if (cnt) cnt.textContent = shown;
    });
  }
})();
