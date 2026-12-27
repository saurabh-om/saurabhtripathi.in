// about.js: the About page's own scenes. Shared behaviour is in site.js.
(function () {
  'use strict';
  var D = window.Draft, $ = D.$, all = D.all, calm = D.calm, clamp = D.clamp, soft = D.soft;
  D.light($('.air'), .3, 12); D.light($('.fan canvas'), 1, 72); D.start();

  // Three words, three photographs.
  (function () {
    var fan = $('.fan'), fs = all('figure', fan), bs = all('.trio button'), n = 0, held = 0, seen = true;
    function size() { var g = 12 * 2; fan.style.setProperty('--aw', Math.max(320, (fan.offsetWidth - g) * .8) + 'px'); }
    function go(i) { n = i; fs.forEach(function (f, k) { f.classList.toggle('on', k === i); }); bs.forEach(function (b, k) { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', k === i); }); }
    function hold(i) { return function () { held = Date.now() + 9000; if (n !== i) go(i); }; }
    fs.forEach(function (f, i) { f.addEventListener('click', hold(i)); }); bs.forEach(function (b, i) { b.addEventListener('click', hold(i)); b.addEventListener('pointerenter', hold(i)); });
    size(); addEventListener('resize', size); new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe(fan);
    if (!calm) setInterval(function () { if (seen && !D.hush && !document.hidden && Date.now() > held) go((n + 1) % 3); }, 5200);
  })();

  // The computer comes apart, and goes back together.
  var apart = $('.apart'), pc = $('.pc'), U = 26, say = all('.say p'), cue = [0, .17, .47, .66, .81], e = 0, was = -1, live = false;
  var pts = all('.pt', pc).map(function (g, i) { var v = g.dataset.v.split(',').map(Number); return { g: g, x: (v[0] - v[1]) * .866 * U, y: (v[0] + v[1]) * .5 * U - v[2] * U, i: i }; });
  var A0 = [-372, -205, 820, 640], A1 = innerWidth < 1000 ? [-455, -310, 1190, 800] : [-420, -310, 1090, 800];
  function pose(t) { var z = soft(e); pc.setAttribute('viewBox', A0.map(function (v, i) { return (v + (A1[i] - v) * z).toFixed(1); }).join(' ')); pts.forEach(function (p) { var k = soft(e * 1.5 - p.i / pts.length * .5); p.g.setAttribute('transform', 'translate(' + (p.x * k).toFixed(1) + ' ' + (p.y * k + Math.sin(t / 900 + p.i * 1.7) * 5 * k).toFixed(1) + ')'); }); }
  function strip() {
    if (calm) return; var b = apart.getBoundingClientRect(), H = innerHeight, p = clamp(-b.top / (b.height - H)), k = 0; live = b.top < H && b.bottom > 0; if (!live) return;
    cue.forEach(function (c, i) { if (p >= c) k = i; }); if (k !== was) { was = k; say.forEach(function (s, i) { s.classList.toggle('on', i === k); s.style.setProperty('--s', i < k ? -1 : 1); }); pc.classList.toggle('bad', k === 3); pc.classList.toggle('on', k === 4); }
    e = clamp((p - .19) / .2) * (1 - clamp((p - .47) / .15)); if (!e) pose(0);
  }
  if (!calm) requestAnimationFrame(function f(t) { if (live && e) pose(D.hush ? 0 : t); requestAnimationFrame(f); });

  // Seven moves between five cities, drawn to scale.
  var C = { Barhi: [23.907, 80.814], Gwalior: [26.218, 78.183], Bhopal: [23.26, 77.413], Delhi: [28.614, 77.209], Raipur: [21.251, 81.63] }, map = $('.map'), svg = $('svg', map), pan = $('.pan', svg), legs = [], li = all('.trip li'), route = li.map(function (l) { return l.dataset.at; }), K = 100;
  function xy(c) { return [(c[1] - 79.3) * .91 * K, (25 - c[0]) * K]; }
  function km(a, b) { var r = Math.PI / 180, x = Math.sin((b[0] - a[0]) * r / 2), y = Math.sin((b[1] - a[1]) * r / 2); return 12742 * Math.asin(Math.sqrt(x * x + Math.cos(a[0] * r) * Math.cos(b[0] * r) * y * y)); }
  function el(n, a, p) { var x = document.createElementNS('http://www.w3.org/2000/svg', n); for (var k in a) x.setAttribute(k, a[k]); p.appendChild(x); return x; }
  for (var g = 12; g < 40; g++) el('path', { class: 'gl', d: 'M-2600 ' + (25 - g) * K + 'H2600' }, pan); for (g = 51; g < 108; g++) el('path', { class: 'gl', d: 'M' + (g - 79.3) * .91 * K + ' -1500V1300' }, pan);
  var sofar = 0;
  for (var i = 1; i < route.length; i++) { var a = C[route[i - 1]], z = C[route[i]], A = xy(a), B = xy(z), same = route[i] === route[i - 1], dx = B[0] - A[0], dy = B[1] - A[1], d = 'M' + A + 'Q' + ((A[0] + B[0]) / 2 - dy * .16) + ' ' + ((A[1] + B[1]) / 2 + dx * .16) + ' ' + B, leg = { from: A, to: B, km: same ? 0 : km(a, z), start: sofar }; if (!same) { el('path', { class: 'way0', d: d }, pan); leg.p = el('path', { class: 'leg', d: d }, pan); leg.L = leg.p.getTotalLength(); leg.p.style.strokeDasharray = leg.L; } sofar += leg.km; legs.push(leg); }
  var cities = {}; Object.keys(C).forEach(function (n) { var p = xy(C[n]), g = el('g', { class: 'c' }, pan); el('circle', { cx: p[0], cy: p[1], r: 5 }, g); var left = n === 'Bhopal' || n === 'Delhi' || n === 'Gwalior', t = el('text', { x: p[0] + (left ? -15 : 15), y: p[1] + 5, 'text-anchor': left ? 'end' : 'start' }, g); t.textContent = n; cities[n] = g; });
  var halo = el('circle', { class: 'halo', r: 24 }, pan), me = el('circle', { class: 'me', r: 6 }, pan), nowIs = $('[data-city]', map), far = $('[data-km]', map), cam = null;
  function roam() {
    var H = innerHeight, small = innerWidth <= 860, line = small ? H * .72 : H * .52, f = 0;
    if (calm) f = legs.length; else li.forEach(function (l, i) { var b = l.getBoundingClientRect(); if (i) f += clamp((line - b.top + 60) / (small ? 120 : 190)); });
    var at = Math.min(legs.length - 1, Math.floor(f)), q = soft(f - at), P = legs[at].from, total = 0;
    legs.forEach(function (l, i) { var v = soft(f - i); total += l.km * v; if (l.p) { l.p.style.strokeDashoffset = l.L * (1 - v); l.p.style.opacity = v > 0 ? 1 : 0; } });
    var l = legs[at]; if (l.p) { var pt = l.p.getPointAtLength(l.L * q); P = [pt.x, pt.y]; }
    me.setAttribute('cx', P[0]); me.setAttribute('cy', P[1]); halo.setAttribute('cx', P[0]); halo.setAttribute('cy', P[1]);
    var s = Math.round(f), vb = map.getBoundingClientRect(); svg.setAttribute('viewBox', [-vb.width / 2, -vb.height / 2, vb.width, vb.height].join(' ')); var whole = Math.min((vb.height - 125) / 760, vb.width / 640), w = calm ? 1 : soft((f - legs.length + .55) / .55), zoom = (small ? .62 : .86) * (1 - w) + whole * w, mx = -P[0] * .72 * (1 - w) - 10 * w, my = -P[1] * .8 * (1 - w) - (32 / whole + 7) * w; pan.style.setProperty('--iz', (1 / zoom * (small ? .86 : .95)).toFixed(3)); pan.setAttribute('transform', 'scale(' + zoom.toFixed(4) + ') translate(' + mx.toFixed(1) + ' ' + my.toFixed(1) + ')');
    li.forEach(function (e, i) { e.classList.toggle('now', i === s); }); Object.keys(cities).forEach(function (n) { cities[n].setAttribute('class', 'c' + (route.indexOf(n) <= s ? ' was' : '') + (route[s] === n ? ' now' : '')); });
    var c = C[route[s]]; nowIs.innerHTML = route[s] + '<span>' + c[0].toFixed(2) + '° N, ' + c[1].toFixed(2) + '° E</span>'; far.innerHTML = Math.round(total).toLocaleString('en-US') + ' km<span>as the crow flies</span>';
  }

  // Two halves of one sentence, meeting in the middle.
  var halves = $('.halves'), own = $('.hands'), hl = all('li', own);
  function meet() { if (calm) return; var b = halves.getBoundingClientRect(), H = innerHeight; halves.style.setProperty('--h', (1 - soft((H * .98 - b.top) / (H * .48))).toFixed(4)); b = own.getBoundingClientRect(); var v = clamp((H * .74 - b.top) / b.height); own.style.setProperty('--p', v.toFixed(3)); hl.forEach(function (l, i) { l.classList.toggle('on', v > .16 + i * .2); }); }

  // The shelf: one spine leans out at a time. The lights belong to the other hobby.
  (function () {
    var bk = all('.bk'), cap = $('.cap3 p'), seen = false, held = 0, n = -1, T;
    function pick(i) { if (i === n) return; n = i; bk.forEach(function (b, k) { b.classList.toggle('up', k === i || (!!b.dataset.set && b.dataset.set === bk[i].dataset.set)); }); cap.classList.add('off'); clearTimeout(T); T = setTimeout(function () { cap.innerHTML = '<b>' + bk[i].dataset.t + '</b><span>' + bk[i].dataset.by + '</span>'; cap.classList.remove('off'); }, 300); }
    bk.forEach(function (b, i) { function h() { held = Date.now() + 7000; pick(i); } b.addEventListener('pointerenter', h); b.addEventListener('focus', h); b.addEventListener('click', h); });
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; if (seen && n < 0) pick(0); }, { threshold: .4 }).observe($('.shelf')); if (calm) return;
    var firsts = bk.map(function (b, i) { return i; }).filter(function (i) { return !i || !bk[i].dataset.set || bk[i].dataset.set !== bk[i - 1].dataset.set; });
    setInterval(function () { if (seen && !D.hush && !document.hidden && Date.now() > held) pick(firsts[(firsts.indexOf(n) + 1) % firsts.length]); }, 3600);
    var li5 = all('.five i'), edge = $('.edge');
    (function race() { if (!seen || D.hush || document.hidden) return setTimeout(race, 900); li5.forEach(function (l, i) { setTimeout(function () { l.classList.add('on'); }, 900 * (i + 1)); }); setTimeout(function () { li5.forEach(function (l) { l.classList.remove('on'); }); edge.classList.remove('zip'); edge.offsetWidth; edge.classList.add('zip'); setTimeout(race, 6500); }, 900 * 5 + 700 + Math.random() * 1600); })();
  })();

  var lead = $('.lead-q blockquote'); if (!calm) D.words(lead);
  D.follow(function () { strip(); roam(); meet(); if (!calm) { var b = lead.getBoundingClientRect(); D.fill(lead, (innerHeight * .88 - b.top) / (b.height + innerHeight * .16)); } });
})();
