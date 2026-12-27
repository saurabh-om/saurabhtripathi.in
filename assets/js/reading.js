// reading.js: the case study layout. Shared behaviour is in site.js.
(function () {
  'use strict';
  var D = window.Draft, $ = D.$, all = D.all, calm = D.calm, clamp = D.clamp, soft = D.soft; D.light($('.air'), .3, 71); D.light($('.cover>canvas'), 1, +(($('.cover>canvas') || { dataset: {} }).dataset.seed || 0)); D.light($('.next canvas'), 1, 52, true); D.start();

  // Cover: drag between two views of one page. It shows itself once, then waits.
  (function () {
    var two = $('.two'); if (!two) return; var r = $('input', two), A = $('.lab.a', two), B = $('.lab.b', two), mine = false;
    function put(v) { two.style.setProperty('--c', v + '%'); A.style.opacity = v < 24 ? 0 : 1; B.style.opacity = v > 76 ? 0 : 1; }
    r.addEventListener('input', function () { mine = true; put(+r.value); }); put(+r.value); if (calm) return; put(100);
    D.once(two, function () { setTimeout(function () { D.play(3000, function (p) { if (mine) return; var v = p < .6 ? 100 - 88 * soft(p / .6) : 12 + 43 * soft((p - .6) / .4); r.value = v; put(v); }); }, 900); }, .3);
  })();

  // Scenes with a few states: they move through them on their own until someone chooses.
  all('.sc').forEach(function (sc) {
    var b = all('.chips button', sc), n = $('.cv', sc), l = $('.cpt', sc), at = 0, timer, seen = false, told = []; if (!b.length) return;
    function swap(e, t) { if (e.textContent === t) return; e.textContent = t; e.classList.remove('sw'); e.offsetWidth; e.classList.add('sw'); }
    function set(i) { at = i; sc.dataset.s = i; b.forEach(function (x, k) { x.setAttribute('aria-pressed', k === i); }); swap(n, b[i].dataset.n); swap(l, b[i].dataset.l); told.forEach(function (f) { f(i); }); var c = b[i].parentNode; if (c.scrollWidth > c.clientWidth) c.scrollTo({ left: b[i].offsetLeft - c.clientWidth / 2 + b[i].offsetWidth / 2, behavior: calm ? 'auto' : 'smooth' }); }
    sc.told = function (f) { told.push(f); f(at); }; b.forEach(function (x, i) { x.addEventListener('click', function () { clearInterval(timer); seen = true; timer = 0; set(i); }); });
    if (calm) return; var gap = b.length > 6 ? 1900 : 3400;
    new IntersectionObserver(function (e) { clearInterval(timer); if (e[0].isIntersecting && !seen) timer = setInterval(function () { if (!D.hush) set((at + 1) % b.length); }, gap); }, { threshold: .35 }).observe(sc);
  });
  function sheet(c) { var x = c.getContext('2d'), r = Math.min(2, devicePixelRatio || 1); c.width = c.offsetWidth * r; c.height = c.offsetHeight * r; x.setTransform(r, 0, 0, r, 0, 0); return { x: x, w: c.offsetWidth, h: c.offsetHeight }; }

  // One dot, ten clicks. Lit dots spread from the lower left.
  (function () {
    var sc = $('.dots'); if (!sc) return; var c = $('canvas', sc), N = 1040, V = [51, 1040, 710, 937], g, P = [], now = V[0], from = 0, run = 0;
    function fit() { g = sheet(c); var s = Math.sqrt(g.w * g.h / N), k = Math.floor(g.w / s), rows; while (Math.ceil(N / k) * g.w / k > g.h) k++; rows = Math.ceil(N / k); s = g.w / k; P = []; for (var i = 0; i < N; i++) { var X = i % k, Y = rows - 1 - (i / k | 0), h = Math.sin(i * 127.1) * 43758.5453; h -= Math.floor(h); P.push({ x: (X + .5) * s, y: g.h - (rows - Y - .5) * s, o: X / k + (rows - Y) / rows * .55 + h * .5, r: s * .29 }); } P.sort(function (a, b) { return a.o - b.o; }); draw(); }
    function draw() { var x = g.x; x.clearRect(0, 0, g.w, g.h); for (var i = 0; i < N; i++) { var p = P[i], q = clamp((now - i) / 26 + (now >= N ? 1 : 0)); x.beginPath(); x.arc(p.x, p.y, p.r * (.5 + .5 * q), 0, 7); x.fillStyle = q > .02 ? 'rgba(' + [255 - 9 * q, 117 - 8 * q, 31 - 9 * q].map(Math.round) + ',' + (.25 + .75 * q) + ')' : 'rgba(122,60,20,.2)'; x.fill(); } }
    fit(); addEventListener('resize', fit); sc.told(function (i) { var a = now, b = V[i], me = ++run; D.play(1700, function (p) { if (me !== run) return; now = a + (b - a) * soft(p); draw(); }); });
  })();

  // One reel, passed on.
  (function () {
    var sc = $('.pass'); if (!sc) return; var c = $('canvas', sc), re = $('.reel', sc), g, cx, cy, P = [], t0 = -1, on = false;
    function fit() { g = sheet(c); var a = re.getBoundingClientRect(), b = c.getBoundingClientRect(); cx = a.left + a.width / 2 - b.left; cy = a.top + a.height / 2 - b.top; P = []; var ry = Math.max(g.h - cy, cy) * .98, rx = g.w * .49, r0 = a.width * .82; var hb = $('.hd', sc).getBoundingClientRect(), hw = $('.cpt', sc).getBoundingClientRect().right - b.left + 16, hy = hb.bottom - b.top + 12; for (var i = 0; i < 156; i++) { var th = i * 2.39996, k = Math.sqrt((i + 6) / 162); while (cx + Math.cos(th) * (r0 + (rx - r0) * k) < hw && cy + Math.sin(th) * (r0 * 1.15 + (ry - r0) * k) < hy) th += 2.4; P.push([cx + Math.cos(th) * (r0 + (rx - r0) * k), cy + Math.sin(th) * (r0 * 1.15 + (ry - r0) * k), k, i]); } }
    function draw(ms) { var x = g.x, e = calm ? 9 : t0 < 0 ? 0 : (ms - t0) / 1000; x.clearRect(0, 0, g.w, g.h); P.forEach(function (p) { var q = D.out((e - p[2] * 1.5) / 1.5); if (q <= 0) return; var w = calm ? 0 : Math.sin(ms / 1700 + p[3]) * 3, X = cx + (p[0] - cx) * q, Y = cy + (p[1] - cy) * q + w, hot = p[3] % 5 === 0; x.strokeStyle = 'rgba(176,70,0,' + .13 * q + ')'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx, cy); x.lineTo(X, Y); x.stroke(); x.beginPath(); x.arc(X, Y, (3.2 + (p[3] % 3) * 1.1) * q, 0, 7); x.fillStyle = hot ? '#ff751f' : '#f9b88d'; x.fill(); }); }
    fit(); addEventListener('resize', function () { fit(); draw(performance.now()); }); if (calm) return draw(0);
    new IntersectionObserver(function (e) { on = e[0].isIntersecting; if (on && t0 < 0) t0 = performance.now() + 900; }, { threshold: .3 }).observe(sc); re.addEventListener('click', function () { t0 = performance.now(); });
    requestAnimationFrame(function f(n) { if (on && !D.hush) draw(n); requestAnimationFrame(f); });
  })();

  // The form that pushes back. It shows the "No" path once by itself.
  (function () {
    var f = $('.frm'); if (!f) return; var form = $('form', f), mine = false, card = all('.q.r', f);
    function go(v, focus) { f.dataset.f = v; card.forEach(function (c, i) { c.setAttribute('aria-hidden', v !== i + 1); }); if (focus) setTimeout(function () { (v ? $('.again', card[v - 1]) : $('input:checked', f)).focus({ preventScroll: true }); }, 60); }
    form.addEventListener('submit', function (e) { e.preventDefault(); mine = true; go(+$('input:checked', f).value, true); }); all('.again', f).forEach(function (b) { b.addEventListener('click', function () { mine = true; $('input', f).checked = true; go(0, true); }); }); f.addEventListener('pointerdown', function () { mine = true; });
    if (!calm) D.once(f, function () { setTimeout(function () { if (mine) return; go(1); setTimeout(function () { if (!mine) go(0); }, 3200); }, 2600); }, .5);
  })();

  // The drawing: a column goes back to lines under the pointer, then fills in again.
  all('.sheet').forEach(function (s) {
    if (calm) return; var c = all('i', s), last = -1, T = []; setTimeout(function () { s.classList.add('set'); }, 5200);
    function at(e) { var b = s.getBoundingClientRect(), k = Math.min(c.length - 1, Math.max(0, (e.clientX - b.left) / b.width * c.length | 0)); if (k === last || !s.classList.contains('set')) return; last = k; clearTimeout(T[k]); c[k].classList.add('up'); T[k] = setTimeout(function () { c[k].classList.remove('up'); }, 1100); }
    s.addEventListener('pointermove', at); s.addEventListener('pointerdown', function (e) { last = -1; at(e); }); s.addEventListener('pointerleave', function () { last = -1; });
  });
  (function () { var b = $('.sync .bd'); if (!b) return; function f() { b.style.setProperty('--dy', b.offsetHeight / 2 + 6 + 'px'); } new ResizeObserver(f).observe(b); })();

  // Reading: index and progress.
  var story = $('.es2'), heads = $('.ix ol') ? all('h2[id]', story) : [], ix = $('.ix ol') || document.createElement('ol'), li = all('li', ix), bar = $('.read'), days = all('.days i'), at = -2;
  function read() {
    var b = story.getBoundingClientRect(), p = clamp((innerHeight * .6 - b.top) / b.height), i = -1; bar.style.setProperty('--r', p.toFixed(4)); bar.style.setProperty('--ro', b.bottom < innerHeight * .3 || b.top > innerHeight ? 0 : 1);
    heads.forEach(function (h, k) { if (h.getBoundingClientRect().top < innerHeight * .42) i = k; }); if (i !== at) { at = i; li.forEach(function (l, k) { l.classList.toggle('on', k === i); if (k === i) l.firstChild.setAttribute('aria-current', 'true'); else l.firstChild.removeAttribute('aria-current'); }); ix.style.setProperty('--h', i < 0 ? 0 : li[i].offsetHeight); if (i >= 0) ix.style.setProperty('--y', li[i].offsetTop); }
    if (days.length && !calm) { var d = days[0].parentNode.getBoundingClientRect(), q = clamp((innerHeight * .88 - d.top) / (innerHeight * .52)); days.forEach(function (e, k) { e.style.setProperty('--k', clamp(q * (days.length + 10) / 10 - k / 10).toFixed(2)); }); }
  }
  var o = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); o.unobserve(e.target); } }); }, { rootMargin: '0px 0px -22% 0px' }); all('.take li,.ph3 li').forEach(function (l) { o.observe(l); });
  if (story) D.follow(read); else D.follow(function () { });
})();
