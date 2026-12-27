// writing.js: the Writing page's own scenes. Shared behaviour is in site.js.
(function () {
  'use strict';
  var D = window.Draft, $ = D.$, all = D.all, calm = D.calm; D.light($('.air'), .34, 12); D.light($('.li canvas'), .9, 47); D.start();
  var I = JSON.parse($('#issues').textContent), arrow = $('#arr').innerHTML;
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function seenBy(el, o) { o.on = false; new IntersectionObserver(function (e) { o.on = e[0].isIntersecting; }).observe(el); return o; }

  // The desk: his own opening lines, written again at the speed a person types.
  (function () {
    var box = $('.desk'), O = JSON.parse($('#openers').textContent), n = 0, v = seenBy(box, {}), from = $('.from'), cur = $('.sheet2.live');
    function link(o) { from.innerHTML = '<a class="more" href="' + o.u + '">' + esc(o.t) + ' ' + arrow + '</a>'; }
    if (calm) return;
    function wait(ms, f) { setTimeout(function g() { v.on && !D.hush && !document.hidden ? f() : setTimeout(g, 400); }, ms); }
    function type(o, done) {
      var p = $('.typed', cur), i = 0; p.classList.remove('rest'); p.textContent = '';
      (function step() { i++; p.textContent = o.x.slice(0, i); if (i >= o.x.length) { p.classList.add('rest'); return done(); } var c = o.x[i - 1], d = 24 + Math.random() * 34; if (/[.?!…]/.test(c)) d = 420; else if (/[,:]/.test(c)) d = 210; else if (c === '\n') d = 300; else if (c === ' ' && Math.random() < .09) d = 190; wait(d, step); })();
    }
    function turn() {
      var o = O[n]; from.classList.add('off'); type(o, function () { link(o); from.classList.remove('off'); wait(3600, function () {
        n = (n + 1) % O.length; var next = document.createElement('div'); next.className = 'sheet2 b1'; next.innerHTML = '<header><span>Issue ' + O[n].n + '</span><span>' + O[n].d + '</span></header><p class="typed"></p>'; box.insertBefore(next, cur.nextSibling); next.offsetWidth; var old = cur; old.classList.add('away'); from.classList.add('off'); next.className = 'sheet2'; cur = next; setTimeout(function () { old.remove(); }, 1100); wait(900, turn);
      }); });
    }
    $('.typed', cur).removeAttribute('data-t'); from.classList.add('off'); setTimeout(turn, 900);
  })();

  // Columns and list point at each other.
  var cols = $('.cols'), C = all('.cols a'), L = all('.iss li'), say = $('.gapsay>div'), at = -1, T, held = 0;
  function pick(i, soft) { if (i === at) return; at = i; C.forEach(function (c, k) { c.classList.toggle('on', k === i); }); cols.classList.toggle('pick', i >= 0); clearTimeout(T); say.classList.add('off'); T = setTimeout(function () { say.innerHTML = '<b>' + esc(I[i].t) + '</b><span>' + I[i].d + ', ' + I[i].w + ' words</span>'; say.classList.remove('off'); }, calm ? 0 : 200); }
  C.forEach(function (c, i) { c.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { held = Date.now() + 5000; pick(i); } }); c.addEventListener('focus', function () { held = Date.now() + 5000; pick(i); }); c.addEventListener('click', function (e) { if (matchMedia('(hover:none)').matches && at !== i) { e.preventDefault(); held = Date.now() + 9000; pick(i); } }); });
  L.forEach(function (l, i) { l.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { held = Date.now() + 5000; pick(i); } }); });
  if (calm) { cols.classList.add('go'); pick(0); } else D.once(cols, function () { cols.classList.add('go'); var v = seenBy(cols, {}); setTimeout(function () { if (at < 0) pick(0); setInterval(function () { if (!v.on || D.hush || document.hidden || Date.now() < held) return; var i = at; do { i = (i + 1) % C.length; } while (C[i].classList.contains('dimmed')); pick(i); }, 3200); }, 2200); }, .25);

  var pills = all('.pills button'), told = $('[data-told]');
  pills.forEach(function (b) { b.addEventListener('click', function () {
    var was = L.map(function (r) { return r.hidden ? null : r.getBoundingClientRect().top; }), t = b.dataset.f, n = 0, first = -1; pills.forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    L.forEach(function (r, i) { r.hidden = !!t && r.dataset.tags.split(' ').indexOf(t) < 0; C[i].classList.toggle('dimmed', r.hidden); if (!r.hidden) { n++; if (first < 0) first = i; } }); pick(first); told.textContent = n + ' issues shown'; if (calm) return;
    L.forEach(function (r, i) { if (r.hidden) return; var y = r.getBoundingClientRect().top; r.animate(was[i] === null ? [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }] : [{ transform: 'translateY(' + (was[i] - y) + 'px)' }, { transform: 'none' }], { duration: 750, easing: 'cubic-bezier(.22,.8,.2,1)' }); });
  }); });

  // The calendar walks through the only days that were used.
  (function () {
    var cal = $('.cal'), days = all('.cal .is'), a = $('.calsay a'), k = -1, U, hold = 0;
    function show(j) { if (j === k) return; k = j; days.forEach(function (d) { d.classList.toggle('on', +d.dataset.i === j); }); a.classList.add('off'); clearTimeout(U); U = setTimeout(function () { a.href = I[j].u; a.removeAttribute('data-t'); a.removeAttribute('aria-label'); a.innerHTML = '<span>' + I[j].d + '</span><b>' + esc(I[j].t) + '</b>'; a.classList.remove('off'); }, calm ? 0 : 320); }
    days.forEach(function (d) { d.addEventListener('pointerenter', function () { hold = Date.now() + 5000; show(+d.dataset.i); }); d.addEventListener('click', function () { hold = Date.now() + 9000; show(+d.dataset.i); }); });
    if (calm) { cal.classList.add('go'); return show(I.length - 1); }
    D.once(cal, function () { cal.classList.add('go'); var v = seenBy(cal, {}); setTimeout(function () { show(I.length - 1); setInterval(function () { if (v.on && !D.hush && !document.hidden && Date.now() > hold) show((k + I.length - 1) % I.length); }, 2600); }, 2300); }, .25);
  })();
  D.follow(function () {});
})();
