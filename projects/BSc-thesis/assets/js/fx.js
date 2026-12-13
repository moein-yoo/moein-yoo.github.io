
/* Visual effects of the thesis sites. Everything here is illustration; numbers shown come from window.LABS (precomputed project data). */
(function () {
  var TS = window.TS, FA = TS.fa;
  function t(fa, en) { return FA ? fa : en; }
  function ltr(s) { return '<bdi dir="ltr">' + s + '</bdi>'; }
  function tagc() { return '<span class="tag t-computed">' + t('محاسبه‌شده', 'computed') + '</span>'; }
  var RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function fmtT(T) { return (T >= 100 ? T.toFixed(0) : T >= 10 ? T.toFixed(1) : T.toFixed(2)) + ' K'; }
  function frac(lf) { if (lf > -2.5) { var v = 100 * Math.pow(10, lf); return (v >= 99.95 ? '100' : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + ' %'; } return '10<sup>−' + Math.abs(lf).toFixed(1) + '</sup>'; }

  /* 1. scroll thermometer: reading down the page cools it from 300 K to 4.2 K */
  function rail() {
    if (!document.body.hasAttribute('data-rail')) return;
    var el = document.createElement('div'); el.className = 'trail'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<i></i><b></b>'; document.body.appendChild(el);
    var lab = el.querySelector('b'), tm = 0, raf = 0;
    function up() {
      raf = 0; var h = document.documentElement.scrollHeight - window.innerHeight, p = h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0, T = 300 * Math.pow(4.2 / 300, p);
      el.style.setProperty('--p', p.toFixed(4)); document.documentElement.style.setProperty('--tc', TS.tcolor(T)); lab.textContent = fmtT(T);
    }
    window.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(up); el.classList.add('show'); clearTimeout(tm); tm = setTimeout(function () { el.classList.remove('show'); }, 1100); }, { passive: true });
    document.addEventListener('themechange', up); up();
  }

  /* 2. reveal on scroll */
  function reveal() {
    if (RM || !('IntersectionObserver' in window)) return;
    var els = document.querySelectorAll('main .sech, main .card, main .kpi, main .eq, main figure.fig, main .lab, main .freeze, main .concept, main .journey a, main .steps > li, main .take li, main .note, main .mos, main .tl li, main .term');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (!en.isIntersecting) return; var e = en.target; io.unobserve(e); e.classList.add('in'); setTimeout(function () { e.classList.remove('rv', 'in'); e.style.removeProperty('--d'); }, 1300); });
    }, { rootMargin: '0px 0px -5% 0px' });
    [].forEach.call(els, function (e) {
      if (e.closest('details:not([open])')) return;
      var k = 0, s = e; while ((s = s.previousElementSibling) && k < 4) k++;
      e.style.setProperty('--d', (k % 4) * 55 + 'ms'); e.classList.add('rv'); io.observe(e);
    });
  }

  /* 3. the cryo field: a WebGL fragment shader. Warm and turbulent at 300 K; as it cools the motion calms, the colour turns to ice and a lattice appears. */
  var FRAG = 'precision mediump float;uniform vec2 r;uniform float t,k,l;' +
    'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}' +
    'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}' +
    'float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}' +
    'void main(){vec2 uv=gl_FragCoord.xy/r;vec2 p=(gl_FragCoord.xy-.5*r)/r.y;float ag=mix(1.,.16,k);' +
    'vec2 q=vec2(fbm(p*1.5+vec2(t*.35,0.)),fbm(p*1.5+vec2(5.2,-t*.3)));float f=fbm(p*2.+2.3*ag*q+vec2(0.,t*.12));' +
    'vec3 warm=vec3(1.,.49,.36),vio=vec3(.60,.52,1.),cy=vec3(.27,.89,1.);vec3 c=mix(warm,vio,smoothstep(0.,.55,k));c=mix(c,cy,smoothstep(.5,1.,k));' +
    'float band=smoothstep(.36,.84,f);vec2 g=p*10.;g.x+=.5*mod(floor(g.y),2.);vec2 gv=fract(g)-.5;float jit=(1.-k)*.22*(n(floor(g)+t*2.)-.5);' +
    'float dots=smoothstep(.085,.02,length(gv+jit))*smoothstep(.35,1.,k);' +
    'vec3 dark=vec3(.016,.04,.09)+c*band*(.26+.22*uv.x)+vio*.06*q.y+cy*dots*.5*(.35+.65*band);' +
    'vec3 lite=vec3(.955,.972,.992)-(vec3(1.)-c)*band*.22-(vec3(1.)-cy)*dots*.30;gl_FragColor=vec4(mix(dark,lite,l),1.);}';
  function field(cv) {
    if (cv._f) return cv._f;
    var st = { k: 1, raf: 0, vis: true, kick: function () { } }; cv._f = st;
    var gl = null; try { gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); } catch (e) { }
    if (!gl) { cv.style.display = 'none'; return st; }
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.style.display = 'none'; return st; }
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    var uR = gl.getUniformLocation(pr, 'r'), uT = gl.getUniformLocation(pr, 't'), uK = gl.getUniformLocation(pr, 'k'), uL = gl.getUniformLocation(pr, 'l'), last = 0, time = 40;
    function frame(now) {
      st.raf = 0; if (!st.vis || document.hidden || !cv.clientWidth) return;
      if (now - last > 30) {
        var dt = Math.min(.1, (now - last) / 1000); last = now; time += dt * (0.16 + 1.5 * (1 - st.k));
        var s = Math.min(1, 760 / cv.clientWidth), w = Math.max(2, Math.round(cv.clientWidth * s)), hh = Math.max(2, Math.round(cv.clientHeight * s));
        if (cv.width !== w || cv.height !== hh) { cv.width = w; cv.height = hh; gl.viewport(0, 0, w, hh); }
        gl.uniform2f(uR, w, hh); gl.uniform1f(uT, time); gl.uniform1f(uK, st.k); gl.uniform1f(uL, TS.theme() === 'light' ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      if (!RM) st.raf = requestAnimationFrame(frame);
    }
    st.kick = function () { last = 0; if (!st.raf) st.raf = requestAnimationFrame(frame); };
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { st.vis = es[0].isIntersecting; if (st.vis) st.kick(); }).observe(cv);
    document.addEventListener('visibilitychange', st.kick); document.addEventListener('themechange', st.kick); window.addEventListener('resize', st.kick);
    st.kick(); return st;
  }
  /* cooldown: the readout runs from 300 K to 4.2 K (logarithmic in T) while the field calms */
  function cooldown(hero) {
    var cv = hero.querySelector('canvas.field'), tv = hero.querySelector('.tv'); if (!cv) return; var st = field(cv), t0 = performance.now(), D = RM ? 1 : 7000, id = (hero._cd = (hero._cd || 0) + 1);
    function step(now) {
      if (hero._cd !== id) return; var u = Math.min(1, (now - t0) / D), k = 1 - Math.pow(1 - u, 1.7), T = 300 * Math.pow(4.2 / 300, k); st.k = k;
      if (tv) { tv.textContent = u < 1 ? fmtT(T) : '4.2 K'; tv.style.color = TS.tcolor(T); } st.kick(); if (u < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  TS.cooldown = cooldown;

  /* 4. freeze-out simulator: a slab of p-type silicon. The number of ionised acceptors is the Part 1 computation; the motion is schematic. */
  function freeze(el) {
    var D = (window.LABS || {}).p1_bend; if (!D || el._fz) return; el._fz = 1;
    var compact = el.hasAttribute('data-compact'), Ts = [300, 100, 77, 20, 4.2], T = compact ? 4.2 : 77, NA = '1e+17', psi = 0, N = 84, C = TS.C();
    el.innerHTML = (compact ? '' : '<h3>' + t('یخ زدن پذیرنده‌ها، و یونیده شدن دوباره با خمش باند', 'Freeze-out of the acceptors, and ionisation by band bending') + '</h3><p class="what">' +
      t('هر حلقه یک پذیرندهٔ بور است و هر نقطهٔ طلایی حفرهٔ آن. دما را پایین بیاور تا حفره‌ها روی پذیرنده‌ها یخ بزنند. بعد خمش باند را زیاد کن؛ این همان کاری است که گیت زیر خودش می‌کند.',
        'Each ring is a boron acceptor and each gold dot is its hole. Lower the temperature until the holes freeze onto the acceptors. Then raise the band bending, which is what the gate does underneath itself.') + '</p>') +
      '<div class="fz"><canvas aria-label="schematic"></canvas><div class="side2"><div class="ctl"><span>' + t('دما', 'Temperature') + '</span><div class="chips tch"></div></div>' +
      '<div class="ctl"><span>' + t('خمش باند محلی', 'Local band bending') + ' · <b class="pv" dir="ltr"></b></span><input type="range" min="0" max="150" step="1" value="0" aria-label="band bending"></div>' +
      (compact ? '' : '<div class="ctl"><span>' + t('دوپینگ بدنه', 'Body doping') + '</span><div class="chips nch"></div></div>') +
      '<div><div class="big"></div><div style="font-size:.8em;color:var(--mute)">' + t('کسر یونیدهٔ پذیرنده‌ها', 'ionised fraction of the acceptors') + ' ' + tagc() + '</div></div><div class="say"></div></div></div>' +
      '<div class="lg"><span><i style="background:var(--gold)"></i>' + t('حفره', 'hole') + '</span><span><i style="background:var(--accent2)"></i>' + t('پذیرندهٔ یونیده (بار منفی)', 'ionised acceptor (negative)') + '</span><span><i style="border:1.5px solid var(--mute);box-sizing:border-box"></i>' + t('پذیرندهٔ خنثی با حفره‌اش', 'neutral acceptor with its hole') + '</span></div>' +
      '<div class="src">' + t('کسر یونیده از محاسبهٔ Part 1 است (بور، مدل تراز منزوی). حرکت ذره‌ها نمادین است و تعدادشان مقیاس واقعی ندارد.', 'The ionised fraction is the Part 1 computation (boron, isolated-level model). The motion of the particles is schematic and their number is not to scale.') + '</div>';
    var cv = el.querySelector('canvas'), cx = cv.getContext('2d'), big = el.querySelector('.big'), say = el.querySelector('.say'), pv = el.querySelector('.pv'), sl = el.querySelector('input'), W = 0, H = 0, dpr = 1, sites = [], vis = true, raf = 0, last = 0;
    function chips(box, items, cur, cb) { items.forEach(function (it, i) { var b = document.createElement('button'); b.type = 'button'; b.className = 'chip' + (i === cur ? ' on' : ''); b.innerHTML = it.label; if (it.T) { b.setAttribute('data-t', it.T); b.style.setProperty('--c', TS.tcolor(it.T)); } b.onclick = function () { [].forEach.call(box.children, function (x) { x.classList.remove('on'); }); b.classList.add('on'); cb(it); }; box.appendChild(b); }); }
    chips(el.querySelector('.tch'), Ts.map(function (v) { return { label: v + ' K', T: v }; }), Ts.indexOf(T), function (it) { T = it.T; state(); });
    if (!compact) chips(el.querySelector('.nch'), [{ label: '10¹⁷ cm⁻³', v: '1e+17' }, { label: '10¹⁸ cm⁻³', v: '1e+18' }], 0, function (it) { NA = it.v; state(); });
    sl.oninput = function () { psi = +sl.value; state(); };
    function lf() { return D.c[T + '|' + NA][Math.round(psi)]; }
    function build() {
      dpr = Math.min(2, window.devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; if (!W) return false; cv.width = W * dpr; cv.height = H * dpr; sites = [];
      var cols = 12, rows = 7, ord = []; for (var i = 0; i < N; i++) ord.push(i); for (i = N - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), q = ord[i]; ord[i] = ord[j]; ord[j] = q; }
      for (i = 0; i < N; i++) { var x = (i % cols + .5 + (Math.random() - .5) * .5) * W / cols, y = (Math.floor(i / cols) + .5 + (Math.random() - .5) * .5) * H / rows; sites.push({ x: x, y: y, u: (ord[i] + .5) / N, a: Math.random() * 6.28, hx: x, hy: y, vx: 0, vy: 0, mode: 0, al: 1, ion: false }); }
      return true;
    }
    function state() {
      var l = lf(), f = Math.pow(10, l); C = TS.C(); sites.forEach(function (s) { s.ion = s.u < f; });
      big.innerHTML = frac(l); pv.textContent = psi + ' mV'; el.style.setProperty('--tc2', TS.tcolor(T));
      var row = D.d99.filter(function (r) { return r[0] === T && r[1] === NA; })[0], need = row ? t(' خمش باند لازم برای 99٪ یونش در این دما ', ' Band bending needed for 99 % ionisation at this temperature: ') + ltr(row[2].toFixed(0) + ' mV') + t(' است.', '.') : '';
      say.innerHTML = (psi === 0 ? (f > .5 ? t('بدنهٔ خنثی، گرم: بیشتر پذیرنده‌ها یونیده‌اند و حفره‌هایشان آزاد می‌گردند.', 'Neutral body, warm: most acceptors are ionised and their holes move freely.')
        : f > 1e-3 ? t('Freeze-Out شروع شده است: بخشی از حفره‌ها به پذیرنده‌ها برگشته‌اند.', 'Freeze-out has begun: part of the holes are back on the acceptors.')
          : t('بدنهٔ خنثی یخ زده است: حفره‌ها روی پذیرنده‌ها نشسته‌اند و حامل آزادی نمانده است.', 'The neutral body is frozen out: the holes sit on the acceptors and no free carriers are left.'))
        : (f >= .99 ? t('خمش باند پذیرنده‌ها را یونیده کرده و حفره‌هایشان را از این ناحیه بیرون رانده است: ناحیهٔ تهی، حتی در همین دما.', 'Band bending has ionised the acceptors and pushed their holes out of this region: a depletion region, even at this temperature.')
          : t('خمش باند تراز پذیرنده را زیر تراز فرمی می‌برد؛ هر چه بیشتر شود، پذیرنده‌های بیشتری یونیده می‌شوند.', 'Band bending pulls the acceptor level below the Fermi level; the more of it, the more acceptors are ionised.'))) + need;
      kick();
    }
    function draw(now) {
      raf = 0; if (!vis || document.hidden) return; var dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
      var th = Math.sqrt(T / 300), sp = 16 + 74 * th, w = 1.0 + 5.5 * th;
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
      if (psi > 0) { var gr = cx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, C.violet); gr.addColorStop(1, 'transparent'); cx.globalAlpha = .05 + .16 * psi / 150; cx.fillStyle = gr; cx.fillRect(0, 0, W, H); cx.globalAlpha = 1; }
      sites.forEach(function (s) {
        if (!s.ion) { s.a += w * dt; var tx = s.x + 6 * Math.cos(s.a), ty = s.y + 6 * Math.sin(s.a); if (s.mode !== 0) { s.mode = 0; if (s.al <= .02) { s.hx = tx; s.hy = ty; } } s.hx += (tx - s.hx) * Math.min(1, 9 * dt); s.hy += (ty - s.hy) * Math.min(1, 9 * dt); s.al = Math.min(1, s.al + 3 * dt); }
        else if (psi === 0) { if (s.mode !== 1) { s.mode = 1; var an = Math.random() * 6.28; s.vx = Math.cos(an); s.vy = Math.sin(an); if (s.al <= .02) { s.hx = s.x; s.hy = s.y; } } if (Math.random() < 2.2 * dt) { an = Math.random() * 6.28; s.vx = Math.cos(an); s.vy = Math.sin(an); }
          s.hx += s.vx * sp * dt; s.hy += s.vy * sp * dt; if (s.hx < 4 || s.hx > W - 4) { s.vx = -s.vx; s.hx = Math.max(4, Math.min(W - 4, s.hx)); } if (s.hy < 4 || s.hy > H - 4) { s.vy = -s.vy; s.hy = Math.max(4, Math.min(H - 4, s.hy)); } s.al = Math.min(1, s.al + 3 * dt); }
        else { if (s.mode !== 2) { s.mode = 2; s.vy = 20; } s.vy += 260 * dt; s.hy += s.vy * dt; if (s.hy > H - 30) s.al = Math.max(0, s.al - 4 * dt); if (s.hy > H + 20) { s.hy = H + 20; s.al = 0; } }
        if (s.ion) { cx.shadowColor = C.violet; cx.shadowBlur = 10; cx.fillStyle = C.violet; cx.beginPath(); cx.arc(s.x, s.y, 4.2, 0, 6.29); cx.fill(); cx.shadowBlur = 0; cx.strokeStyle = C.bg; cx.lineWidth = 1.4; cx.beginPath(); cx.moveTo(s.x - 2.2, s.y); cx.lineTo(s.x + 2.2, s.y); cx.stroke(); }
        else { cx.strokeStyle = C.mute; cx.globalAlpha = .75; cx.lineWidth = 1.3; cx.beginPath(); cx.arc(s.x, s.y, 4.2, 0, 6.29); cx.stroke(); cx.globalAlpha = 1; }
        if (s.al > .02) { cx.globalAlpha = s.al * (s.ion ? 1 : .85); cx.fillStyle = C.gold; if (s.ion) { cx.shadowColor = C.gold; cx.shadowBlur = 8; } cx.beginPath(); cx.arc(s.hx, s.hy, s.ion ? 2.8 : 2.1, 0, 6.29); cx.fill(); cx.shadowBlur = 0; cx.globalAlpha = 1; }
      });
      if (!RM) raf = requestAnimationFrame(draw);
    }
    function kick() { if (!W && !build()) return; if (!raf) raf = requestAnimationFrame(draw); }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis) kick(); }).observe(cv);
    document.addEventListener('themechange', state); document.addEventListener('visibilitychange', kick);
    window.addEventListener('resize', function () { if (cv.clientWidth && cv.clientWidth !== W) { build(); state(); } });
    build(); state();
  }
  TS.freeze = freeze;

  /* 5. MOSFET map, warm and cold: the neutral body freezes out, the region under the gate does not */
  function mosCold(m) {
    var cap = m.querySelector('.moscap'), D = (window.LABS || {}).p1_bend; if (!cap || m._mc) return; m._mc = 1;
    function set(cold) {
      m.classList.toggle('cold', cold); m.querySelectorAll('.mosctl .chip').forEach(function (b) { b.classList.toggle('on', (b.getAttribute('data-mt') === '4.2') === cold); });
      if (!D) { cap.textContent = ''; return; }
      var l300 = D.c['300|1e+17'][0], l4 = D.c['4.2|1e+17'][0], r = D.d99.filter(function (x) { return x[0] === 4.2 && x[1] === '1e+17'; })[0], n17 = ltr('10¹⁷ cm⁻³');
      cap.innerHTML = cold
        ? t('در 4.2 K بدنهٔ خنثی یخ زده است، با کسر یونیدهٔ ' + ltr(frac(l4)) + ' برای دوپینگ ' + n17 + '. ولی زیر گیت، خمش باند پذیرنده‌ها را یونیده نگه می‌دارد و ' + ltr(r[2].toFixed(0) + ' mV') + ' برایش کافی است. Source فلزی می‌ماند و کانال مثل دمای اتاق تشکیل می‌شود. ' + tagc(),
          'At 4.2 K the neutral body is frozen out: ionised fraction ' + frac(l4) + ' for a doping of 10¹⁷ cm⁻³. Under the gate, band bending keeps the acceptors ionised; ' + r[2].toFixed(0) + ' mV is enough. The source stays metallic and the channel forms as at room temperature. ' + tagc())
        : t('در 300 K بیشتر پذیرنده‌های بدنه یونیده‌اند؛ برای دوپینگ ' + n17 + ' کسر یونیده ' + ltr(frac(l300)) + ' است. کانال را گیت می‌سازد و الکترون‌هایش از Source می‌آیند. ' + tagc(),
          'At 300 K most acceptors of the body are ionised: ' + frac(l300) + ' for a doping of 10¹⁷ cm⁻³. The gate induces the channel and its electrons come from the source. ' + tagc());
    }
    m.querySelectorAll('.mosctl .chip').forEach(function (b) { b.addEventListener('click', function () { set(b.getAttribute('data-mt') === '4.2'); }); });
    set(false);
  }

  /* scan a subtree and start what is in it (pages call it once; the slide deck calls it for each slide that is shown) */
  TS.fxScan = function (root) {
    root = root || document;
    root.querySelectorAll('canvas.field').forEach(function (cv) { field(cv); });
    root.querySelectorAll('.freeze[data-freeze]').forEach(function (el) { if (el.offsetParent !== null) freeze(el); });
    root.querySelectorAll('.mos').forEach(mosCold);
    if (RM) root.querySelectorAll('svg.fridge, .mos svg').forEach(function (s) { try { s.pauseAnimations(); } catch (e) { } });
  };
  window.FX = function () {
    rail(); reveal(); TS.fxScan(document);
    if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { freeze(en.target); io.unobserve(en.target); } }); }, { rootMargin: '200px' }); document.querySelectorAll('.freeze[data-freeze]').forEach(function (el) { if (!el._fz) io.observe(el); }); }
    document.querySelectorAll('[data-hero]:not(.slide)').forEach(function (h) { cooldown(h); });
    document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-cooldown]'); if (b) { var h = b.closest('[data-hero]'); if (h) cooldown(h); } });
  };
})();
