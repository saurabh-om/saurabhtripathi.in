// work.js: the Work page's own scenes. Shared behaviour is in site.js.
(function () {
  'use strict';
  var D = window.Draft, $ = D.$, all = D.all, calm = D.calm, clamp = D.clamp, soft = D.soft, play = D.play;
  D.light($('.air'), .3, 90); D.start();

  // The same dots, counted again into every figure.
  function Dots(c, texts, gap) {
    var g = c.getContext('2d'), P = [], maps = {}, W, H, R, t0 = 0, dur = 1700, raf = 0, cur = null, mx = -999, my = -999, inside = false;
    function map(t) {
      if (maps[t]) return maps[t]; var cols = Math.floor(W / gap), rows = Math.floor(H / gap), o = document.createElement('canvas'), x, k = 4, s; o.width = cols * k; o.height = rows * k; x = o.getContext('2d', { willReadFrequently: true });
      x.font = '700 100px Inter'; x.letterSpacing = '-3px'; var m = x.measureText(t), h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent; s = Math.min(o.width * .97 / m.width, o.height * .86 / h) * 100; x.font = '700 ' + s + 'px Inter'; x.letterSpacing = -s * .03 + 'px'; m = x.measureText(t);
      x.fillText(t, (o.width - m.width) / 2, (o.height + m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); var d = x.getImageData(0, 0, o.width, o.height).data, on = [], off = [];
      for (var r = 0; r < rows; r++) for (var q = 0; q < cols; q++) { var a = 0; for (var i = 0; i < k; i++) for (var j = 0; j < k; j++) a += d[((r * k + i) * o.width + q * k + j) * 4 + 3]; (a / (k * k * 255) > .5 ? on : off).push([(q + .5) * gap + (W - cols * gap) / 2, (r + .5) * gap]); }
      return maps[t] = { on: on, off: off };
    }
    function size() {
      var w = c.offsetWidth, h = c.offsetHeight; if (!w || (w === W && h === H)) return; W = w; H = h; R = Math.min(2, devicePixelRatio || 1); c.width = W * R; c.height = H * R; maps = {}; if (!opt.fixed) gap = Math.max(3.6, W / 150);
      var n = 0; texts.forEach(function (t) { n = Math.max(n, map(t).on.length); }); P = []; for (var i = 0; i < n; i++) P.push({ x: Math.random() * W, y: H * (.5 + (Math.random() - .5) * 1.1), a: 0, h: Math.random() < .13, d: Math.random() * .34 }); if (cur) aim(cur, calm);
    }
    var opt = { fixed: gap > 0 };
    function aim(t, now) {
      cur = t; var m = map(t), off = m.off.slice(), T = m.on.map(function (p) { return [p[0], p[1], 1]; }), e = performance.now(), i;
      P.forEach(function (p) { var q = at(p, e); p.fx = q[0]; p.fy = q[1]; p.fa = q[2]; });
      while (T.length < P.length && off.length) { i = Math.random() * off.length | 0; T.push([off[i][0], off[i][1], 0]); off[i] = off[off.length - 1]; off.pop(); }
      T.sort(function (a, b) { return a[0] - b[0] + (Math.random() - .5) * W * .16; }); P.sort(function (a, b) { return a.fx - b.fx; });
      P.forEach(function (p, i) { var q = T[i] || [p.fx, p.fy, 0]; p.x = q[0]; p.y = q[1]; p.a = q[2]; p.b = (Math.random() - .5) * 60; }); t0 = now ? -1e6 : e; if (!raf) raf = requestAnimationFrame(draw);
    }
    function at(p, n) { if (p.fx === undefined) return [p.x, p.y, p.a]; var k = soft(((n - t0) / dur - p.d) / .66), v = Math.sin(k * Math.PI) * p.b; return [p.fx + (p.x - p.fx) * k, p.fy + (p.y - p.fy) * k + v, p.fa + (p.a - p.fa) * k]; }
    function draw(n) {
      raf = 0; g.setTransform(R, 0, 0, R, 0, 0); g.clearRect(0, 0, W, H); var r = gap * .36;
      for (var pass = 0; pass < 3; pass++) { g.fillStyle = ['#e3dbd3', '#14110f', '#ff751f'][pass]; g.beginPath(); P.forEach(function (p) { var q = at(p, n), l = q[2] > .5; if (pass !== (l ? p.h ? 2 : 1 : 0)) return; var x = q[0], y = q[1], s = r * (.5 + .5 * q[2]); if (inside) { var dx = x - mx, dy = y - my, d = Math.sqrt(dx * dx + dy * dy); if (d < 70 && d) { var f = (1 - d / 70); f *= f * 16 / d; x += dx * f; y += dy * f; } } g.moveTo(x + s, y); g.arc(x, y, s, 0, 6.3); }); g.fill(); }
      if (n - t0 < dur + 60) raf = requestAnimationFrame(draw);
    }
    if (!calm && !opt.fixed) { c.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse') return; var b = c.getBoundingClientRect(); mx = e.clientX - b.left; my = e.clientY - b.top; inside = true; if (!raf) raf = requestAnimationFrame(draw); }); c.addEventListener('pointerleave', function () { inside = false; if (!raf) raf = requestAnimationFrame(draw); }); }
    return { size: size, set: aim };
  }
  (function () {
    var data = JSON.parse($('#figs').textContent), box = $('.board'), line = $('.say2 p'), pips = all('.pips button'), n = -1, seen = true, T, U, dots = Dots($('canvas', box), data.map(function (d) { return d[0]; }), 0), more = $('#arr').innerHTML;
    function show(i) {
      n = i; dots.set(data[i][0], calm); pips.forEach(function (p, k) { p.classList.toggle('on', k === i); p.setAttribute('aria-pressed', k === i); }); line.classList.add('off'); clearTimeout(U);
      U = setTimeout(function () { line.innerHTML = data[i][1] + (data[i][2] ? ' <a class="more" href="' + data[i][2] + '">Read the story ' + more + '</a>' : ''); line.classList.remove('off'); }, calm ? 0 : 420); clearTimeout(T); if (!calm) T = setTimeout(next, 5200);
    }
    function next() { if (seen && !D.hush && !document.hidden && !box.matches(':hover') && !line.contains(document.activeElement)) show((n + 1) % data.length); else T = setTimeout(next, 900); }
    pips.forEach(function (p, i) { p.addEventListener('click', function () { show(i); }); });
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe(box);
    D.ready.then(function () { return document.fonts ? document.fonts.load('700 100px Inter', '₹20×') : 0; }).then(function () { dots.size(); show(0); addEventListener('resize', dots.size); });
  })();

  // Sheets: each one settles, plays its scene, then lies under the next.
  var sheets = all('.sheet'), live = [];
  function scene(sel, run, again) { var el = $(sel); if (!el) return; var i = sheets.indexOf(el.closest('.sheet')); live[i] = false; new IntersectionObserver(function (e) { var v = e[0].isIntersecting; if (v && !live[i]) run(el, i); live[i] = v; }, { threshold: .5 }).observe(el); }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function loop(i, f) { (function go() { if (!live[i] || D.hush || document.hidden) return setTimeout(function () { if (live[i]) go(); }, 700); f().then(go); })(); }

  scene('.serp', function (el) { var n = $('.ours span'), ol = $('ol', el); function put(v) { ol.style.setProperty('--r', v.toFixed(2)); n.textContent = v.toFixed(1); } if (calm) return put(8.8); put(26.1); setTimeout(function () { play(3600, function (p) { put(26.1 - 17.3 * soft(p)); }); }, 500); });
  (function () { var busy; scene('.askf', function (el, i) {
    if (calm || busy) return; busy = true; var c = el.firstElementChild, l = all('label', c), p = $('p', c); function on(k) { l.forEach(function (x, j) { x.classList.toggle('on', j === k); }); } function say(t) { p.style.opacity = 0; setTimeout(function () { p.textContent = t; p.style.opacity = 1; }, 280); }
    live[i] = true; loop(i, function () { on(0); c.classList.remove('no'); say('It starts on No.'); return wait(2300).then(function () { c.classList.add('no'); say('Still No? The form simply closes.'); return wait(2700); }).then(function () { c.classList.remove('no'); on(1); say('Yes. Now someone picks up the phone.'); return wait(3400); }); });
  }); })();
  (function () { var run = 0; scene('.race', function (el) {
    var f = all('figure', el), end = [8.4, 1.5]; if (calm) return; var me = ++run; f.forEach(function (x) { x.classList.add('wait'); x.classList.remove('won'); });
    var a; requestAnimationFrame(function s(n) { a = a || n; if (me !== run) return; var t = (n - a) / 1000 - .5, open = false; f.forEach(function (x, i) { var v = Math.max(0, Math.min(end[i], t)); $('b', x).textContent = v.toFixed(1) + ' s'; if (t >= end[i]) { x.classList.remove('wait'); if (i) x.classList.add('won'); } else open = true; }); if (open) requestAnimationFrame(s); });
  }); })();
  (function () { var busy; scene('.full .im', function (el, i) { if (calm || busy) return; busy = true; live[i] = true; loop(i, function () { var s = el.closest('.sheet'); return wait(2800).then(function () { s.classList.add('dim'); return wait(900); }).then(function () { s.classList.toggle('lit'); s.classList.remove('dim'); return wait(900); }); }); }); })();
  (function () { var busy, k = 0; scene('.jars', function (el, i) { var t = all('.tints i'); if (calm || busy) return; busy = true; live[i] = true; loop(i, function () { t.forEach(function (x, j) { x.classList.toggle('on', j === k); }); k = (k + 1) % t.length; return wait(1500); }); }); })();
  scene('.five2', function (el) { var b = $('b', el), s = $('p span', el); function put(v) { b.textContent = Math.round(v) + 'K'; } if (calm) { el.classList.add('go'); return; } el.classList.remove('go'); put(131); s.textContent = 'Facebook views, November'; setTimeout(function () { el.classList.add('go'); s.textContent = 'Facebook views, December'; play(2200, function (p) { put(131 + 450 * soft(p)); }); }, 1500); });
  function lie() { if (calm) return; sheets.forEach(function (s, i) { var n = sheets[i + 1]; if (!n) return; var a = s.getBoundingClientRect(), b = n.getBoundingClientRect(); s.style.setProperty('--k', clamp(1 - (b.top - a.top - 11) / a.height).toFixed(3)); }); }

  // Index: filter, and rows glide to their new places.
  var rows = all('.idx li'), pills = all('.pills button'), told = $('[data-told]');
  pills.forEach(function (b) {
    b.addEventListener('click', function () {
      var was = rows.map(function (r) { return r.hidden ? null : r.getBoundingClientRect().top; }), t = b.dataset.f, n = 0; pills.forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      rows.forEach(function (r) { r.hidden = !!t && r.dataset.tags.split(' ').indexOf(t) < 0; if (!r.hidden) n++; }); told.textContent = n + ' case studies shown'; if (calm) return;
      rows.forEach(function (r, i) { if (r.hidden) return; var y = r.getBoundingClientRect().top; r.animate(was[i] === null ? [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }] : [{ transform: 'translateY(' + (was[i] - y) + 'px)' }, { transform: 'none' }], { duration: 750, easing: 'cubic-bezier(.22,.8,.2,1)' }); });
    });
  });

  // One long sentence, read at the pace of the scroll.
  var long = $('.long p'); if (!calm) long.innerHTML = long.textContent.trim().split(/\s+/).map(function (w) { return '<span' + (/\d/.test(w) || /^(Guinness|World|Record\.)$/.test(w) ? ' class="n"' : '') + '>' + w + '</span>'; }).join(' ');
  D.follow(function () { lie(); if (!calm) { var b = long.getBoundingClientRect(); D.fill(long, (innerHeight * .84 - b.top) / (b.height + innerHeight * .2)); } });
})();
