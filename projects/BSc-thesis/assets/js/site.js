
/* Common script of the thesis sites. No external requests. */
(function () {
  var TS = window.TS = {};
  var FA = document.documentElement.lang === 'fa';
  TS.fa = FA;
  // temperature colour scale: 300 K warm to 4.2 K cold, on a logarithmic temperature axis
  var STOPS = [[4.2, [14, 142, 208]], [20, [79, 95, 196]], [77, [168, 70, 140]], [300, [208, 64, 42]]];
  TS.tcolor = function (T) {
    var x = Math.log(Math.max(4.2, Math.min(300, T)));
    for (var i = 0; i < STOPS.length - 1; i++) {
      var a = STOPS[i], b = STOPS[i + 1], xa = Math.log(a[0]), xb = Math.log(b[0]);
      if (x <= xb + 1e-9) { var u = (x - xa) / (xb - xa); return 'rgb(' + [0, 1, 2].map(function (k) { return Math.round(a[1][k] + u * (b[1][k] - a[1][k])); }).join(',') + ')'; }
    }
    return 'rgb(208,64,42)';
  };
  TS.ink = '#14171c'; TS.mute = '#667180'; TS.line = '#e2dfd7';
  TS.font = FA ? 'Vazirmatn, Inter, sans-serif' : 'Inter, sans-serif';
  TS.tex = function (root) {
    if (!window.katex) return;
    (root || document).querySelectorAll('.tex:not(.kx),.tex-d:not(.kx)').forEach(function (el) {
      try { katex.render(el.textContent, el, { throwOnError: false, displayMode: el.classList.contains('tex-d'), output: 'html', strict: 'ignore' }); } catch (e) { }
      el.classList.add('kx');
    });
  };
  TS.texStr = function (s) { try { return katex.renderToString(s, { throwOnError: false, output: 'html', strict: 'ignore' }); } catch (e) { return s; } };
  TS.store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } }
  };
  function lightbox() {
    var lb = document.createElement('div'); lb.className = 'lightbox'; lb.innerHTML = '<img alt="">'; document.body.appendChild(lb);
    lb.addEventListener('click', function () { lb.classList.remove('open'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') lb.classList.remove('open'); });
    document.addEventListener('click', function (e) {
      var im = e.target.closest && e.target.closest('figure.fig img, img.zoom');
      if (!im) return; lb.firstChild.src = im.currentSrc || im.src; lb.classList.add('open');
    });
  }
  function nav() {
    var b = document.querySelector('.menubtn'), s = document.querySelector('.side');
    if (b && s) { b.addEventListener('click', function () { s.classList.toggle('open'); }); s.addEventListener('click', function (e) { if (e.target.closest('a')) s.classList.remove('open'); }); }
    var links = [].slice.call(document.querySelectorAll('.toc a[href^="#"]'));
    if (links.length && 'IntersectionObserver' in window) {
      var map = {}; links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting) { links.forEach(function (a) { a.classList.remove('on'); }); var a = map[en.target.id]; if (a) a.classList.add('on'); } });
      }, { rootMargin: '-15% 0px -70% 0px' });
      Object.keys(map).forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
    }
  }
  // study progress (prepare1): one flag per section, kept in this browser only
  function progress() {
    var P = window.PAGES; if (!P) return;
    var page = document.body.getAttribute('data-page');
    function key(p, s) { return 'bsc1:done:' + p + ':' + s; }
    function refresh() {
      var all = 0, done = 0;
      Object.keys(P).forEach(function (p) {
        var n = P[p].length, d = P[p].filter(function (s) { return TS.store.get(key(p, s)) === '1'; }).length; all += n; done += d;
        var el = document.querySelector('.pct[data-page="' + p + '"]'); if (el) el.textContent = n ? Math.round(100 * d / n) + '%' : '';
      });
      var bar = document.querySelector('.overall .bar i'), tx = document.querySelector('.overall .tx');
      if (bar) bar.style.width = (all ? 100 * done / all : 0) + '%'; if (tx) tx.textContent = (all ? Math.round(100 * done / all) : 0) + '%';
      document.querySelectorAll('.donebtn').forEach(function (b) {
        var on = TS.store.get(key(page, b.getAttribute('data-sec'))) === '1'; b.classList.toggle('on', on);
        b.textContent = on ? b.getAttribute('data-on') : b.getAttribute('data-off');
        var t = document.querySelector('.toc a[href="#sec-' + b.getAttribute('data-sec') + '"]'); if (t) t.classList.toggle('done', on);
      });
    }
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.donebtn'); if (b) { var k = key(page, b.getAttribute('data-sec')); TS.store.set(k, TS.store.get(k) === '1' ? null : '1'); refresh(); }
      var kb = e.target.closest && e.target.closest('.know'); if (kb) { var d = kb.closest('details'); var kk = 'bsc1:known:' + d.id; var on = TS.store.get(kk) !== '1'; TS.store.set(kk, on ? '1' : null); d.classList.toggle('known', on); kb.textContent = on ? kb.getAttribute('data-on') : kb.getAttribute('data-off'); score(); }
    });
    function score() {
      document.querySelectorAll('[data-score]').forEach(function (el) {
        var qs = document.querySelectorAll(el.getAttribute('data-score')), n = 0; qs.forEach(function (d) { if (d.classList.contains('known')) n++; });
        el.textContent = n + ' / ' + qs.length;
      });
    }
    document.querySelectorAll('details.qa[id]').forEach(function (d) { if (TS.store.get('bsc1:known:' + d.id) === '1') { d.classList.add('known'); var kb = d.querySelector('.know'); if (kb) kb.textContent = kb.getAttribute('data-on'); } });
    refresh(); score();
  }
  // MOSFET map: hover and click highlight
  function mos() {
    document.querySelectorAll('.mos').forEach(function (m) {
      function set(r) { m.classList.toggle('hov', !!r); m.querySelectorAll('[data-reg]').forEach(function (el) { el.classList.toggle('on', el.getAttribute('data-reg') === r); }); }
      m.addEventListener('mouseover', function (e) { var el = e.target.closest('[data-reg]'); set(el ? el.getAttribute('data-reg') : null); });
      m.addEventListener('mouseleave', function () { set(null); });
      m.addEventListener('focusin', function (e) { var el = e.target.closest('[data-reg]'); if (el) set(el.getAttribute('data-reg')); });
      m.querySelectorAll('svg [data-reg]').forEach(function (g) { g.addEventListener('click', function () { var a = m.querySelector('.legend a[data-reg="' + g.getAttribute('data-reg') + '"]'); if (a && a.getAttribute('href')) location.href = a.getAttribute('href'); }); });
    });
  }
  document.addEventListener('DOMContentLoaded', function () {
    TS.tex(document); lightbox(); nav(); progress(); mos();
    document.querySelectorAll('[data-t]').forEach(function (el) { el.style.setProperty('--c', TS.tcolor(parseFloat(el.getAttribute('data-t')))); });
    if (window.LABRUN) window.LABRUN();
    if (location.hash) { var t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t && t.tagName === 'DETAILS') t.open = true; }
    window.addEventListener('hashchange', function () { var t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t && t.tagName === 'DETAILS') { t.open = true; t.scrollIntoView(); } });
  });
})();
