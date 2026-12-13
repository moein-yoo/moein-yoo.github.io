
/* prepare2 deck: slide mode, review mode, overview, speaker notes, comments with export. Nothing leaves the browser. */
(function () {
  var TS = window.TS, W = 1280, H = 720, BAR = 44;
  var sws = [].slice.call(document.querySelectorAll('.sw')), N = sws.length, cur = 0, mode = 'present';
  var body = document.body, cnt = document.getElementById('cnt'), ttl = document.getElementById('ttl');
  function ck(id) { return 'bsc2:comment:' + id; }
  function setScale(sw, s) { var st = sw.querySelector('.stage'), sl = sw.querySelector('.slide'); sl.style.transform = 'scale(' + s + ')'; st.style.width = (W * s) + 'px'; st.style.height = (H * s) + 'px'; }
  function over(bd) {
    if (bd.scrollHeight > bd.clientHeight + 2) return true;
    var k = bd.querySelectorAll('.tbl,.under,.col,.two,.so,.two2');
    for (var i = 0; i < k.length; i++) if (k[i].scrollHeight > k[i].clientHeight + 2) return true;
    return false;
  }
  function fit(sw) {
    var bd = sw.querySelector('.slide .bd'); if (!bd || sw._fit) return; if (!bd.offsetParent && !bd.clientHeight) return; var f = 1; bd.style.setProperty('--fit', 1);
    for (var i = 0; i < 12 && over(bd) && f > 0.56; i++) { f -= 0.04; bd.style.setProperty('--fit', f.toFixed(2)); }
    sw.querySelectorAll('.eqc .tex-d').forEach(function (e) { var s = 1; while (e.scrollWidth > e.clientWidth + 2 && s > 0.55) { s -= 0.06; e.style.fontSize = (0.84 * s).toFixed(3) + 'em'; } });
    sw._fit = 1;
  }
  sws.forEach(function (sw) { sw.querySelectorAll('.slide img').forEach(function (im) { if (!im.complete) im.addEventListener('load', function () { sw._fit = 0; if (mode !== 'present' || sw.classList.contains('active')) fit(sw); }); }); });
  function labs(sw) { if (TS.fxScan) TS.fxScan(sw); var hr = sw.querySelector('[data-hero]'); if (hr && TS.cooldown && (mode === 'present' || !hr._ran)) { hr._ran = 1; TS.cooldown(hr); } sw.querySelectorAll('.slide .lab[data-lab]').forEach(function (el) { TS.lab(el); }); if (mode === 'review') sw.querySelectorAll('.extra .lab[data-lab]').forEach(function (el) { TS.lab(el); }); }
  function layout() {
    var vw = window.innerWidth, vh = window.innerHeight;
    if (mode === 'present') {
      var s = Math.min(vw / W, (vh - BAR) / H); sws.forEach(function (sw) { setScale(sw, s); sw.style.left = Math.max(0, (vw - W * s) / 2) + 'px'; sw.style.top = Math.max(0, (vh - BAR - H * s) / 2) + 'px'; sw.style.width = (W * s) + 'px'; });
    } else if (mode === 'review') {
      sws.forEach(function (sw) { sw.style.left = sw.style.top = ''; sw.style.width = ''; var w = Math.min(1120, document.documentElement.clientWidth - 32); setScale(sw, w / W); });
    } else {
      sws.forEach(function (sw) { sw.style.left = sw.style.top = ''; sw.style.width = ''; var w = sw.clientWidth || 250; setScale(sw, w / W); });
    }
    document.querySelectorAll('.lab[data-lab]').forEach(function (el) { if (el._chart) el._chart.resize(); });
  }
  function show(i, noScroll) {
    cur = Math.max(0, Math.min(N - 1, i)); sws.forEach(function (sw, k) { sw.classList.toggle('active', k === cur); });
    var sw = sws[cur]; cnt.textContent = (cur + 1) + ' / ' + N; ttl.textContent = sw.getAttribute('data-title'); document.querySelector('.dbar').style.setProperty('--dp', ((cur + 1) / N).toFixed(4));
    if (mode === 'present') { fit(sw); labs(sw); layout(); }
    else if (mode === 'review' && !noScroll) sw.scrollIntoView({ block: 'start' });
    try { history.replaceState(null, '', '#' + sw.getAttribute('data-id')); } catch (e) { }
  }
  function setMode(m) {
    mode = m; body.classList.remove('m-present', 'm-review', 'm-overview'); body.classList.add('m-' + m);
    document.getElementById('b-review').classList.toggle('on', m === 'review'); document.getElementById('b-over').classList.toggle('on', m === 'overview');
    TS.store.set('bsc2:mode', m === 'overview' ? 'present' : m);
    layout();
    if (m === 'review') { sws.forEach(function (sw) { fit(sw); }); observe(); setTimeout(function () { sws[cur].scrollIntoView({ block: 'start' }); }, 30); }
    if (m === 'present') show(cur);
    if (m === 'overview') { sws.forEach(function (sw) { fit(sw); }); layout(); }
  }
  var io;
  function observe() {
    if (io || !('IntersectionObserver' in window)) { if (!('IntersectionObserver' in window)) sws.forEach(labs); return; }
    io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting && mode === 'review') { labs(en.target); var k = sws.indexOf(en.target); if (en.intersectionRatio > 0.5) { cur = k; cnt.textContent = (cur + 1) + ' / ' + N; ttl.textContent = en.target.getAttribute('data-title'); } } }); }, { rootMargin: '200px', threshold: [0, 0.55] });
    sws.forEach(function (sw) { io.observe(sw); });
  }
  // comments
  sws.forEach(function (sw) {
    var ta = sw.querySelector('textarea'), sv = sw.querySelector('.saved'), id = sw.getAttribute('data-id'); if (!ta) return;
    ta.value = TS.store.get(ck(id)) || '';
    var tm; ta.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () { TS.store.set(ck(id), ta.value.trim() ? ta.value : null); sv.textContent = 'saved in this browser'; badge(); setTimeout(function () { sv.textContent = ''; }, 1500); }, 300); });
    ta.addEventListener('keydown', function (e) { e.stopPropagation(); });
  });
  function badge() { var n = sws.filter(function (sw) { return TS.store.get(ck(sw.getAttribute('data-id'))); }).length; document.getElementById('b-export').innerHTML = 'Export comments' + (n ? ' (' + n + ')' : ''); }
  function markdown() {
    var d = new Date(), out = ['# Comments on the progress presentation', '', 'Cryogenic CMOS B.Sc. project, Parts 1 to 5. Exported ' + d.toISOString().slice(0, 16).replace('T', ' ') + ' UTC.', ''], n = 0;
    sws.forEach(function (sw, i) { var c = TS.store.get(ck(sw.getAttribute('data-id'))); if (c && c.trim()) { n++; out.push('## ' + (i + 1) + '. ' + sw.getAttribute('data-title'), '', c.trim(), ''); } });
    if (!n) out.push('_No comments yet._'); return out.join('\n');
  }
  function exportDlg() {
    var md = markdown(), dlg = document.getElementById('xdlg'); dlg.querySelector('textarea').value = md; dlg.style.display = 'flex';
    dlg.querySelector('.dl').onclick = function () { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([md], { type: 'text/markdown' })); a.download = 'bsc-thesis-comments-' + new Date().toISOString().slice(0, 10) + '.md'; document.body.appendChild(a); a.click(); a.remove(); };
    dlg.querySelector('.cp').onclick = function () { var t = dlg.querySelector('textarea'); t.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (e) { } if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(md).then(function () { }, function () { }); this.textContent = 'Copied'; var b = this; setTimeout(function () { b.textContent = 'Copy'; }, 1400); };
    dlg.querySelector('.cl').onclick = function () { dlg.style.display = 'none'; };
  }
  function fs() { var el = document.documentElement; if (!document.fullscreenElement) { (el.requestFullscreen || el.webkitRequestFullscreen || function () { }).call(el); } else { (document.exitFullscreen || document.webkitExitFullscreen || function () { }).call(document); } }
  function notes() { body.classList.toggle('notes'); document.getElementById('b-notes').classList.toggle('on', body.classList.contains('notes')); }
  document.getElementById('b-prev').onclick = function () { show(cur - 1); }; document.getElementById('b-next').onclick = function () { show(cur + 1); };
  document.getElementById('b-over').onclick = function () { setMode(mode === 'overview' ? 'present' : 'overview'); };
  document.getElementById('b-review').onclick = function () { setMode(mode === 'review' ? 'present' : 'review'); };
  document.getElementById('b-theme').onclick = function () { TS.setTheme(TS.theme() === 'dark' ? 'light' : 'dark'); };
  document.getElementById('b-notes').onclick = notes; document.getElementById('b-fs').onclick = fs; document.getElementById('b-export').onclick = exportDlg;
  var before = null;
  var beforeTheme = null;
  function prep() { document.querySelectorAll('[data-hero]').forEach(function (h) { h._cd = (h._cd || 0) + 1; h._ran = 1; var tv = h.querySelector('.tv'); if (tv) { tv.textContent = '4.2 K'; tv.style.color = ''; } }); if (before === null) before = mode; if (TS.theme() === 'dark') { beforeTheme = 'dark'; TS.setTheme('light', true); } if (mode !== 'review') setMode('review'); sws.forEach(function (sw) { fit(sw); sw.querySelectorAll('.slide .lab[data-lab]').forEach(function (el) { TS.lab(el); }); }); document.querySelectorAll('.lab[data-lab]').forEach(function (el) { if (el._chart) el._chart.resize(); }); }
  window.DECKPREP = prep;
  document.getElementById('b-print').onclick = function () { prep(); setTimeout(function () { window.print(); }, 700); };
  window.addEventListener('afterprint', function () { if (beforeTheme) { TS.setTheme(beforeTheme, true); beforeTheme = null; } if (before !== null && before !== mode) { var b = before; before = null; setMode(b); } else before = null; });
  document.querySelector('.navz.l').onclick = function () { show(cur - 1); }; document.querySelector('.navz.r').onclick = function () { show(cur + 1); };
  sws.forEach(function (sw, k) { sw.addEventListener('click', function () { if (mode === 'overview') { cur = k; setMode('present'); } }); });
  document.addEventListener('keydown', function (e) {
    if (e.target && /TEXTAREA|INPUT/.test(e.target.tagName)) return; if (e.metaKey || e.ctrlKey || e.altKey) return;
    var k = e.key;
    if (k === 'ArrowRight' || k === 'PageDown' || k === ' ' || k === 'Enter') { if (mode !== 'review') { e.preventDefault(); show(cur + 1); } }
    else if (k === 'ArrowLeft' || k === 'PageUp' || k === 'Backspace') { if (mode !== 'review') { e.preventDefault(); show(cur - 1); } }
    else if (k === 'Home') { if (mode !== 'review') show(0); } else if (k === 'End') { if (mode !== 'review') show(N - 1); }
    else if (k === 'f' || k === 'F') fs(); else if (k === 'l' || k === 'L') TS.setTheme(TS.theme() === 'dark' ? 'light' : 'dark'); else if (k === 'o' || k === 'O') setMode(mode === 'overview' ? 'present' : 'overview');
    else if (k === 'Escape') { if (document.getElementById('xdlg').style.display === 'flex') document.getElementById('xdlg').style.display = 'none'; else if (mode === 'overview') setMode('present'); }
    else if (k === 'n' || k === 'N' || k === 'c' || k === 'C') { if (mode === 'present') notes(); } else if (k === 'r' || k === 'R') setMode(mode === 'review' ? 'present' : 'review');
  });
  var tx = null; document.addEventListener('touchstart', function (e) { tx = e.touches[0].clientX; }, { passive: true });
  document.addEventListener('touchend', function (e) { if (tx == null || mode !== 'present') return; var dx = e.changedTouches[0].clientX - tx; if (Math.abs(dx) > 60 && !(e.target.closest && e.target.closest('.lab,.extra'))) show(cur + (dx < 0 ? 1 : -1)); tx = null; }, { passive: true });
  window.addEventListener('resize', layout); window.addEventListener('beforeprint', function () { prep(); });
  var h = decodeURIComponent(location.hash.slice(1)); if (h) { sws.forEach(function (sw, k) { if (sw.getAttribute('data-id') === h || sw.getAttribute('data-anchor') === h) cur = k; }); }
  window.addEventListener('hashchange', function () { var h2 = decodeURIComponent(location.hash.slice(1)); sws.forEach(function (sw, k) { if ((sw.getAttribute('data-id') === h2 || sw.getAttribute('data-anchor') === h2) && k !== cur) show(k); }); });
  badge();
  var m0 = TS.store.get('bsc2:mode'); if (!m0) m0 = window.innerWidth < 760 ? 'review' : 'present';
  function start() { TS.tex(document); setMode(m0); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); else start();
})();
