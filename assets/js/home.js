// home.js: the home page's own scenes. Shared behaviour is in site.js.
(function () {
  'use strict';
  var D = window.Draft, $ = D.$, all = D.all, calm = D.calm, clamp = D.clamp, soft = D.soft, out = D.out, play = D.play, once = D.once, light = D.light, words = D.words, fill = D.fill, slot = D.slot, ready = D.ready, root = document.documentElement;
  light($('.air'), .34, 40); light($('.por canvas'), 1, 72);

  // The headline: one word gives way to the next. The page opens on the same sentence.
  var WORDS = ['Momentum', 'Curiosity', 'Patience', 'Honesty', 'Craft'];
  var h1 = $('.hero .h1');
  var turn = calm ? null : slot($('.w', h1), 'Momentum'); // split first, so both sentences are built from the same letters
  function open() {
    var veil = $('.veil');
    if (!root.classList.contains('boot')) { cycle(); return Promise.resolve(); }
    return new Promise(function (done) {
      var o = false, skip = false;
      // Letters are measured, not boxes: the two boxes have different widths.
      function leave() {
        if (o) return; o = true; var v = $('.h1', veil), w = $('.slot', v); w.style.transition = 'none'; w.style.width = '';
        if (!(window.CSS && CSS.supports('scrollbar-gutter', 'stable'))) root.style.overflow = 'visible'; // scrollbar back before measuring
        var a = $('.slot>span:last-child', v).getBoundingClientRect(), b = $('.slot>span', h1).getBoundingClientRect(); $('u', veil).style.opacity = 0;
        var fly = v.animate([{ transform: 'none' }, { transform: 'translate(' + (b.left - a.left) + 'px,' + (b.top - a.top) + 'px)' }], { duration: 1050, easing: 'cubic-bezier(.6,0,.15,1)', fill: 'forwards' });
        veil.style.animation = 'none'; veil.animate([{ backgroundColor: '#fff' }, { backgroundColor: '#fff', offset: .35 }, { backgroundColor: '#fff0' }], { duration: 1250, fill: 'forwards' });
        fly.onfinish = function () { root.classList.remove('boot'); root.style.overflow = ''; try { sessionStorage.setItem('seen', 1); } catch (e) { } cycle(); done(); };
      }
      ready.then(function () {
        var set = slot($('.w', veil), 'Curiosity'), u = $('u', veil), seq = ['Patience', 'Craft', 'Momentum'];
        requestAnimationFrame(function () { play(3000, function (p) { u.style.setProperty('--v', soft(p)); }); });
        seq.forEach(function (w, i) { setTimeout(function () { if (!o && !skip) set(w); }, 700 + i * 780); });
        setTimeout(leave, 3350); veil.addEventListener('click', function () { skip = true; if ($('.slot>span:last-child', veil).textContent !== 'Momentum') set('Momentum'); setTimeout(leave, 1000); }, { once: true });
      });
    });
  }
  function cycle() {
    if (calm) return; var set = turn, i = 0, seen = true;
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe(h1);
    (function next() {
      setTimeout(function () {
        if (seen && !D.hush && !document.hidden) { i = (i + 1) % WORDS.length; set(WORDS[i]); }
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
  stage('.nine:not(.three)', 2400, tally('#n2', 0, 1.6, 1900, function (v) { return v.toFixed(1) + ' crore'; }));
  stage('.three', 2400, tally('#n4', 23.5, 14.49, 1900, function (v) { return 'AED ' + v.toFixed(2); }));
  stage('.rank', 3000, tally('#n5', 26.1, 8.8, 2600, function (v) { return v.toFixed(1); }));
  (function () {
    var c = $('.reels canvas'); if (!c) return; var g = c.getContext('2d'), N = 260, C = 26, W = 28, H = 34; c.width = C * W; c.height = 10 * H;
    function draw(v) { g.clearRect(0, 0, c.width, c.height); for (var i = 0; i < N; i++) { var a = clamp((v - i) / 26); g.fillStyle = a <= 0 ? '#e6dfd7' : 'rgb(' + [255, 117 + 62 * a | 0, 31 + 99 * a | 0].join() + ')'; g.beginPath(); g.roundRect(i % C * W + 3, (i / C | 0) * H + 3, W - 6, H - 6, 4); g.fill(); } }
    draw(0); var t = tally('#n3', 0, 3.89, 3000, function (v) { return v.toFixed(2) + 'M'; });
    stage('.reels', 3400, function (still) { if (still) draw(400); else play(3200, function (p) { draw(290 * soft(p)); }); t(still); });
  })();

  var lead = $('.lead-q blockquote'); if (!calm) words(lead);

  // Everything that follows the scroll
  var por = $('.por'), way = $('.way ol'), steps = all('.way li');
  function move() {
    if (calm) { steps.forEach(function (s) { s.classList.add('on'); }); } if (calm) return; var H = innerHeight, b = por.getBoundingClientRect();
    if (b.bottom > 0) por.style.setProperty('--p', clamp(-b.top / b.height + .3).toFixed(3));
    b = lead.getBoundingClientRect(); fill(lead, (H * .86 - b.top) / (b.height + H * .22));
    b = way.getBoundingClientRect(); var y = H * .66 - b.top; way.style.setProperty('--f', clamp(y / b.height).toFixed(4)); steps.forEach(function (s) { s.classList.toggle('on', s.offsetTop + 12 < y); });
  }
  D.follow(move);

})();
