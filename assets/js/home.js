// home.js: the home page's own scenes. Shared behaviour is in site.js.
(function () {
  'use strict';
  var D = window.Draft, $ = D.$, all = D.all, calm = D.calm, clamp = D.clamp, soft = D.soft, out = D.out, play = D.play, once = D.once, light = D.light, words = D.words, fill = D.fill, slot = D.slot, ready = D.ready, nav = D.nav, root = document.documentElement;
  light($('.air'), .34, 40); light($('.por canvas'), 1, 72); light($('.stagebg canvas'), 1, 54);

  // The headline: one word gives way to the next. The page opens on the same sentence.
  var WORDS = [['Momentum', 'Ten years in, and still at it.'], ['Curiosity', 'A computer by Class 5, taken apart and put back together.'], ['Patience', 'Fifteen months of SEO, and not one paid backlink.'], ['Honesty', '138 leads, and not a single discount.'], ['Craft', 'Eighteen pages, and every one of them scores 100.']];
  var h1 = $('.hero .h1');
  function open() {
    var veil = $('.veil');
    if (!root.classList.contains('boot')) { cycle(); return Promise.resolve(); }
    return new Promise(function (done) {
      var o = false;
      function leave() {
        if (o) return; o = true; var v = $('.h1', veil), a = v.getBoundingClientRect(), b = h1.getBoundingClientRect(); $('u', veil).style.opacity = 0;
        v.animate([{ transform: 'none' }, { transform: 'translate(' + (b.left - a.left) + 'px,' + (b.top - a.top) + 'px)' }], { duration: 1050, easing: 'cubic-bezier(.6,0,.15,1)', fill: 'forwards' });
        veil.style.animation = 'none'; veil.animate([{ backgroundColor: '#fff' }, { backgroundColor: '#fff', offset: .35 }, { backgroundColor: '#fff0' }], { duration: 1250, fill: 'forwards' });
        setTimeout(function () { root.classList.remove('boot'); try { sessionStorage.setItem('seen', 1); } catch (e) { } cycle(); done(); }, 1060);
      }
      ready.then(function () {
        var set = slot($('.w', veil), 'Curiosity'), u = $('u', veil), seq = ['Patience', 'Craft', 'Momentum'];
        requestAnimationFrame(function () { play(3000, function (p) { u.style.setProperty('--v', soft(p)); }); });
        seq.forEach(function (w, i) { setTimeout(function () { if (!o) set(w); }, 700 + i * 780); });
        setTimeout(leave, 3350); veil.addEventListener('click', function () { set('Momentum'); setTimeout(leave, 900); }, { once: true });
      });
    });
  }
  function cycle() {
    if (calm) return; var el = $('.w', h1), note = $('.note'), set = slot(el, 'Momentum'), i = 0, seen = true;
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe(h1);
    (function next() {
      setTimeout(function () {
        if (seen && !D.hush && !document.hidden) { i = (i + 1) % WORDS.length; set(WORDS[i][0]); note.classList.add('off'); setTimeout(function () { note.textContent = WORDS[i][1]; note.classList.remove('off'); }, 520); }
        next();
      }, i ? 3400 : 5200);
    })();
  }

  D.start(open());

  // Clients: one logo gives way to another every few seconds.
  (function () {
    var im = all('.cl img'), next = 7, slot = 0, order = [2, 5, 0, 3, 1, 4], seen = false; if (calm) return;
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe($('.cl'));
    setInterval(function () {
      if (!seen || D.hush || document.hidden) return;
      var el = im[order[slot++ % 6]], src = '/assets/img/clients/client-' + ('0' + next).slice(-2) + '.webp', p = new Image(); next = next % 43 + 1;
      while (im.some(function (i) { return i.src.indexOf('client-' + ('0' + next).slice(-2)) > 0; })) next = next % 43 + 1;
      p.onload = function () { el.classList.add('off'); setTimeout(function () { el.src = src; el.classList.remove('off'); }, 1000); }; p.src = src;
    }, 2600);
  })();

  // Case study visuals play once as they arrive, and again when you come back to them.
  function stage(sel, ms, run) {
    var el = $(sel); if (!el) return; if (calm) { el.classList.add('go'); return run && run(true); }
    var busy = false; function go() { if (busy) return; busy = true; el.classList.remove('go'); el.offsetWidth; requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('go'); }); }); if (run) run(); setTimeout(function () { busy = false; }, ms); }
    once(el, function () { setTimeout(go, 350); el.closest('.cell').addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') go(); }); }, .4);
  }
  function tally(sel, a, b, ms, fmt) { return function (still) { var e = $(sel); if (still) { e.textContent = fmt(b); return; } play(ms, function (p) { e.textContent = fmt(a + (b - a) * soft(p)); }); }; }
  var whole = function (v) { return Math.round(v).toLocaleString('en-US'); };
  stage('.trend', 3200, tally('#n1', 511, 9370, 2500, whole));
  stage('.nine', 2400, tally('#n2', 0, 1.6, 1900, function (v) { return v.toFixed(1) + ' crore'; }));
  stage('.reg', 3400);
  (function () {
    var c = $('.reels canvas'); if (!c) return; var g = c.getContext('2d'), N = 260, C = 26, W = 28, H = 34; c.width = C * W; c.height = 10 * H;
    function draw(v) { g.clearRect(0, 0, c.width, c.height); for (var i = 0; i < N; i++) { var a = clamp((v - i) / 26); g.fillStyle = a <= 0 ? '#e6dfd7' : 'rgb(' + [255, 117 + 62 * a | 0, 31 + 99 * a | 0].join() + ')'; g.beginPath(); g.roundRect(i % C * W + 3, (i / C | 0) * H + 3, W - 6, H - 6, 4); g.fill(); } }
    draw(0); var t = tally('#n3', 0, 3.89, 3000, function (v) { return v.toFixed(2) + 'M'; });
    stage('.reels', 3400, function (still) { if (still) draw(400); else play(3200, function (p) { draw(290 * soft(p)); }); t(still); });
  })();

  // Loose words gather into a sentence, and the sentence opens into the room.
  var ga = $('.gather'), gw = $('.wrap', ga), gf = $('figure', ga), gh = $('h2', ga), hole = $('.ph', ga), aft = $('.aft', ga), gs = all('h2 span', ga), R = null;
  var AT = [[-.3, -.32, -9], [.1, -.38, 7], [.34, -.2, -6], [-.38, .1, 8], [.3, .3, -8], [-.12, .36, 6], [.4, .08, 9], [-.24, -.12, -5], [.02, .28, 7], [-.36, .34, -7]];
  function measure() { if (calm) return; var a = gw.getBoundingClientRect(), b = hole.getBoundingClientRect(), t = gh.style.transform; gh.style.transform = 'none'; b = hole.getBoundingClientRect(); gh.style.transform = t; var pad = parseFloat(getComputedStyle(gw).paddingLeft), top = nav.offsetHeight + 26; R = { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height, X: pad, Y: top, W: gw.offsetWidth - pad * 2, H: gw.offsetHeight - top - aft.offsetHeight - Math.max(60, innerHeight * .1) }; var most = R.W * (R.W < 560 ? 1.12 : .72); if (R.H > most) { R.Y += (R.H - most) * .5; R.H = most; } }
  function gather() {
    if (!R) return; var b = ga.getBoundingClientRect(), H = innerHeight; if (b.bottom < 0 || b.top > H) return;
    var p = (H * .55 - b.top) / (b.height - H * .45), W = Math.min(gw.offsetWidth, 1320);
    gs.forEach(function (w, i) { var a = AT[i % AT.length], q = soft((p - .04 - i * .012) / .34), r = 1 - q; w.style.transform = 'translate(' + (a[0] * W * r * (W < 700 ? .6 : .8)).toFixed(1) + 'px,' + (a[1] * H * r).toFixed(1) + 'px) rotate(' + (a[2] * r).toFixed(2) + 'deg)'; w.style.color = 'color-mix(in srgb,#14110f ' + (q * 100).toFixed(0) + '%,#d6cec6)'; });
    var o = soft((p - .3) / .1), g = soft((p - .52) / .3), m = function (a, z) { return a + (z - a) * g; };
    gh.style.opacity = 1 - clamp(g * 2.6); gh.style.transform = 'scale(' + (1 + g * .22).toFixed(3) + ')';
    gf.style.cssText = 'opacity:' + o.toFixed(3) + ';width:' + m(R.w, R.W).toFixed(1) + 'px;height:' + m(R.h, R.H).toFixed(1) + 'px;border-radius:' + m(10, 26).toFixed(1) + 'px;transform:translate(' + m(R.x, R.X).toFixed(1) + 'px,' + m(R.y, R.Y).toFixed(1) + 'px) scale(' + (.7 + .3 * o).toFixed(3) + ')';
    aft.style.opacity = clamp((p - .76) / .08); fill(aft, (p - .77) / .16);
  }
  var lead = $('.lead-q blockquote'); if (!calm) { words(aft); words(lead); }

  // How it goes: the text holds still, the scene beside it changes.
  var walk = $('.walk'), sl = all('.steps li:not(.stagebg)'), rail = (function () { var r = document.createElement('li'); r.className = 'rail'; r.setAttribute('aria-hidden', 'true'); sl.forEach(function () { r.appendChild(document.createElement('i')); }); if (!calm) $('.steps').appendChild(r); return all('i', r); })(), now = -1, bgp = $('.stagebg');
  function tread() {
    if (calm) return; var b = walk.getBoundingClientRect(), H = innerHeight, n = sl.length, p = clamp(-b.top / (b.height - H)) * n, k = Math.min(n - 1, p | 0);
    if (k !== now) { now = k; sl.forEach(function (e, i) { e.classList.toggle('on', i === k); e.style.setProperty('--s', i < k ? -1 : 1); }); }
    rail.forEach(function (e, i) { e.classList.toggle('on', i === k); e.style.setProperty('--f', clamp(p - i).toFixed(3)); });
  }
  function seat() { if (calm || innerWidth <= 860) { bgp.style.cssText = ''; return; } bgp.style.width = $('.scene').offsetWidth + 'px'; }

  // Everything that follows the scroll
  var por = $('.por'), way = $('.way ol'), steps = all('.way li');
  function move() {
    if (calm) { steps.forEach(function (s) { s.classList.add('on'); }); } if (calm) return; var H = innerHeight, b = por.getBoundingClientRect();
    if (b.bottom > 0) por.style.setProperty('--p', clamp(-b.top / b.height + .3).toFixed(3));
    gather(); tread(); b = lead.getBoundingClientRect(); fill(lead, (H * .86 - b.top) / (b.height + H * .22));
    b = way.getBoundingClientRect(); var y = H * .66 - b.top; way.style.setProperty('--f', clamp(y / b.height).toFixed(4)); steps.forEach(function (s) { s.classList.toggle('on', s.offsetTop + 12 < y); });
  }
  function fit() { measure(); seat(); move(); }
  D.follow(move, fit);

})();
