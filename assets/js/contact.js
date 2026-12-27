// contact.js: the Contact page's own scenes. Shared behaviour is in site.js.
(function () {
  'use strict';
  var D = window.Draft, $ = D.$, all = D.all, calm = D.calm, clamp = D.clamp, soft = D.soft; D.start();
  var box = $('.sky'), c = $('canvas', box), g = c.getContext('2d'), range = $('.dial input'), back = $('.dial button'), out = all('.big b'), you = $('[data-you]'), Z = all('.zones li'), IST = 330, W, H, K, t = 0, last = 0, seen = true, own = false, shown = 0, A = [];
  function minutes() { var d = new Date(); return (d.getUTCHours() * 60 + d.getUTCMinutes() + IST) % 1440; }
  function at(m) { var n = new Date(Date.now() + IST * 6e4); return new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate(), 0, 0) + (m - IST) * 6e4); }
  function clock(d, z) { return new Intl.DateTimeFormat('en-US', { timeZone: z, hour: 'numeric', minute: '2-digit' }).format(d).toLowerCase(); }
  function day(d, z) { return new Intl.DateTimeFormat('en-CA', { timeZone: z, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d); }

  // Real sunrise and sunset for Bhopal on today's date.
  var sun = (function () { var n = new Date(), k = (Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) - Date.UTC(n.getFullYear(), 0, 0)) / 864e5, r = Math.PI / 180, b = 2 * Math.PI * (k - 81) / 364, eq = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b), dec = 23.45 * r * Math.sin(2 * Math.PI * (284 + k) / 365), h = Math.acos((Math.sin(-.833 * r) - Math.sin(23.26 * r) * Math.sin(dec)) / (Math.cos(23.26 * r) * Math.cos(dec))) / r * 4, noon = 720 + 4 * (82.5 - 77.41) - eq; return { up: noon - h, down: noon + h }; })();
  function arc(m) { var L = sun.down - sun.up, n = 1440 - L, x = (m - sun.up + 1440) % 1440; return x <= L ? { p: x / L, up: true } : { p: (x - L) / n, up: false }; }

  // Sky colours by the height of the sun.
  var S = [[-1, [13, 11, 20], [44, 30, 38]], [-.3, [20, 16, 30], [84, 44, 40]], [-.06, [62, 44, 66], [232, 118, 62]], [.1, [250, 206, 172], [255, 160, 96]], [.35, [228, 236, 250], [255, 218, 186]], [1, [214, 229, 252], [255, 240, 226]]];
  function mix(a, b, k) { return a.map(function (v, i) { return v + (b[i] - v) * k; }); }
  function css(v, a) { return 'rgba(' + v.map(Math.round).join() + ',' + (a === undefined ? 1 : a) + ')'; }
  function tone(e) { for (var i = 1; i < S.length; i++) if (e <= S[i][0]) { var k = soft((e - S[i - 1][0]) / (S[i][0] - S[i - 1][0])); return [mix(S[i - 1][1], S[i][1], k), mix(S[i - 1][2], S[i][2], k)]; } return [S[5][1], S[5][2]]; }
  for (var i = 0; i < 70; i++) { var q = Math.sin(i * 127.1) * 43758.5, r = Math.sin(i * 311.7) * 24634.6; A.push([q - Math.floor(q), r - Math.floor(r), .5 + (i % 5) * .16]); }
  function ridge(y, amp, f, s, col) { g.fillStyle = col; g.beginPath(); g.moveTo(0, H); for (var x = 0; x <= W + 6; x += 6) { var u = x / W; g.lineTo(x, y - amp * (.5 + .3 * Math.sin(u * f + s) + .2 * Math.sin(u * f * 2.3 + s * 2) + .08 * Math.sin(u * f * 6.1 + s))); } g.lineTo(W + 6, H); g.fill(); }
  function draw(m) {
    g.setTransform(K, 0, 0, K, 0, 0); var a = arc(m), e = Math.sin(Math.PI * a.p) * (a.up ? 1 : -1), C = tone(e), hz = H * .64, G = g.createLinearGradient(0, 0, 0, hz), dark = clamp(-e * 3.4);
    G.addColorStop(0, css(C[0])); G.addColorStop(1, css(C[1])); g.fillStyle = G; g.fillRect(0, 0, W, hz + 1);
    if (dark > .02) A.forEach(function (s, i) { g.globalAlpha = dark * s[2] * (.65 + .35 * Math.sin(t * .9 + i)); g.fillStyle = '#fff'; g.beginPath(); g.arc(s[0] * W, s[1] * hz * .86, s[2] * 1.15, 0, 7); g.fill(); }); g.globalAlpha = 1;
    var x = W * (.5 - .4 * Math.cos(Math.PI * a.p)), y = hz + 10 - Math.sin(Math.PI * a.p) * hz * (a.up ? .56 : .5), R = a.up ? 27 : 17, core = a.up ? mix([255, 104, 32], [255, 158, 84], clamp(e * 1.6)) : [250, 238, 224], low = clamp((Math.sin(Math.PI * a.p)) * 6);
    var B = g.createRadialGradient(x, y, 0, x, y, a.up ? 230 : 120); B.addColorStop(0, css(core, a.up ? .5 : .2)); B.addColorStop(1, css(core, 0)); g.fillStyle = B; g.fillRect(0, 0, W, hz);
    g.fillStyle = css(core); g.beginPath(); g.arc(x, y, R, 0, 7); g.fill();
    ridge(hz + 6, H * .1, 7, 1.2, css(mix(C[1], [70, 38, 28], .26 + dark * .3))); ridge(hz + 4, H * .055, 11, 4, css(mix(C[1], [44, 24, 20], .46 + dark * .3)));
    var w0 = mix(C[1], [58, 30, 22], .52 + dark * .22), w1 = [30, 18, 16]; G = g.createLinearGradient(0, hz, 0, H); G.addColorStop(0, css(w0)); G.addColorStop(1, css(w1)); g.fillStyle = G; g.fillRect(0, hz, W, H - hz);
    for (var i = 0; i < 26; i++) { var u = i / 26, yy = hz + 5 + u * (H - hz) * .42, ww = (14 + u * 95) * (.55 + .45 * Math.sin(t * 1.1 + i * 1.9)), dx = Math.sin(t * .7 + i * 2.4) * (3 + u * 14); g.fillStyle = css(core, (.62 - u * .55) * low); g.fillRect(x - ww / 2 + dx, yy, ww, 1.3 + u * 1.3); }
    for (i = 0; i < 22; i++) { var px = ((i * 197.3 + t * 5 * (1 + i % 3)) % (W + 120)) - 60, py = hz + 10 + (i * 53 % 100) / 100 * (H - hz - 14); g.fillStyle = 'rgba(255,240,226,.07)'; g.fillRect(px, py, 30 + i % 4 * 16, 1.2); }
    box.classList.toggle('night', e < .03);
  }
  var mine = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata', same;
  function tell(m) {
    var d = at(Math.round(m)); out[0].textContent = clock(d, 'Asia/Kolkata'); same = clock(d, mine) === out[0].textContent; you.hidden = same; if (!same) out[1].textContent = clock(d, mine);
    Z.forEach(function (z) { var k = z.dataset.z, hh = +new Intl.DateTimeFormat('en-GB', { timeZone: k, hour: '2-digit', hourCycle: 'h23' }).format(d), a = day(d, k), b = day(d, 'Asia/Kolkata'); $('b', z).textContent = clock(d, k); $('em', z).textContent = a < b ? ', the day before' : a > b ? ', the next day' : ''; $('i', z).className = hh >= 7 && hh < 18 ? 'd' : ''; });
    range.setAttribute('aria-valuetext', out[0].textContent + ' in Bhopal');
  }
  function put(m) { shown = m; tell(m); draw(m); }
  function size() { W = c.offsetWidth; H = c.offsetHeight; K = Math.min(2, devicePixelRatio || 1); c.width = W * K; c.height = H * K; draw(shown); }
  function go(to, ms) { var from = shown, me = ++go.n; D.play(ms, function (p) { if (me !== go.n) return; var m = from + (to - from) * soft(p); range.value = m; put(m); }); } go.n = 0;
  range.addEventListener('input', function () { go.n++; own = true; back.classList.remove('off'); put(+range.value); });
  back.addEventListener('click', function () { own = false; back.classList.add('off'); go(minutes(), 1400); });
  new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe(box); addEventListener('resize', size);
  shown = calm ? minutes() : Math.max(0, sun.up - 20); range.value = shown; tell(shown); size(); if (!calm) setTimeout(function () { if (!own) go(minutes(), 3200); }, 700); else put(shown);
  setInterval(function () { if (!own) { var m = minutes(); if (Math.abs(m - shown) < 3 || calm) { range.value = m; put(m); } } }, 15000);
  if (!calm) requestAnimationFrame(function f(n) { if (n - last > 32) { if (seen && !D.hush && !document.hidden) { t += Math.min(.05, (n - last) / 1000); draw(shown); } last = n; } requestAnimationFrame(f); });

  // Copy an address without leaving the page.
  all('.rows button').forEach(function (b) { var T; b.addEventListener('click', function () { function ok() { b.textContent = 'Copied'; b.classList.add('ok'); clearTimeout(T); T = setTimeout(function () { b.textContent = 'Copy'; b.classList.remove('ok'); }, 2000); } function old() { var x = document.createElement('textarea'); x.value = b.dataset.c; x.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(x); x.select(); var y = false; try { y = document.execCommand('copy'); } catch (e) { } x.remove(); b.focus(); if (y) ok(); } navigator.clipboard ? navigator.clipboard.writeText(b.dataset.c).then(ok, old) : old(); }); });
  D.follow(function () {});
})();
