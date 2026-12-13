
/* Common script of the thesis sites. No external requests. */
(function () {
  var TS = window.TS = {};
  var FA = document.documentElement.lang === 'fa';
  TS.fa = FA;
  // temperature colour scale: 300 K warm to 4.2 K cold, on a logarithmic temperature axis
  var PAL = {
    dark: { ink: '#e6f0ff', ink2: '#b3c5e0', mute: '#8094b6', grid: 'rgba(130,175,255,.12)', blue: '#49dcff', warm: '#ff8062', gold: '#e9b95e', ok: '#4be3a4', violet: '#9a86ff', bg: '#0b1830', tip: 'rgba(6,14,30,.96)', steel: '#3f63a3',
      shades: ['#3f5f94', '#5f83bd', '#86a8df', '#b4cdf4', '#e6f0ff'], stops: [[4.2, [69, 227, 255]], [20, [109, 141, 255]], [77, [212, 107, 255]], [300, [255, 125, 92]]] },
    light: { ink: '#0a1a33', ink2: '#2b4061', mute: '#586d8d', grid: '#e1e9f3', blue: '#0079b8', warm: '#cf4129', gold: '#a8741a', ok: '#0e7c56', violet: '#5a3fd4', bg: '#ffffff', tip: 'rgba(255,255,255,.97)', steel: '#3f63a3',
      shades: ['#b3c2d8', '#8298b8', '#587096', '#314a70', '#0a1a33'], stops: [[4.2, [0, 146, 199]], [20, [59, 85, 208]], [77, [160, 63, 184]], [300, [214, 69, 43]]] }
  };
  TS.theme = function () { return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; };
  TS.C = function () { return PAL[TS.theme()]; };
  // temperature colour scale: 300 K coral, 77 K violet, 20 K indigo, 4.2 K ice cyan, on a logarithmic temperature axis
  TS.tcolor = function (T) {
    var STOPS = TS.C().stops, x = Math.log(Math.max(4.2, Math.min(300, T)));
    for (var i = 0; i < STOPS.length - 1; i++) {
      var a = STOPS[i], b = STOPS[i + 1], xa = Math.log(a[0]), xb = Math.log(b[0]);
      if (x <= xb + 1e-9) { var u = (x - xa) / (xb - xa); return 'rgb(' + [0, 1, 2].map(function (k) { return Math.round(a[1][k] + u * (b[1][k] - a[1][k])); }).join(',') + ')'; }
    }
    return 'rgb(' + STOPS[3][1].join(',') + ')';
  };
  TS.paint = function () { document.querySelectorAll('[data-t]').forEach(function (el) { el.style.setProperty('--c', TS.tcolor(parseFloat(el.getAttribute('data-t')))); }); };
  TS.setTheme = function (th, keep) {
    document.documentElement.setAttribute('data-theme', th === 'light' ? 'light' : 'dark'); if (!keep) TS.store.set('bsc:theme', th);
    TS.paint(); if (TS.relab) TS.relab(); document.dispatchEvent(new CustomEvent('themechange'));
  };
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
    TS.paint();
    document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.themebtn')) TS.setTheme(TS.theme() === 'dark' ? 'light' : 'dark'); });
    if (window.FX) window.FX();
    if (window.LABRUN) window.LABRUN();
    if (location.hash) { var t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t && t.tagName === 'DETAILS') t.open = true; }
    window.addEventListener('hashchange', function () { var t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t && t.tagName === 'DETAILS') { t.open = true; t.scrollIntoView(); } });
  });
})();
