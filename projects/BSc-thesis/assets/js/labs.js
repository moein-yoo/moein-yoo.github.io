
/* Interactive labs: views of precomputed project data (window.LABS). No physics is recomputed here. */
(function () {
  var TS = window.TS, FA = TS.fa, D = window.LABS || {}, C = TS.C();
  function t(fa, en) { return FA ? fa : en; }
  var TAG = { c: t('محاسبه‌شده', 'computed'), p: t('منتشرشده', 'published'), e: t('تخمین', 'estimate'), a: t('فرض', 'assumption') };
  function tag(k) { var cls = { c: 'computed', p: 'published', e: 'estimate', a: 'assumption' }[k]; return '<span class="tag t-' + cls + '">' + TAG[k] + '</span>'; }
  function h(tagName, cls, html) { var e = document.createElement(tagName); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function chips(parent, label, items, cur, cb, opt) {
    var w = h('div', 'chips'); if (label) w.appendChild(h('span', null, label));
    items.forEach(function (it, i) {
      var b = h('button', 'chip' + (opt && opt.fa ? ' fa' : ''), it.label); b.type = 'button';
      if (it.T != null) { b.setAttribute('data-t', it.T); b.style.setProperty('--c', TS.tcolor(it.T)); }
      if (i === cur) b.classList.add('on');
      b.addEventListener('click', function () { [].forEach.call(w.querySelectorAll('.chip'), function (x) { x.classList.remove('on'); }); b.classList.add('on'); cb(i, it); });
      w.appendChild(b);
    });
    parent.appendChild(w); return w;
  }
  function base(extra) {
    var o = {
      animationDuration: 250, textStyle: { fontFamily: 'Inter, Vazirmatn, sans-serif', color: C.ink }, backgroundColor: 'transparent',
      grid: { left: 62, right: 22, top: 34, bottom: 50, containLabel: false },
      tooltip: { trigger: 'axis', confine: true, textStyle: { fontSize: 12 }, axisPointer: { lineStyle: { color: C.mute } } },
      legend: { top: 0, left: 'center', itemWidth: 18, itemHeight: 8, textStyle: { fontSize: 11.5, color: C.ink2 } }
    };
    for (var k in extra) o[k] = extra[k];
    var tp = o.tooltip || {}; if (!tp.backgroundColor) tp.backgroundColor = C.tip; if (!tp.borderColor) tp.borderColor = C.mute; tp.textStyle = { color: C.ink, fontSize: 12 }; o.tooltip = tp; return o;
  }
  function tip(xu, vf) {
    return { trigger: 'axis', confine: true, backgroundColor: C.tip, borderColor: C.mute, textStyle: { fontSize: 12, color: C.ink }, formatter: function (ps) {
      if (!Array.isArray(ps)) ps = [ps]; ps = ps.filter(function (p) { return p.value && p.value[1] != null; }); if (!ps.length) return '';
      var x = ps[0].value[0], hx = (Math.abs(x) >= 100 ? x.toFixed(0) : Math.abs(x) >= 10 ? x.toFixed(1) : x.toFixed(2)) + ' ' + xu;
      return '<b>' + hx + '</b><br>' + ps.map(function (p) { return p.marker + p.seriesName + ': <b>' + vf(p.value[1]) + '</b>'; }).join('<br>'); } };
  }
  function ax(name, o) {
    var a = { name: name, nameLocation: 'middle', nameGap: 30, nameTextStyle: { color: C.ink2, fontSize: 12.5 }, axisLabel: { color: C.ink2, fontSize: 11.5 }, axisLine: { lineStyle: { color: C.mute } }, splitLine: { lineStyle: { color: C.grid } }, minorSplitLine: { show: false } };
    for (var k in o) a[k] = o[k]; return a;
  }
  function frac(lf) { if (lf == null) return '–'; if (lf > -2.5) { var v = 100 * Math.pow(10, lf); return (v >= 99.95 ? v.toFixed(2) : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + ' %'; } return '10<sup>−' + Math.abs(lf).toFixed(1) + '</sup>'; }
  function near(arr, v) { var k = 0; arr.forEach(function (x, i) { if (Math.abs(x - v) < Math.abs(arr[k] - v)) k = i; }); return k; }
  function sup(n) { return String(n).replace(/[-0-9]/g, function (c) { return '⁻⁰¹²³⁴⁵⁶⁷⁸⁹'['-0123456789'.indexOf(c)]; }); }
  function nlab(key) { var m = /^(\d)e\+(\d+)/.exec(key); return (m[1] === '1' ? '' : m[1] + '×') + '10' + sup(m[2]) + ' cm⁻³'; }
  function mk(el, title, what) {
    el.innerHTML = ''; if (title) el.appendChild(h('h3', null, title)); if (what) el.appendChild(h('p', 'what', what));
    var ctl = h('div', 'ctl'); el.appendChild(ctl); var plot = h('div', 'plot'); el.appendChild(plot);
    var read = h('div', 'readw'); el.appendChild(read); var src = h('div', 'src'); el.appendChild(src);
    var ch = echarts.init(plot, null, { renderer: 'canvas' }); el._chart = ch;
    return { ctl: ctl, plot: plot, read: read, src: src, ch: ch };
  }
  function table(head, rows) {
    return '<div class="tbl"><table><thead><tr>' + head.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) { return '<tr>' + r.map(function (x) { return '<td>' + x + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  function ltr(s) { return '<bdi dir="ltr">' + s + '</bdi>'; }
  var LAB = {};

  /* Part 1: ionised fraction against temperature */
  LAB['p1-ionization'] = function (el) {
    var d = D.p1_ion, typ = 'p', log = false, Tsel = 77;
    var u = mk(el, t('کسر یونیدهٔ ناخالصی برحسب دما', 'Ionised dopant fraction against temperature'),
      t('سیلیکون bulk خنثی، مدل تراز منزوی. هر خط یک دوپینگ است. ' + tag('c'), 'Neutral bulk silicon, isolated-level model. One line per doping. ' + tag('c')));
    chips(u.ctl, t('ناخالصی', 'Dopant'), [{ label: t('بور، نوع p', 'boron (p-type)') }, { label: t('فسفر، نوع n', 'phosphorus (n-type)') }], 0, function (i) { typ = i ? 'n' : 'p'; draw(); }, { fa: FA });
    chips(u.ctl, t('محور عمودی', 'Vertical axis'), [{ label: t('خطی', 'linear') }, { label: t('لگاریتمی', 'logarithmic') }], 0, function (i) { log = !!i; draw(); }, { fa: FA });
    chips(u.ctl, t('خواندن در', 'Read at'), [4.2, 20, 50, 77, 100, 150, 300].map(function (v) { return { label: v + ' K', T: v }; }), 3, function (i, it) { Tsel = it.T; draw(); });
    var shades = C.shades;
    function draw() {
      var s = d[typ], keys = Object.keys(s.N), k = near(s.T, Tsel);
      u.ch.setOption(base({
        xAxis: ax('T (K)', { type: 'log', min: 4, max: 400 }),
        yAxis: ax(log ? 'log10 of the ionised fraction' : 'ionised fraction', log ? { type: 'value', min: -30, max: 0, nameGap: 40 } : { type: 'value', min: 0, max: 1, nameGap: 40 }),
        tooltip: { trigger: 'axis', confine: true, formatter: function (ps) { return ps[0].value[0] + ' K<br>' + ps.map(function (p) { return p.marker + p.seriesName + ': ' + frac(log ? p.value[1] : Math.log10(Math.max(p.value[1], 1e-300))); }).join('<br>'); } },
        series: keys.map(function (key, i) {
          return {
            name: nlab(key), type: 'line', showSymbol: false, lineStyle: { width: 2.2, color: shades[i] }, itemStyle: { color: shades[i] },
            data: s.T.map(function (T, j) { var lf = s.N[key].lf[j]; return [T, log ? Math.max(lf, -30) : Math.pow(10, lf)]; }),
            markLine: i ? undefined : { symbol: 'none', silent: true, label: { formatter: '{b}', fontSize: 10.5, color: C.ink2 }, data: [4.2, 77, 300].map(function (T) { return { xAxis: T, name: T + ' K', lineStyle: { color: TS.tcolor(T), type: 'dashed', width: 1.2 } }; }).concat([{ xAxis: s.T[k], name: '', lineStyle: { color: TS.tcolor(s.T[k]), width: 2 } }]) }
          };
        })
      }), true);
      u.read.innerHTML = '<div class="read">' + keys.map(function (key) { return '<div><b>' + frac(s.N[key].lf[k]) + '</b>' + ltr(nlab(key)) + ' ' + t('در', 'at') + ' ' + ltr(s.T[k] + ' K') + '</div>'; }).join('') + '</div>';
    }
    u.src.innerHTML = t('داده: خروجی محاسبهٔ Part 1 در ' + d.p.T.length + ' دما برای هر دوپینگ.', 'Data: Part 1 computation, ' + d.p.T.length + ' temperatures per doping.');
    draw();
  };

  /* Part 1: ionisation against local band bending: the answer to the supervisor's question */
  LAB['p1-bending'] = function (el) {
    var d = D.p1_bend, NA = '1e+17', Ts = [300, 100, 77, 20, 4.2];
    var u = mk(el, t('یونش پذیرنده‌ها با خمش باند', 'Acceptor ionisation against local band bending'),
      t('بدنهٔ خنثی در سرما یخ می‌زند، ولی چند ده میلی‌ولت خمش باند زیر گیت پذیرنده‌ها را دوباره یونیده می‌کند. خمش باند در آستانهٔ وارونگی حدود 1 V است. ' + tag('c'),
        'The neutral body freezes out when cold, but a few tens of millivolts of band bending under the gate ionise the acceptors again. The band bending at the onset of inversion is about 1 V. ' + tag('c')));
    chips(u.ctl, t('دوپینگ بدنه', 'Body doping'), [{ label: nlab('1e+17') }, { label: nlab('1e+18') }], 0, function (i) { NA = i ? '1e+18' : '1e+17'; draw(); });
    function draw() {
      u.ch.setOption(base({
        xAxis: ax(t('خمش باند محلی (mV)', 'local band bending (mV)'), { type: 'value', min: 0, max: 150 }),
        yAxis: ax('ionised fraction', { type: 'value', min: 0, max: 1, nameGap: 40 }),
        tooltip: { trigger: 'axis', confine: true, formatter: function (ps) { return ps[0].value[0] + ' mV<br>' + ps.map(function (p) { return p.marker + p.seriesName + ': ' + frac(Math.log10(Math.max(p.value[1], 1e-300))); }).join('<br>'); } },
        series: Ts.map(function (T) {
          var c = d.c[T + '|' + NA];
          return { name: T + ' K', type: 'line', showSymbol: false, lineStyle: { width: 2.6, color: TS.tcolor(T) }, itemStyle: { color: TS.tcolor(T) }, data: d.psi.map(function (x, j) { return [x, Math.pow(10, c[j])]; }),
            markLine: T === 300 ? { symbol: 'none', silent: true, label: { formatter: '99 %', fontSize: 10.5, position: 'insideEndTop' }, lineStyle: { color: C.mute, type: 'dashed' }, data: [{ yAxis: 0.99 }] } : undefined };
        })
      }), true);
      var rows = d.d99.filter(function (r) { return r[1] === NA; }).sort(function (a, b) { return b[0] - a[0]; }).map(function (r) {
        return ['<span class="chip on" data-t="' + r[0] + '" style="--c:' + TS.tcolor(r[0]) + ';cursor:default">' + r[0] + ' K</span>', ltr(frac(r[3])), ltr(r[2].toFixed(0) + ' mV')];
      });
      u.read.innerHTML = table([t('دما', 'Temperature'), t('کسر یونیده در بدنهٔ خنثی', 'Ionised fraction in the neutral body'), t('خمش باند لازم برای 99٪ یونش', 'Band bending needed for 99 % ionisation')], rows);
    }
    u.src.innerHTML = t('داده: محاسبهٔ Part 1 برای خمش باند 0 تا 150 mV.', 'Data: Part 1 computation for a band bending of 0 to 150 mV.');
    draw();
  };

  /* Part 2: threshold voltage against temperature, three definitions */
  LAB['p2-threshold'] = function (el) {
    var d = D.p2_vth, N = '1e+18', model = 'dilute', rel = false;
    var u = mk(el, t('ولتاژ آستانه برحسب دما، با سه تعریف', 'Threshold voltage against temperature, three definitions'),
      t('ساختار MOS یک‌بعدی، کانال بلند، گیت ایده‌آل، لایهٔ وارونگی کلاسیک. ' + tag('c') + ' خط نقطه‌چین تخمین کوانتش است ' + tag('e') + '.', 'One-dimensional MOS structure, long channel, ideal gate, classical inversion layer. ' + tag('c') + ' The dotted line is the quantisation estimate ' + tag('e') + '.'));
    chips(u.ctl, t('دوپینگ بدنه', 'Body doping'), ['1e+17', '3e+17', '1e+18', '3e+18'].map(function (k) { return { label: nlab(k) }; }), 2, function (i) { N = ['1e+17', '3e+17', '1e+18', '3e+18'][i]; draw(); });
    chips(u.ctl, t('تراز ناخالصی', 'Dopant level'), [{ label: t('منزوی', 'isolated') }, { label: t('وابسته به دوپینگ', 'doping-dependent') }], 0, function (i) { model = i ? 'altermatt2006' : 'dilute'; draw(); }, { fa: FA });
    chips(u.ctl, t('نمایش', 'Show'), [{ label: t('مقدار', 'value') }, { label: t('جابه‌جایی نسبت به 300 K', 'shift against 300 K') }], 0, function (i) { rel = !!i; draw(); }, { fa: FA });
    var defs = [['surf', t('معیار سطح', 'surface criterion'), C.ink, 'solid'], ['cc', t('بار ثابت', 'constant charge 1e11 cm⁻²'), C.blue, 'solid'], ['ext', t('extrapolated از وارونگی قوی', 'extrapolated from strong inversion'), C.warm, 'solid'], ['qm', t('بار ثابت، لایهٔ کوانتیده (تخمین)', 'constant charge, quantised layer (estimate)'), C.mute, 'dotted']];
    function draw() {
      var s = d[N + '|' + model], k300 = near(s.T, 300);
      u.ch.setOption(base({
        xAxis: ax('T (K)', { type: 'log', min: 4, max: 320 }),
        yAxis: ax(rel ? 'threshold shift against 300 K (mV)' : 'threshold voltage (V)', { type: 'value', scale: true, nameGap: 44 }),
        tooltip: tip('K', function (v) { return typeof v === 'number' ? (rel ? v.toFixed(0) + ' mV' : v.toFixed(3) + ' V') : v; }),
        series: defs.map(function (q) { return { name: q[1], type: 'line', showSymbol: false, lineStyle: { width: 2.3, color: q[2], type: q[3] }, itemStyle: { color: q[2] }, data: s.T.map(function (T, j) { return [T, rel ? 1e3 * (s[q[0]][j] - s[q[0]][k300]) : s[q[0]][j]]; }) }; })
      }), true);
      var rows = defs.map(function (q) {
        var v = function (T) { return s[q[0]][near(s.T, T)]; };
        return [q[1], ltr(v(300).toFixed(3) + ' V'), ltr(v(77).toFixed(3) + ' V'), ltr(v(4.2).toFixed(3) + ' V'), ltr('+' + (1e3 * (v(77) - v(300))).toFixed(0) + ' mV'), ltr('+' + (1e3 * (v(4.2) - v(300))).toFixed(0) + ' mV')];
      });
      var k4 = near(s.T, 4.2);
      u.read.innerHTML = table([t('تعریف', 'Definition'), '300 K', '77 K', '4.2 K', t('تا 77 K', 'to 77 K'), t('تا 4.2 K', 'to 4.2 K')], rows) +
        '<div class="read"><div><b>10<sup>−' + Math.abs(s.ion[k4]).toFixed(1) + '</sup></b>' + t('کسر یونیدهٔ بدنهٔ خنثی در 4.2 K', 'ionised fraction of the neutral body at 4.2 K') + '</div><div><b>' + s.wdep[k4].toFixed(0) + ' nm</b>' + t('پهنای ناحیهٔ تهی در آستانه، 4.2 K', 'depletion width at threshold, 4.2 K') + '</div><div><b>' + s.n[k300].toFixed(2) + ' → ' + s.n[k4].toFixed(2) + '</b>' + t('مقدار ' + ltr('dV_G/dφ_s') + ' در آستانهٔ معیار سطح، در 300 K و 4.2 K؛ ظرفیت لایهٔ وارونگی را هم دارد و ضریب شیب وارونگی ضعیف از آن کوچک‌تر است (اصلاح Part 3)', 'dV_G/dφ_s at the surface-criterion threshold, 300 K and 4.2 K; it includes the inversion-layer capacitance, and the weak-inversion slope factor is smaller (correction of Part 3)') + '</div></div>';
    }
    u.src.innerHTML = t('داده: محاسبهٔ Part 2 در 120 دما؛ اکسید با ظرفیت 20 mF/m².', 'Data: Part 2 computation at 120 temperatures; oxide capacitance 20 mF/m².');
    draw();
  };

  /* Part 3: one transfer curve, seven threshold definitions */
  LAB['p3-threshold'] = function (el) {
    var d = D.p3_ex, ti = d.T.indexOf(4.2), set = 'ialmob';
    var sets = [['ialmob', t('پایه', 'base set')], ['lombardi1988', 'Lombardi 1988'], ['lucent1997', 'Darwish 1997'], ['xi2026_65nm', 'Xi 2026 (65 nm)'], ['constant400', t('Mobility ثابت', 'constant mobility')]];
    var defs = [[t('برون‌یابی در بیشینهٔ g_m (تعریف اصلی)', 'linear extrapolation at maximum g_m (project definition)'), C.warm], [t('جریان ثابت در ' + ltr('10⁻⁷·W/L A'), 'constant current 10⁻⁷·W/L A'), C.blue], ['Y-function', C.gold], [t('مشتق دوم', 'second derivative'), C.ok]];
    var u = mk(el, t('یک منحنی، هفت آستانه', 'One curve, seven thresholds'),
      t('مشخصهٔ انتقالی محاسبه‌شده در V_DS برابر 50 mV. خط‌چین قرمز مماس در نقطهٔ بیشینهٔ g_m است؛ جایی که محور را قطع می‌کند آستانهٔ اصلی پروژه است. ' + tag('c') + ' با پارامترهای ' + tag('p'),
        'Computed transfer curve at V_DS = 50 mV. The red dashed line is the tangent at the point of maximum g_m; its intercept is the project threshold. ' + tag('c') + ' with ' + tag('p') + ' parameter sets'));
    chips(u.ctl, t('دما', 'Temperature'), d.T.map(function (T) { return { label: T + ' K', T: T }; }), ti, function (i) { ti = i; draw(); });
    chips(u.ctl, t('مجموعهٔ Mobility', 'Mobility set'), sets.map(function (s) { return { label: s[1] }; }), 0, function (i) { set = sets[i][0]; draw(); }, { fa: FA });
    function draw() {
      var s = d.sets[set], x = s.x[ti], x0 = s.x[0], col = TS.tcolor(d.T[ti]);
      var ymax = Math.max.apply(null, s.i[ti].concat(s.i[0])) * 1.08, vt = Math.min(1, x[4] + 0.3);
      var marks = defs.map(function (q, i) { return { xAxis: x[i], lineStyle: { color: q[1], width: 1.6 }, label: { show: false } }; })
        .concat([0, 1, 2].map(function (j) { return { xAxis: d.charge[ti][j], lineStyle: { color: C.mute, width: 1.1, type: 'dashed' }, label: { show: false } }; }));
      u.ch.setOption(base({
        xAxis: ax('V_G (V)', { type: 'value', min: 0.1, max: 1 }), yAxis: ax('I_D · L/W (µA)', { type: 'value', min: 0, max: Number(ymax.toPrecision(2)), nameGap: 40 }),
        tooltip: tip('V', function (v) { return typeof v === 'number' ? v.toFixed(2) + ' µA' : v; }),
        series: [
          { name: d.T[ti] + ' K', type: 'line', showSymbol: false, data: d.vg.map(function (v, i) { return [v, s.i[ti][i]]; }), lineStyle: { width: 3, color: col }, itemStyle: { color: col }, markLine: { symbol: 'none', silent: true, data: marks } },
          { name: '300 K', type: 'line', showSymbol: false, data: d.vg.map(function (v, i) { return [v, s.i[0][i]]; }), lineStyle: { width: 1.4, color: TS.tcolor(300), type: 'dotted' }, itemStyle: { color: TS.tcolor(300) } },
          { name: 'tangent at max g_m', type: 'line', showSymbol: false, data: [[x[0] + 0.025, 0], [vt, x[6] + x[5] * (vt - x[4])]], lineStyle: { width: 1.5, color: C.warm, type: 'dashed' }, itemStyle: { color: C.warm } },
          { name: 'max g_m', type: 'scatter', data: [[x[4], x[6]]], symbolSize: 11, itemStyle: { color: C.warm, borderColor: C.bg, borderWidth: 2 } }
        ]
      }), true);
      var rows = defs.map(function (q, i) { return ['<span style="display:inline-block;width:14px;height:3px;background:' + q[1] + ';vertical-align:middle;margin:0 6px"></span>' + q[0], ltr(x[i].toFixed(3) + ' V'), ltr((x[i] - x0[i] >= 0 ? '+' : '') + (1e3 * (x[i] - x0[i])).toFixed(0) + ' mV')]; })
        .concat([[t('معیار سطح از Part 2', 'surface criterion (Part 2)'), 0], [t('بار ثابت ' + ltr('10¹¹ cm⁻²') + ' از Part 2', 'constant charge 10¹¹ cm⁻² (Part 2)'), 1], [t('extrapolated بار از Part 2', 'extrapolated charge (Part 2)'), 2]].map(function (q) {
          var v = d.charge[ti][q[1]], v0 = d.charge[0][q[1]]; return ['<span style="display:inline-block;width:14px;border-top:2px dashed #8d96a1;vertical-align:middle;margin:0 6px"></span>' + q[0], ltr(v.toFixed(3) + ' V'), ltr((v - v0 >= 0 ? '+' : '') + (1e3 * (v - v0)).toFixed(0) + ' mV')];
        }));
      u.read.innerHTML = table([t('تعریف آستانه', 'Threshold definition'), t('مقدار', 'Value'), t('جابه‌جایی نسبت به 300 K', 'Shift against 300 K')], rows) +
        '<div class="read"><div><b>' + x[7].toFixed(0) + ' cm²/Vs</b>' + t('Mobility ظاهری از بیشینهٔ g_m', 'apparent mobility from maximum g_m') + '</div><div><b>' + x[8].toFixed(0) + ' cm²/Vs</b>' + t('μ₀ از Y-function', 'μ₀ from the Y-function') + '</div></div>';
    }
    u.src.innerHTML = t('دادهٔ از پیش محاسبه‌شدهٔ Part 3 (بدنهٔ 10¹⁸ cm⁻³، گیت poly، اکسید 20 mF/m²). زیر 200 K برون‌یابی همان مجموعه‌هاست.', 'Precomputed Part 3 data (body 10¹⁸ cm⁻³, poly gate, oxide 20 mF/m²). Below 200 K the mobility sets are extrapolated.');
    draw();
  };

  /* Part 4: swing against temperature for band-tail widths */
  LAB['p4-swing'] = function (el) {
    var d = D.p4_ex, wi = 3, li = 2, cs = 'mobile';
    var u = mk(el, t('swing برحسب دما و پهنای band tail', 'Swing against temperature and band-tail width'),
      t('پهنای دنباله را نمی‌دانیم؛ فقط بازهٔ منتشرشده‌اش را داریم ' + tag('a') + '. خط پررنگ با یک زیرنوار دوبعدی حساب شده ' + tag('e') + '؛ خط‌چین آبی مدل مرجع کلاسیک است ' + tag('c') + ' و فقط جایی که حساب شده دیده می‌شود. دایره‌ها مقدارهای منتشرشدهٔ قطعه‌های دیگرند ' + tag('p') + '.',
        'The tail width is not known; only its published range ' + tag('a') + '. The bold line uses one two-dimensional subband ' + tag('e') + '; the blue dashed line is the classical reference model ' + tag('c') + ', shown where it was computed. Circles are published values of other devices ' + tag('p') + '.'));
    chips(u.ctl, t('فرض دربارهٔ دنباله', 'Assumption about the tail'), [{ label: t('متحرک', 'mobile') }, { label: t('جایگزیده', 'localized') }, { label: t('بدون دنباله', 'no tail') }], 0, function (i) { cs = ['mobile', 'localized', 'none'][i]; draw(); }, { fa: FA });
    chips(u.ctl, t('پهنای دنباله', 'Tail width'), d.wt.map(function (w) { return { label: w + ' meV' }; }), wi, function (i) { wi = i; draw(); });
    chips(u.ctl, t('بار متحرک در Source', 'Mobile charge at the source'), d.lev.map(function (l) { return { label: '10' + sup(Math.round(Math.log10(l))) + ' C/cm²' }; }), li, function (i) { li = i; draw(); });
    function draw() {
      var y = cs === 'none' ? d.none[li] : d[cs][wi][li];
      var refKey = cs === 'none' ? (li === 0 ? 'none13' : (li === 2 ? 'none10' : null)) : (cs === 'mobile' && li === 2 ? ({ 1: 'm3', 3: 'm4', 5: 'm5' })[wi] : null);
      var wt = d.wt[wi], tc = wt / 0.0861733;
      u.ch.setOption(base({
        xAxis: ax('T (K)', { type: 'log', min: 4, max: 320 }), yAxis: ax('S (mV/decade)', { type: 'log', min: 0.5, max: 120, nameGap: 40 }),
        tooltip: tip('K', function (v) { return typeof v === 'number' ? v.toFixed(1) + ' mV/dec' : v; }),
        series: [
          { name: t('زیرنوار دوبعدی [تخمین]', '2-D subband [estimate]'), type: 'line', showSymbol: false, data: d.T.map(function (T, i) { return [T, y[i]]; }), lineStyle: { width: 3, color: C.ink }, itemStyle: { color: C.ink },
            markLine: cs === 'none' ? undefined : { symbol: 'none', silent: true, label: { formatter: 'T_c = W_t/k', fontSize: 10.5 }, lineStyle: { color: TS.tcolor(tc), type: 'dashed' }, data: [{ xAxis: tc }] } },
          { name: 'n (kT/q) ln10', type: 'line', showSymbol: false, data: d.T.map(function (T, i) { return [T, d.boltz[i] * d.n0[i]]; }), lineStyle: { width: 1.4, color: C.mute, type: 'dotted' }, itemStyle: { color: C.mute } },
          { name: 'classical reference model [computed]', type: 'line', showSymbol: false, data: refKey ? d.T.map(function (T, i) { return [T, d.ref[refKey][i]]; }) : [], lineStyle: { width: 1.6, color: C.blue, type: 'dashed' }, itemStyle: { color: C.blue } },
          { name: 'published, other devices', type: 'scatter', data: d.pub.map(function (q) { return { value: [q[0], q[1]], name: q[2] }; }), symbolSize: 9, itemStyle: { color: 'transparent', borderColor: C.ink, borderWidth: 1.6 }, tooltip: { trigger: 'item', formatter: function (p) { return p.name + '<br>' + p.value[0] + ' K: ' + p.value[1] + ' mV/dec'; } } }
        ]
      }), true);
      var rows = [300, 77, 20, 4.2].map(function (T) { var k = near(d.T, T); return ['<span class="chip on" data-t="' + T + '" style="--c:' + TS.tcolor(T) + ';cursor:default">' + d.T[k] + ' K</span>', ltr(y[k].toFixed(1) + ' mV/dec'), ltr((d.boltz[k] * d.n0[k]).toFixed(1) + ' mV/dec'), ltr((2302.585 / y[k]).toFixed(0) + ' V⁻¹')]; });
      u.read.innerHTML = table([t('دما', 'Temperature'), 'swing', t('بدون دنباله: n·(kT/q)·ln10', 'no tail: n·(kT/q)·ln10'), t('سقف g_m/I_D', 'ceiling of g_m/I_D')], rows) +
        (cs === 'none' ? '' : '<div class="read"><div><b>' + tc.toFixed(0) + ' K</b>' + t('دمای بحرانی این دنباله، T_c = W_t/k', 'critical temperature of this tail, T_c = W_t/k') + '</div></div>');
    }
    u.src.innerHTML = t('دادهٔ از پیش محاسبه‌شدهٔ Part 4. بازهٔ منتشرشدهٔ پهنای دنباله 2.6 تا 4.3 meV است.', 'Precomputed Part 4 data. The published range of the tail width is 2.6 to 4.3 meV.');
    draw();
  };

  /* Part 5: short device, transfer curves from 300 K to 4.2 K */
  LAB['p5-transfer'] = function (el) {
    var d = D.p5_ex, ti = d.T.indexOf(4.2), key = 'lin', lg = true, all = true;
    var u = mk(el, t('ترانزیستور کوتاه از 300 K تا 4.2 K', 'The short device from 300 K to 4.2 K'),
      t('مدل با هفت عددی که فقط در 300 K روی کارت عمومی PTM کالیبره شده‌اند ' + tag('c') + '. کارت جانشین PDK است، نه مدل کارخانه و نه اندازه‌گیری. خط‌چین همان کارت با معادله‌های دمایی خودش است.',
        'Model with seven numbers calibrated at 300 K only on the public PTM card ' + tag('c') + '. The card is a stand-in for the PDK, not the foundry model and not a measurement. The dashed line is the same card with its own temperature equations.'));
    chips(u.ctl, t('دما', 'Temperature'), d.T.map(function (T) { return { label: T + ' K', T: T }; }), ti, function (i) { ti = i; draw(); });
    chips(u.ctl, 'V_DS', [{ label: '50 mV' }, { label: '1.1 V' }], 0, function (i) { key = i ? 'sat' : 'lin'; draw(); });
    chips(u.ctl, t('محور', 'Axis'), [{ label: t('لگاریتمی', 'logarithmic') }, { label: t('خطی', 'linear') }], 0, function (i) { lg = !i; draw(); }, { fa: FA });
    chips(u.ctl, t('منحنی‌ها', 'Curves'), [{ label: t('همهٔ دماها', 'all temperatures') }, { label: t('فقط انتخاب‌شده و 300 K', 'selected and 300 K only') }], 0, function (i) { all = !i; draw(); }, { fa: FA });
    function pts(arr) { var lo = 1e-4; return d.vg.map(function (v, i) { var y = Math.pow(10, arr[i]); return [v, lg && y < lo ? null : y]; }); }
    function draw() {
      var f0 = d.fom[0], f = d.fom[ti], ser = [];
      d.T.forEach(function (T, i) {
        if (!all && i !== ti && i !== 0) return;
        ser.push({ name: T + ' K', type: 'line', showSymbol: false, connectNulls: false, data: pts(d[key][i]), z: i === ti ? 5 : 2, lineStyle: { width: i === ti ? 3.2 : 1.3, color: TS.tcolor(T), opacity: i === ti || i === 0 ? 1 : 0.55 }, itemStyle: { color: TS.tcolor(T) },
          markLine: i === ti && key === 'lin' ? { symbol: 'none', silent: true, label: { formatter: '{b}', fontSize: 10.5 }, data: [{ xAxis: f.vth, name: 'max g_m', lineStyle: { color: C.ink, width: 1.4 } }, { xAxis: f.vcc, name: 'c.c.', lineStyle: { color: C.ink, width: 1.2, type: 'dashed' } }] } : undefined });
      });
      ser.push({ name: t('کارت با معادله‌های دمایی خودش', 'card, own T equations'), type: 'line', showSymbol: false, connectNulls: false, data: pts(d['b' + key][ti]), lineStyle: { width: 1.6, color: C.mute, type: 'dashed' }, itemStyle: { color: C.mute } });
      u.ch.setOption(base({
        legend: { top: 0, left: 'center', type: 'scroll', itemWidth: 16, itemHeight: 8, textStyle: { fontSize: 11, color: C.ink2 } },
        xAxis: ax('V_G (V)', { type: 'value', min: 0, max: 1.2 }), yAxis: ax('I_D / W (µA/µm)', lg ? { type: 'log', min: 1e-4, max: 3000, nameGap: 46 } : { type: 'value', min: 0, nameGap: 46 }),
        tooltip: tip('V', function (v) { return typeof v === 'number' ? (v >= 1 ? v.toFixed(0) : v.toExponential(1)) + ' µA/µm' : v; }), series: ser
      }), true);
      function dmv(a, b) { return ltr((a - b >= 0 ? '+' : '') + (1e3 * (a - b)).toFixed(0) + ' mV'); }
      function pct(a, b) { return ltr((a / b - 1 >= 0 ? '+' : '') + (100 * (a / b - 1)).toFixed(0) + ' %'); }
      var Tl = d.T[ti] + ' K';
      var rows = [
        [t('آستانه با برون‌یابی در بیشینهٔ g_m', 'threshold, extrapolation at maximum g_m'), ltr(f0.vth.toFixed(3) + ' V'), ltr(f.vth.toFixed(3) + ' V'), dmv(f.vth, f0.vth)],
        [t('آستانه با جریان ثابت', 'threshold, constant current'), ltr(f0.vcc.toFixed(3) + ' V'), ltr(f.vcc.toFixed(3) + ' V'), dmv(f.vcc, f0.vcc)],
        ['swing', ltr(f0.ss.toFixed(1) + ' mV/dec'), ltr(f.ss.toFixed(1) + ' mV/dec'), ''],
        [t('جریان روشن در 1.1 V', 'on-current at 1.1 V'), ltr(f0.ion.toFixed(0) + ' µA/µm'), ltr(f.ion.toFixed(0) + ' µA/µm'), pct(f.ion, f0.ion)],
        [t('بیشینهٔ g_m در اشباع', 'maximum g_m in saturation'), ltr(f0.gm.toFixed(0) + ' mS/mm'), ltr(f.gm.toFixed(0) + ' mS/mm'), pct(f.gm, f0.gm)],
        [t('بیشینهٔ g_m/I_D', 'maximum g_m/I_D'), ltr(f0.gmid.toFixed(0) + ' V⁻¹'), ltr(f.gmid.toFixed(0) + ' V⁻¹'), '']
      ];
      var rg = d.rng[String(d.T[ti])], extra = '';
      if (rg) extra = '<p class="src">' + t('بازهٔ تغییرهای تک‌به‌تک در این دما: ', 'Range of the one-at-a-time variations at this temperature: ') + ltr('I_on +' + rg.ion[0] + ' … +' + rg.ion[1] + ' %') + '، ' + ltr('g_m +' + rg.gm[0] + ' … +' + rg.gm[1] + ' %') + '، ' + ltr('ΔV_TH ' + rg.dv[0] + ' … ' + rg.dv[1] + ' mV') + '، ' + ltr('S ' + rg.ss[0] + ' … ' + rg.ss[1] + ' mV/dec') + '</p>';
      u.read.innerHTML = table([t('کمیت', 'Quantity'), t('300 K (کالیبره‌شده)', '300 K (calibrated)'), Tl, t('تغییر', 'Change')], rows) + extra;
    }
    u.src.innerHTML = t('دادهٔ از پیش محاسبه‌شدهٔ Part 5: طول مؤثر 24.5 nm، tail متحرک با پهنای 4 meV ' + tag('a') + '. ستون 300 K کالیبره شده است، نه پیش‌بینی.', 'Precomputed Part 5 data: effective length 24.5 nm, mobile tail of width 4 meV ' + tag('a') + '. The 300 K column is calibrated, not predicted.');
    draw();
  };

  /* Part 5: calibration at 300 K against the public card */
  LAB['p5-calibration'] = function (el) {
    var d = D.p5_cal, dev = 'short', mode = 0;
    var u = mk(el, t('کالیبراسیون در 300 K: مدل در برابر کارت', 'Calibration at 300 K: model against the card'),
      t('خط: مدل با هفت عدد ' + tag('c') + '. دایره: کارت عمومی PTM با گره 65 nm در ngspice ' + tag('c') + '. زیر آستانه مدل پایین‌تر از کارت است.', 'Lines: model with seven numbers ' + tag('c') + '. Circles: public 65-nm PTM card in ngspice ' + tag('c') + '. Below threshold the model lies under the card.'));
    chips(u.ctl, t('قطعه', 'Device'), [{ label: t('کوتاه', 'short') }, { label: t('بلند', 'long') }], 0, function (i) { dev = i ? 'long' : 'short'; draw(); }, { fa: FA });
    chips(u.ctl, t('نمودار', 'Plot'), [{ label: t('انتقالی، لگاریتمی', 'transfer, logarithmic') }, { label: t('انتقالی، خطی', 'transfer, linear') }, { label: t('خروجی (قطعهٔ کوتاه)', 'output (short device)') }], 0, function (i) { mode = i; draw(); }, { fa: FA });
    var nm = { short_lin: t('کوتاه، V_DS = 50 mV', 'short, V_DS = 50 mV'), short_sat: t('کوتاه، V_DS = 1.1 V', 'short, V_DS = 1.1 V'), long_lin: t('بلند، V_DS = 50 mV', 'long, V_DS = 50 mV'), long_sat: t('بلند، V_DS = 1.1 V', 'long, V_DS = 1.1 V') };
    function draw() {
      var ser = [], o;
      if (mode < 2) {
        var s = d[dev], lg = mode === 0;
        [['lin', 'blin', C.blue, '50 mV'], ['sat', 'bsat', C.warm, '1.1 V']].forEach(function (q) {
          var f = function (a) { return s.vg.map(function (v, i) { return [v, lg && a[i] < 1e-4 ? null : a[i]]; }); };
          ser.push({ name: 'model, V_DS = ' + q[3], type: 'line', showSymbol: false, data: f(s[q[0]]), lineStyle: { width: 2.6, color: q[2] }, itemStyle: { color: q[2] } });
          ser.push({ name: 'card, V_DS = ' + q[3], type: 'scatter', symbolSize: 5, data: f(s[q[1]]).filter(function (p, i) { return i % 3 === 0; }), itemStyle: { color: 'transparent', borderColor: q[2], borderWidth: 1.3 } });
        });
        o = base({ xAxis: ax('V_G (V)', { type: 'value', min: 0, max: 1.2 }), yAxis: ax('I_D / W (µA/µm)', lg ? { type: 'log', min: 1e-4, max: 3000, nameGap: 46 } : { type: 'value', min: 0, nameGap: 46 }), series: ser });
      } else {
        Object.keys(d.out).forEach(function (vg, k) {
          var q = d.out[vg], c = C.shades[k];
          ser.push({ name: 'model, V_G = ' + vg + ' V', type: 'line', showSymbol: false, data: q.vd.map(function (v, i) { return [v, q.m[i]]; }), lineStyle: { width: 2.4, color: c }, itemStyle: { color: c } });
          ser.push({ name: 'card, V_G = ' + vg + ' V', type: 'scatter', symbolSize: 5, data: q.vd.map(function (v, i) { return [v, q.b[i]]; }).filter(function (p, i) { return i % 3 === 0; }), itemStyle: { color: 'transparent', borderColor: c, borderWidth: 1.3 } });
        });
        o = base({ legend: { show: false }, xAxis: ax('V_D (V)', { type: 'value', min: 0, max: 1.2 }), yAxis: ax('I_D / W (µA/µm)', { type: 'value', min: 0, nameGap: 46 }), series: ser });
      }
      o.tooltip = tip('V', function (v) { return typeof v === 'number' ? (v >= 1 ? v.toFixed(0) : v.toExponential(1)) + ' µA/µm' : v; });
      u.ch.setOption(o, true);
      var rows = d.err.filter(function (r) { return nm[r[0]]; }).map(function (r) { return [nm[r[0]], ltr(r[1].toFixed(1) + ' %'), ltr(r[2].toFixed(1) + ' %'), r[3] == null ? '' : ltr(r[3].toFixed(2))]; });
      u.read.innerHTML = table([t('منحنی', 'Curve'), t('خطای rms بالای آستانه', 'rms error above threshold'), t('بیشترین خطا', 'largest error'), t('اختلاف rms زیر آستانه (دهه)', 'rms difference below threshold (decades)')], rows);
    }
    u.src.innerHTML = t('داده: Part 5. کارت PTM جانشین PDK است؛ این مقایسه کالیبراسیون است، نه اعتبارسنجی.', 'Data: Part 5. The PTM card is a stand-in for the PDK; this comparison is a calibration, not a validation.');
    draw();
  };

  /* Part 5: model trends against published measurements of other devices */
  LAB['p5-published'] = function (el) {
    var d = D.p5_fom, m = 0, s = d.fom['short|model'], P = d.pub, k300 = near(s.T, 300), rng = D.p5_ex.rng;
    var u = mk(el, t('روند مدل در برابر اندازه‌گیری‌های منتشرشده', 'Model trends against published measurements'),
      t('خط: مدل قطعهٔ کوتاه ' + tag('c') + '. میله: بازهٔ تغییرهای تک‌به‌تک. نمادها: اندازه‌گیری‌های منتشرشدهٔ قطعه‌های دیگر، بیشترشان با گره 65 nm ' + tag('p') + '. این مقایسهٔ روند است، نه اعتبارسنجی: قطعه‌ها یکی نیستند.',
        'Line: model of the short device ' + tag('c') + '. Bars: range of the one-at-a-time variations. Symbols: published measurements of other devices, most of them 65 nm ' + tag('p') + '. This compares trends; it is not a validation, the devices are not the same.'));
    chips(u.ctl, t('کمیت', 'Quantity'), [{ label: t('جریان روشن', 'on-current') }, { label: t('بیشینهٔ g_m', 'maximum g_m') }, { label: t('جابه‌جایی آستانه', 'threshold shift') }, { label: 'swing' }], 0, function (i) { m = i; draw(); }, { fa: FA });
    function bar(T, lo, hi) { return { type: 'line', name: t('بازهٔ مدل', 'model range'), data: [[T, lo], [T, hi]], symbol: 'none', lineStyle: { width: 9, color: TS.tcolor(T), opacity: 0.3 }, itemStyle: { color: TS.tcolor(T) }, tooltip: { show: false } }; }
    function sc(name, data, sym) { return { name: name, type: 'scatter', symbol: sym || 'diamond', symbolSize: 11, data: data, itemStyle: { color: 'transparent', borderColor: C.ink, borderWidth: 1.7 } }; }
    function draw() {
      var ser = [], y, o;
      if (m === 0 || m === 1) {
        var a = m === 0 ? s.ion : s.gm, r = m === 0 ? 'ion' : 'gm';
        ser.push({ name: t('مدل', 'model'), type: 'line', showSymbol: true, symbolSize: 5, data: s.T.map(function (T, i) { return [T, 100 * (a[i] / a[k300] - 1)]; }), lineStyle: { width: 2.8, color: C.ink }, itemStyle: { color: C.ink } });
        ['77', '4.2'].forEach(function (T) { ser.push(bar(parseFloat(T), rng[T][r][0], rng[T][r][1])); });
        ser.push(sc('Huang 2024', P.huang_T.map(function (T, i) { return [T, (m === 0 ? P.huang_ion_pct : P.huang_gm_pct)[i]]; })));
        if (m === 0) { ser.push(sc('Tada 2024', [[P.tada_ion_pct[0], P.tada_ion_pct[1]]], 'circle')); ser.push({ name: 'Elgabra 2026 (five of six devices)', type: 'line', symbol: 'none', data: [[P.elg_ion_pct[0], P.elg_ion_pct[1]], [P.elg_ion_pct[0], P.elg_ion_pct[2]]], lineStyle: { width: 4, color: C.violet }, itemStyle: { color: C.violet } }); }
        y = ax(m === 0 ? 'change of the on-current against room temperature (%)' : 'change of the largest g_m against room temperature (%)', { type: 'value', min: 0, nameGap: 40 });
      } else if (m === 2) {
        ser.push({ name: t('مدل، max g_m', 'model, max g_m'), type: 'line', showSymbol: true, symbolSize: 5, data: s.T.map(function (T, i) { return [T, 1e3 * (s.vth[i] - s.vth[k300])]; }), lineStyle: { width: 2.8, color: C.ink }, itemStyle: { color: C.ink } });
        ser.push({ name: t('مدل، جریان ثابت', 'model, constant current'), type: 'line', showSymbol: false, data: s.T.map(function (T, i) { return [T, 1e3 * (s.vcc[i] - s.vcc[k300])]; }), lineStyle: { width: 1.8, color: C.ink, type: 'dashed' }, itemStyle: { color: C.ink } });
        ['77', '4.2'].forEach(function (T) { ser.push(bar(parseFloat(T), rng[T].dv[0], rng[T].dv[1])); });
        ser.push({ name: t('مدل در سطح جریان Huang', 'model at the current level of Huang'), type: 'scatter', symbol: 'triangle', symbolSize: 11, data: [[77, P.model_at_huang_level_mV['77']], [4.2, P.model_at_huang_level_mV['4.2']]], itemStyle: { color: C.ink } });
        ser.push(sc('Huang 2024 (0.1 µA, V_D = 50 mV)', P.huang_dvth_T.map(function (T, i) { return [T, 1e3 * P.huang_dvth_lin_V[i]]; })));
        ser.push(sc('Tada 2024 (definition not stated)', [[P.tada_dvth_mV[0], P.tada_dvth_mV[1]]], 'circle'));
        ser.push({ name: 'Gatti 2024 (nMOS, Y function)', type: 'line', symbol: 'none', data: [[P.gatti_dvth_mV[0], P.gatti_dvth_mV[1]], [P.gatti_dvth_mV[0], P.gatti_dvth_mV[2]]], lineStyle: { width: 4, color: C.violet }, itemStyle: { color: C.violet } });
        y = ax('threshold shift against room temperature (mV)', { type: 'value', min: 0, nameGap: 40 });
      } else {
        ser.push({ name: t('مدل', 'model'), type: 'line', showSymbol: true, symbolSize: 5, data: s.T.map(function (T, i) { return [T, s.ss[i]]; }), lineStyle: { width: 2.8, color: C.ink }, itemStyle: { color: C.ink } });
        ['77', '4.2'].forEach(function (T) { ser.push(bar(parseFloat(T), rng[T].ss[0], rng[T].ss[1])); });
        ser.push(sc('Elgabra 2026 (65-nm nMOS)', P.elg_T.map(function (T, i) { return [T, P.elg_ss[i]]; }), 'rect'));
        ser.push(sc('Tada 2024 (nMOS, 4 K)', [[P.tada_ss[0], P.tada_ss[1]]], 'circle')); ser.push(sc('Gatti 2024 (pMOS, 5.7 K)', [[P.gatti_ss[0], P.gatti_ss[1]]], 'triangle'));
        y = ax('S (mV/decade)', { type: 'log', min: 8, max: 110, nameGap: 40 });
      }
      o = base({ xAxis: ax('T (K)', { type: 'log', min: 3.5, max: 330 }), yAxis: y, series: ser, tooltip: { trigger: 'item', confine: true, formatter: function (p) { return p.seriesName + '<br>' + p.value[0] + ' K: ' + (+p.value[1]).toFixed(1); } } });
      o.legend.data = ser.filter(function (q, i) { return ser.findIndex(function (z) { return z.name === q.name; }) === i; }).map(function (q) { return q.name; });
      u.ch.setOption(o, true);
    }
    u.src.innerHTML = t('مدل: Part 5 (کارت PTM، کالیبراسیون فقط در 300 K). منتشرشده: Huang 2024 (یک nMOS با ابعاد 120/60 nm، خوانده‌شده از شکل)، Tada 2024 (یک nMOS از نوع core)، Gatti 2024 (آستانه: چند nMOS با روش Y-function از 295 K تا 5.7 K؛ swing: یک pMOS در 5.7 K) و Elgabra 2026 (swing: یک nMOS با گره 65 nm؛ جریان روشن: پنج قطعه از شش قطعه در سه گره). آستانهٔ Huang در جریان 0.1 µA تعریف شده؛ مثلث‌های پر مدل را در همان سطح جریان نشان می‌دهند.',
      'Model: Part 5 (PTM card, calibrated at 300 K only). Published: Huang 2024 (nMOS, 120/60 nm, read from figures), Tada 2024 (core nMOS), Gatti 2024 (threshold: nMOS, Y function, 295 K to 5.7 K; swing: pMOS at 5.7 K) and Elgabra 2026 (swing: 65-nm nMOS; on-current: five of six devices of three nodes). Huang defines the threshold at 0.1 µA; the filled triangles show the model at the same current level.');
    draw();
  };

  /* Part 5: the fit term C_x and what it does to the threshold shift */
  LAB['p5-cx'] = function (el) {
    var d = D.p5_cx, U = D.p5_fom.unc, b4 = U.filter(function (r) { return r[0] === 4.2 && r[1] === 'base'; })[0], no4 = U.filter(function (r) { return r[0] === 4.2 && r[1] === 'no C_x'; })[0];
    el.innerHTML = '';
    el.appendChild(h('h3', null, t('جملهٔ C_x و سهم آن در جابه‌جایی آستانه', 'The C_x term and its share of the threshold shift')));
    el.appendChild(h('p', 'what', t('C_x یک پارامتر برازش است که شیب زیرآستانهٔ کارت را در 300 K می‌سازد. در سرما پتانسیل سطح در آستانه بالا می‌رود و همین جمله بخشی از جابه‌جایی آستانه را می‌سازد. شکل دقیق جمله و وابستگی دمایی‌اش را نمی‌دانیم. ' + tag('c') + ' ' + tag('a'),
      'C_x is a fit parameter that gives the subthreshold slope of the card at 300 K. When cold, the surface potential at threshold rises and the same term produces part of the threshold shift. Its exact form and its temperature dependence are not known. ' + tag('c') + ' ' + tag('a'))));
    var tot = b4[2], w = function (v) { return (100 * v / 160).toFixed(1) + '%'; };
    var rows = [
      [t('مدل کامل، C_x به شکل فعلی', 'full model, C_x in its present form'), tot, [[tot - d.total, C.steel, ''], [d.total, C.warm, d.total.toFixed(0) + ' mV']]],
      [t('اگر جمله مثل تله‌های فصل مشترک نوشته شود', 'if the term is written like interface traps'), null, [[tot - d.total, C.steel, ''], [d.trap_form, C.warm, Math.floor(d.trap_form + 0.4) + ' mV']]],
      [t('همان قطعه بدون C_x (ردیف حساسیت)', 'same device without C_x (sensitivity row)'), no4[2], [[no4[2], C.steel, '']]]
    ];
    var box = h('div', null, rows.map(function (r) {
      return '<div style="margin:12px 0"><div style="display:flex;justify-content:space-between;gap:10px;font-size:.9em"><span>' + r[0] + '</span><b dir="ltr" style="font-family:Inter">' + (r[1] == null ? (tot - d.total).toFixed(0) + ' + ' + Math.floor(d.trap_form + 0.4) + ' mV' : r[1].toFixed(0) + ' mV') + '</b></div><div dir="ltr" class="track">' +
        r[2].map(function (s) { return '<span style="width:' + w(s[0]) + ';background:' + s[1] + ';color:var(--on-accent);font:600 11px Inter;display:flex;align-items:center;justify-content:center">' + s[2] + '</span>'; }).join('') + '</div></div>';
    }).join('') + '<p class="src">' + t('محور: جابه‌جایی آستانه با ', 'Axis: threshold shift by ') + ltr('max g_m') + t(' از 300 K تا 4.2 K، قطعهٔ کوتاه (0 تا 160 mV). بخش قرمز سهم مستقیم C_x است: ', ' from 300 K to 4.2 K, short device (0 to 160 mV). The red part is the direct share of C_x: ') + ltr(d.dphi_s.toFixed(0) + ' mV') + t(' بالا رفتن پتانسیل سطح در آستانه که به ', ' rise of the surface potential at threshold, turned into ') + ltr(d.oxide.toFixed(0) + ' mV') + t(' روی اکسید و ', ' across the oxide and ') + ltr(d.gate.toFixed(0) + ' mV') + t(' در گیت تبدیل می‌شود.', ' in the gate.') + '</p>');
    el.appendChild(box);
    var names = { 'base': t('پایه', 'base'), 'mobility set lombardi1988': t('مجموعهٔ Mobility: Lombardi 1988', 'mobility set Lombardi 1988'), 'mobility set lucent1997': t('مجموعهٔ Mobility: Darwish 1997', 'mobility set Darwish 1997'), 'Coulomb term 10 times weaker': t('جملهٔ Coulomb ده برابر ضعیف‌تر', 'Coulomb term 10 times weaker'), 'saturation velocity xi2026': t('سرعت اشباع از Xi 2026', 'saturation velocity of Xi 2026'), 'no C_x': t('بدون C_x', 'no C_x'), 'no tail': t('بدون tail', 'no tail'), 'tail states localized': t('tail جایگزیده', 'tail states localized'), 'series resistance x0.7': t('مقاومت سری × 0.7', 'series resistance × 0.7'), 'series resistance x1.3': t('مقاومت سری × 1.3', 'series resistance × 1.3'), 'tail width 2.6 meV': t('پهنای tail برابر 2.6 meV', 'tail width 2.6 meV'), 'tail width 4.3 meV': t('پهنای tail برابر 4.3 meV', 'tail width 4.3 meV') };
    var T = 4.2, wrap = h('div'), more = h('div', 'cx-more'); el.appendChild(more); more.appendChild(h('h4', null, t('جدول حساسیت: هر بار یک فرض عوض شده است', 'Sensitivity table: one assumption changed at a time'))); var ctl = h('div', 'ctl'); more.appendChild(ctl); more.appendChild(wrap);
    chips(ctl, t('دما', 'Temperature'), [{ label: '77 K', T: 77 }, { label: '4.2 K', T: 4.2 }], 1, function (i, it) { T = it.T; tb(); });
    function tb() {
      wrap.innerHTML = table([t('تغییر', 'Variation'), t('ΔV_TH با max g_m', 'ΔV_TH by max g_m'), t('ΔV_TH با جریان ثابت', 'ΔV_TH by constant current'), 'swing', t('جریان روشن نسبت به 300 K', 'on-current against 300 K'), t('بیشینهٔ g_m نسبت به 300 K', 'maximum g_m against 300 K')],
        U.filter(function (r) { return r[0] === T; }).map(function (r) { return [(r[1] === 'base' ? '<b>' : '') + (names[r[1]] || r[1]) + (r[1] === 'base' ? '</b>' : ''), ltr(r[2].toFixed(0) + ' mV'), ltr(r[3].toFixed(0) + ' mV'), ltr(r[4].toFixed(1) + ' mV/dec'), ltr('×' + r[5].toFixed(2)), ltr('×' + r[6].toFixed(2))]; }));
    }
    tb();
    more.appendChild(h('div', 'src', t('داده: آزمایش‌های عددی بازبینی Part 5 و جدول حساسیت همان بخش. قطعه: کارت عمومی PTM، کالیبراسیون فقط در 300 K.', 'Data: numerical experiments of the Part 5 re-check and its sensitivity table. Device: public PTM card, calibrated at 300 K only.')));
  };

  TS.relab = function () { document.querySelectorAll('.lab[data-lab]').forEach(function (el) { if (!el._lab) return; if (el._chart) { try { el._chart.dispose(); } catch (e) { } el._chart = null; } el._lab = 0; TS.lab(el); }); };
  /* Part 5 addendum: compact model CRYO65-C against the reference model */
  LAB['p5c-model'] = function (el) {
    var d = D.p5c, ti = d.T.indexOf(4.2), key = 'lin', view = 0;
    var u = mk(el, t('مدل فشرده در برابر مدل مرجع، از 300 K تا 4.2 K', 'Compact model against the reference model, 300 K to 4.2 K'),
      t('خط پررنگ: مدل فشردهٔ CRYO65-C ' + tag('c') + '؛ خط‌چین: مدل مرجع Part 5 که مدل فشرده به آن برازش شده است ' + tag('c') + '. هیچ‌کدام اندازه‌گیری نیست. دما را عوض کن و ببین منحنی چطور جابه‌جا می‌شود.',
        'Bold line: the compact model CRYO65-C ' + tag('c') + '; dashed: the Part 5 reference model it was fitted to ' + tag('c') + '. Neither is a measurement. Change the temperature and watch the curve move.'));
    chips(u.ctl, t('دما', 'Temperature'), d.T.map(function (T) { return { label: T + ' K', T: T }; }), ti, function (i) { ti = i; draw(); });
    chips(u.ctl, 'V_DS', [{ label: '50 mV' }, { label: '1.1 V' }], 0, function (i) { key = i ? 'sat' : 'lin'; draw(); });
    chips(u.ctl, t('نما', 'View'), [{ label: t('جریان برحسب V_G', 'current against V_G') }, { label: 'swing' }, { label: t('آستانه', 'threshold') }, { label: 'I_on' }, { label: 'max g_m/I_D' }], 0, function (i) { view = i; draw(); }, { fa: FA });
    var F = [null, ['SS_lin', 'S (mV/decade)', 1], ['VTH_gmmax', 'V_TH (V)', 1], ['Ion_uA_um', 'I_on (µA/µm)', 1], ['gmid_max', 'max g_m/I_D (1/V)', 1]];
    function near(a, x) { var k = 0; a.forEach(function (v, i) { if (Math.abs(v - x) < Math.abs(a[k] - x)) k = i; }); return k; }
    function pts(arr) { return d.vg.map(function (v, i) { return [v, arr[i] == null ? null : Math.pow(10, arr[i])]; }); }
    function draw() {
      var T = d.T[ti], col = TS.tcolor(T), opt;
      if (view === 0) {
        var ser = [];
        d.T.forEach(function (TT, i) { if (i !== ti && i !== d.T.length - 1) return;
          ser.push({ name: TT + ' K ' + t('فشرده', 'compact'), type: 'line', showSymbol: false, data: pts(d[key][i]), lineStyle: { width: i === ti ? 3 : 1.3, color: TS.tcolor(TT) }, itemStyle: { color: TS.tcolor(TT) }, z: i === ti ? 5 : 2 });
          ser.push({ name: TT + ' K ' + t('مرجع', 'reference'), type: 'line', showSymbol: false, data: pts(d['r' + key][i]), lineStyle: { width: 1.6, type: 'dashed', color: C.ink2 }, itemStyle: { color: C.ink2 }, z: 6 }); });
        opt = { legend: { top: 0, left: 'center', type: 'scroll', itemWidth: 16, itemHeight: 8, textStyle: { fontSize: 11, color: C.ink2 } },
          xAxis: ax('V_G (V)', { type: 'value', min: -0.1, max: 1.2 }), yAxis: ax('I_D / W (µA/µm)', { type: 'log', min: 1e-6, max: 3000, nameGap: 46 }),
          tooltip: tip('V', function (v) { return typeof v === 'number' ? (v >= 1 ? v.toFixed(0) : v.toExponential(1)) + ' µA/µm' : v; }), series: ser };
      } else {
        var f = F[view][0], A = d.acc;
        opt = { legend: { top: 0, left: 'center', itemWidth: 16, itemHeight: 8, textStyle: { fontSize: 11, color: C.ink2 } },
          xAxis: ax('T (K)', { type: 'log', min: 4, max: 320 }), yAxis: ax(F[view][1], { type: 'value', scale: true, nameGap: 46 }),
          tooltip: tip('K', function (v) { return typeof v === 'number' ? v.toPrecision(4) : v; }),
          series: [{ name: t('مدل فشرده', 'compact model'), type: 'line', showSymbol: false, data: d.scan.T.map(function (x, i) { return [x, d.scan[f][i]]; }), lineStyle: { width: 3, color: C.ink }, itemStyle: { color: C.ink },
              markLine: { symbol: 'none', silent: true, label: { formatter: T + ' K', fontSize: 10.5 }, lineStyle: { color: col, width: 2 }, data: [{ xAxis: T }] } },
            { name: t('مرجع، دمای برازش', 'reference, fit temperature'), type: 'scatter', symbolSize: 8, data: A.T.map(function (x, i) { return A.used[i] ? [x, A[f + '_ref'][i]] : null; }).filter(Boolean), itemStyle: { color: C.warm } },
            { name: t('مرجع، دمای خارج از برازش', 'reference, not used in the fit'), type: 'scatter', symbol: 'emptyCircle', symbolSize: 9, data: A.T.map(function (x, i) { return A.used[i] ? null : [x, A[f + '_ref'][i]]; }).filter(Boolean), itemStyle: { color: C.warm } }] };
      }
      u.ch.setOption(base(opt), true);
      var k = near(d.scan.T, T), rows = F.slice(1).map(function (q) { return [ltr(q[1]), ltr(Number(d.scan[q[0]][k]).toPrecision(4))]; });
      u.read.innerHTML = table([t('در ' + ltr(d.scan.T[k] + ' K') + ' (مدل فشرده)', 'At ' + d.scan.T[k] + ' K (compact model)'), t('مقدار', 'value')], rows);
      u.src.innerHTML = t('داده: خروجی‌های محاسبه‌شدهٔ مدل فشرده (منحنی‌های انتقالی در ' + d.T.length + ' دما، پویش دما و جدول دقت در ' + d.acc.T.length + ' دما). در مرورگر چیزی حساب نمی‌شود.',
        'Data: computed outputs of the compact model (transfer curves at ' + d.T.length + ' temperatures, temperature scan and accuracy table at ' + d.acc.T.length + ' temperatures). Nothing is computed in the browser.');
    }
    draw();
  };

  TS.lab = function (el) { C = TS.C(); if (el._lab) { if (el._chart) el._chart.resize(); return; } var f = LAB[el.getAttribute('data-lab')]; if (!f || !window.echarts) return; el._lab = 1; try { f(el); } catch (e) { el.innerHTML = '<p class="src">lab error: ' + e.message + '</p>'; console.error(e); } };
  window.addEventListener('resize', function () { document.querySelectorAll('.lab[data-lab]').forEach(function (el) { if (el._chart) el._chart.resize(); }); });
  window.LABRUN = function () {
    var els = [].slice.call(document.querySelectorAll('.lab[data-lab]:not([data-manual])'));
    if (!('IntersectionObserver' in window)) { els.forEach(TS.lab); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { TS.lab(en.target); io.unobserve(en.target); } }); }, { rootMargin: '300px' });
    els.forEach(function (el) { io.observe(el); });
  };
})();
