// opus.js: the Opus Momentum page's own scenes. Shared behaviour is in site.js.
(function () {
  'use strict';
  var D = window.Draft, $ = D.$, all = D.all, calm = D.calm, clamp = D.clamp, soft = D.soft, out = D.out;
  D.light($('.air'), .3, 61); D.light($('.check .lt'), .8, 33); D.start();

  // Rings: one for every month since December 2024, each a little wider than the last.
  (function () {
    var box = $('.rings'), c = $('canvas', box), g = c.getContext('2d'), say = $('.ring-say>div'), NOTES = JSON.parse($('#notes').textContent), M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var small, now = new Date(), N = Math.max(25, (now.getFullYear() - 2024) * 12 + now.getMonth() - 11 + 1), W, H, R, K, cx, cy, born = 0, seen = true, last = 0, t = 0, cur = -1, glow = [], hover = -1, held = 0, keys = Object.keys(NOTES).map(Number).filter(function (k) { return k < N; }), at = -1, U;
    for (var i = 0; i < N; i++) glow.push(0);
    function size() { W = c.offsetWidth; H = c.offsetHeight; K = Math.min(2, devicePixelRatio || 1); c.width = W * K; c.height = H * K; small = W < 861; R = small ? Math.min(W * .62, H * .97) : Math.min(W * .46, H * .98); cx = W / 2; cy = H + (small ? 0 : R * .05); draw(performance.now()); }
    function rad(m) { var q = 1.032; return R * (.05 + .95 * (Math.pow(q, m + 1) - 1) / (Math.pow(q, N) - 1)); }
    function wob(a, r) { return r * (1 + .018 * Math.sin(a * 3 + r * .006 + t * .16) + .012 * Math.sin(a * 5 - r * .011 - t * .11) + .006 * Math.sin(a * 9 + r * .03 + t * .07)); }
    function ring(r, from, to) { g.beginPath(); var n = Math.max(24, r / 6 | 0); for (var i = 0; i <= n; i++) { var a = Math.PI * (1 - .03 + 1.06 * (from + (to - from) * i / n)) , q = wob(a, r); g[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * q, cy + Math.sin(a) * q); } g.stroke(); }
    function draw(n) {
      g.setTransform(K, 0, 0, K, 0, 0); g.clearRect(0, 0, W, H); var e = calm ? 99 : (n - born) / 1000;
      for (var m = 0; m < N; m++) {
        var p = out((e - m * .075) / 1.5); if (p <= 0) break; var r = rad(m), prev = m ? rad(m - 1) : 0, d = .5 * p, k = glow[m];
        g.lineWidth = .8; g.strokeStyle = 'rgba(150,118,94,.2)'; for (var w = 1; w < 4; w++) ring(prev + (r - prev) * w / 4, .5 - d, .5 + d);
        g.lineWidth = 1.1 + k * 1.9; g.strokeStyle = 'rgba(' + [120 + 135 * k | 0, 92 + 25 * k | 0, 72 - 41 * k | 0, (.34 + .3 * m / N + .4 * k).toFixed(2)].join() + ')'; ring(r, .5 - d, .5 + d);
        if (k > .02) { var a = Math.PI * (small ? 1.5 + Math.sin(m * 1.9) * .17 : 1.27), q = wob(a, r), x = cx + Math.cos(a) * q, y = cy + Math.sin(a) * q; g.fillStyle = '#ff751f'; g.globalAlpha = k; if (!small) { var lx = 48, ly = H * .27 - 14; g.strokeStyle = '#ff751f'; g.lineWidth = 1; g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + (x - lx) * .5, ly); g.lineTo(x, y); g.stroke(); } g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.globalAlpha = k * .18; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); g.globalAlpha = 1; }
      }
    }
    function tell(m) { if (m === cur) return; cur = m; clearTimeout(U); say.classList.add('off'); U = setTimeout(function () { var k = (11 + m) % 12, y = 2024 + Math.floor((11 + m) / 12); say.innerHTML = '<b>' + M[k] + ' ' + y + '</b><span>' + (NOTES[m] || 'Month ' + (m + 1)) + '</span>'; say.classList.remove('off'); }, calm ? 0 : 260); }
    function next() { at = (at + 1) % keys.length; tell(keys[at]); }
    c.addEventListener('pointermove', function (e) { var b = c.getBoundingClientRect(), x = e.clientX - b.left - cx, y = e.clientY - b.top - cy, r = Math.sqrt(x * x + y * y), m = -1, best = 1e9; if (r > R * 1.06) return; for (var i = 0; i < N; i++) { var d = Math.abs(rad(i) - r); if (d < best) { best = d; m = i; } } held = Date.now() + 5000; tell(m); if (calm) { glow = glow.map(function (v, i) { return i === m ? 1 : 0; }); draw(0); } });
    addEventListener('resize', size); size(); new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen && !born) born = performance.now(); }).observe(box);
    if (calm) { tell(0); glow[0] = 1; draw(0); return; }
    setTimeout(function () { next(); setInterval(function () { if (seen && !D.hush && !document.hidden && Date.now() > held) next(); }, 3800); }, 900);
    requestAnimationFrame(function f(n) { if (n - last > 30) { var dt = Math.min(.05, (n - last) / 1000); last = n; if (seen && !document.hidden) { if (!D.hush) t += dt; glow.forEach(function (v, i) { glow[i] = v + ((i === cur ? 1 : 0) - v) * Math.min(1, dt * 5); }); draw(n); } } requestAnimationFrame(f); });
  })();

  // Diagrams play as they arrive, and again on hover.
  all('.play').forEach(function (e) { function go() { e.classList.remove('go'); e.getBoundingClientRect(); requestAnimationFrame(function () { requestAnimationFrame(function () { e.classList.add('go'); }); }); } if (calm) return e.classList.add('go'); D.once(e, function () { setTimeout(go, 300); var busy = 0; e.closest('.cell').addEventListener('pointerenter', function (v) { if (v.pointerType === 'mouse' && Date.now() > busy) { busy = Date.now() + 3000; go(); } }); }, .4); });

  // The house: one light at a time.
  var house = $('.house'), cut = $('.cut'), rm = all('.rm', cut), li = all('.rooms>li'), k0 = -1;
  function lamps() {
    if (calm) return; var b = house.getBoundingClientRect(), H = innerHeight; if (b.top > H || b.bottom < 0) return; var p = (nav() - b.top) / (b.height - H), k = Math.min(li.length - 1, Math.max(0, Math.floor(p * 5.6))), end = p > .93; if (b.top > H * .45) k = -1;
    cut.classList.toggle('lit5', end); if (k === k0) return; k0 = k; cut.style.setProperty('--l', k + 1);
    li.forEach(function (e, i) { e.classList.toggle('on', i === Math.max(0, k)); e.style.setProperty('--s', i < k ? -1 : 1); }); rm.forEach(function (r) { var i = +r.dataset.n; r.classList.toggle('lit', i <= k); r.classList.toggle('now', i === k); });
  }
  function nav() { return D.nav.offsetHeight; }
  rm.forEach(function (r) { r.style.cursor = 'pointer'; r.addEventListener('click', function () { if (calm) return; var b = house.getBoundingClientRect(); scrollTo({ top: scrollY + b.top - nav() + (b.height - innerHeight) * (+r.dataset.n + .5) / 5.6, behavior: 'smooth' }); }); });

  // For, and not for.
  var o = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); o.unobserve(e.target); } }); }, { rootMargin: '0px 0px -22% 0px' }); all('.sides li').forEach(function (l) { o.observe(l); });

  // Fit check: five questions, one at a time. Same scoring as the live page; nothing leaves the browser.
  (function () {
    var box = $('.check'), data = JSON.parse($('#fit').textContent), qa = $('.qa'), step = $('.qa header span'), back = $('.qa header button'), slot = $('.qa .slot2'), rings = all('.grow circle'), ans = [], n = 0; box.hidden = false;
    function paint() { rings.forEach(function (r, i) { r.setAttribute('class', ans[i] === undefined ? '' : 'y' + ans[i]); }); }
    function show(focus) {
      var d = data.q[n], b = document.createElement('div'); b.className = 'body'; back.hidden = !n; back.textContent = 'Back'; step.textContent = 'Question ' + (n + 1) + ' of 5'; b.innerHTML = '<h4 tabindex="-1">' + d[0] + '</h4><div class="opts"></div>';
      d[1].forEach(function (t, i) { var v = 2 - i, x = document.createElement('button'); x.type = 'button'; x.textContent = t; if (ans[n] === v) x.className = 'on'; x.addEventListener('click', function () { ans[n] = v; paint(); all('button', b).forEach(function (y) { y.classList.toggle('on', y === x); y.disabled = true; }); setTimeout(function () { n++; n < 5 ? show(true) : result(); }, calm ? 0 : 420); }); $('.opts', b).appendChild(x); });
      slot.replaceChildren(b); if (focus) $('h4', b).focus({ preventScroll: true });
    }
    function result() {
      var s = ans.reduce(function (a, v) { return a + v; }, 0), r = ans[0] === 0 || ans[4] === 0 || s <= 4 ? 'notfit' : s >= 9 && ans.every(function (v) { return v >= 1; }) ? 'strong' : 'foundation', b = document.createElement('div');
      b.className = 'body'; b.innerHTML = '<h4 tabindex="-1">' + $('#r-' + r).innerHTML.replace('<!--/-->', '</h4>'); slot.replaceChildren(b); step.textContent = 'Your result'; back.hidden = false; back.textContent = 'Start again'; $('h4', b).focus({ preventScroll: true });
      if (typeof window.gtag === 'function') window.gtag('event', 'fit_check_complete', { fit_result: r, fit_score: s });
    }
    back.addEventListener('click', function () { if (n > 4) { n = 0; ans = []; } else { n--; ans.length = n + 1; } paint(); show(true); });
    show();
  })();

  $('.hush').addEventListener('click', function () { document.documentElement.classList.toggle('still', D.hush); });
  var creed = $('.creed blockquote'); if (!calm) D.words(creed);
  D.follow(function () { lamps(); if (!calm) { var b = creed.getBoundingClientRect(); D.fill(creed, (innerHeight * .86 - b.top) / (b.height + innerHeight * .2)); } });
})();
