// site.js: what every page shares. Slow light, line-by-line type, rolling figures, menu. Pages read fully without it.
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); }, all = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches || !document.documentElement.classList.contains('js'); // no js class: the script came late and the page is already showing, so nothing moves
  var clamp = function (v) { return Math.max(0, Math.min(1, v)); }, soft = function (t) { t = clamp(t); return t * t * (3 - 2 * t); }, out = function (t) { return 1 - Math.pow(1 - clamp(t), 4); };

  // Runs f(0..1) once over ms.
  function play(ms, f, done) { if (calm) { f(1); return done && done(); } var a; requestAnimationFrame(function s(n) { a = a || n; var p = clamp((n - a) / ms); f(p); p < 1 ? requestAnimationFrame(s) : done && done(); }); }
  function once(el, f, at) { if (!el) return; var o = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { o.disconnect(); f(el); } }, { threshold: at || .45 }); o.observe(el); }

  var D = window.Draft = { hush: calm }, root = document.documentElement, ready = document.fonts ? document.fonts.ready : Promise.resolve(); if (!calm) root.classList.add('pin');

  // Light: two warm tones and a trace of blue, folding slowly into each other.
  // Nothing is built until the canvas is near the screen, and the shader compiles off the main thread where the browser allows it.
  function light(c, k, seed, dusk) {
    if (!c) return; var near = new IntersectionObserver(function (e) { if (!e[0].isIntersecting) return; near.disconnect(); paint(c, k, seed, dusk); }, { rootMargin: '500px 0px' }); near.observe(c);
  }
  function paint(c, k, seed, dusk) {
    var gl = c.getContext('webgl', { antialias: false, alpha: false }); if (!gl) return;
    var F = 'precision highp float;uniform vec2 r;uniform float t,k,z;' +
      'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}' +
      'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}' +
      'float m(vec2 p){return n(p)*.72+n(p*2.03+7.1)*.28;}' +
      'void main(){vec2 u=gl_FragCoord.xy/r;vec2 q=vec2(u.x*clamp(r.x/r.y,.8,2.2),u.y)*.95;vec2 w=vec2(m(q+vec2(t*.05,t*.02)),m(q+vec2(5.2,1.3)-t*.04));' +
      'float f=m(q*.9+w*1.3+vec2(-t*.04,t*.06)),g=m(q*1.1-w*1.1+vec2(3.1+t*.035,-t*.05)),s=m(q*.8+w+vec2(9.+t*.04,2.));' +
      'vec3 o=vec3(1.);o=mix(o,vec3(.86,.91,1.),smoothstep(.45,.85,s)*.55*k);o=mix(o,vec3(1.,.86,.75),smoothstep(.28,.72,g)*.95*k);o=mix(o,vec3(1.,.66,.42),smoothstep(.42,.88,f)*.9*k);' +
      'if(z>.5){float e=u.y+(f-.5)*.34+(g-.5)*.2;float b=smoothstep(.62,-.12,e);o=mix(vec3(.055,.043,.035),vec3(.36,.13,.045),b*.9);o=mix(o,vec3(.98,.44,.13),smoothstep(.2,-.22,e)*.8);o+=vec3(.05,.06,.1)*smoothstep(.5,.9,s)*(1.-b);}' +
      'o+=(h(gl_FragCoord.xy)-.5)*.008;gl_FragColor=vec4(o,1.);}';
    function sh(y, s) { var x = gl.createShader(y); gl.shaderSource(x, s); gl.compileShader(x); return x; }
    var P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}')); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, F)); gl.linkProgram(P);
    var K = gl.getExtension('KHR_parallel_shader_compile'); c.style.visibility = 'hidden';
    (function wait() { if (K && !gl.getProgramParameter(P, K.COMPLETION_STATUS_KHR)) return setTimeout(wait, 30); if (gl.getProgramParameter(P, gl.LINK_STATUS)) run(); })();
    function run() {
    gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var L = gl.getAttribLocation(P, 'p'); gl.enableVertexAttribArray(L); gl.vertexAttribPointer(L, 2, gl.FLOAT, false, 0, 0);
    var ur = gl.getUniformLocation(P, 'r'), ut = gl.getUniformLocation(P, 't'), T = seed, last = 0, on = false, going = false; gl.uniform1f(gl.getUniformLocation(P, 'k'), k); gl.uniform1f(gl.getUniformLocation(P, 'z'), dusk ? 1 : 0);
    function draw() { gl.uniform1f(ut, T); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    new ResizeObserver(function () { c.width = Math.max(2, c.offsetWidth * .4 | 0); c.height = Math.max(2, c.offsetHeight * .4 | 0); gl.viewport(0, 0, c.width, c.height); gl.uniform2f(ur, c.width, c.height); draw(); }).observe(c);
    c.style.visibility = ''; if (calm) return; if (c.animate) c.animate({ opacity: [0, getComputedStyle(c).opacity] }, 700);
    new IntersectionObserver(function (e) { on = e[0].isIntersecting; if (on && !going) { going = true; requestAnimationFrame(f); } }).observe(c);
    function f(n) { if (!on) { going = false; return; } if (n - last > 30) { if (!D.hush) { T += Math.min(.05, (n - last) / 1000) * 1.5; draw(); } last = n; } requestAnimationFrame(f); }
    }
  }
  light($('.foot canvas'), 1, 25, true);

  // One word gives way to the next.
  function slot(el, first) {
    var ruler = document.createElement('span'); ruler.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap'; el.className = 'slot';
    function make(w) { var x = document.createElement('span'); w.split('').forEach(function (c, i) { var b = document.createElement('b'); b.textContent = c; b.style.setProperty('--i', i); x.appendChild(b); }); return x; }
    function wide(w) { ruler.innerHTML = make(w).innerHTML; el.appendChild(ruler); var n = ruler.getBoundingClientRect().width; ruler.remove(); return n; }
    var cur = make(first); el.textContent = ''; el.appendChild(cur);
    return function (w) {
      el.style.width = el.getBoundingClientRect().width + 'px'; var n = wide(w), prev = cur; cur = make(w); cur.className = 'new'; el.appendChild(cur); el.offsetWidth;
      prev.style.cssText = 'position:absolute;left:0;top:0'; el.offsetWidth; prev.className = 'old'; cur.className = ''; el.style.width = n + 'px';
      setTimeout(function () { prev.remove(); if (cur.textContent === w) el.style.width = ''; }, 1250);
    };
  }

  // Headings, split into words, then grouped by the line they land on.
  var heads = all('.ln');
  heads.forEach(function (h) {
    (function walk(node) {
      [].slice.call(node.childNodes).forEach(function (k) {
        if (k.nodeType === 1) { if (!k.classList.contains('dot')) walk(k); return; } if (k.nodeType !== 3) return;
        var f = document.createDocumentFragment();
        k.textContent.split(/(\s+)/).forEach(function (t) { if (!t) return; if (/^\s/.test(t)) return f.appendChild(document.createTextNode(' ')); var x = document.createElement('span'), i = document.createElement('i'); x.className = 'x'; i.textContent = t; x.appendChild(i); f.appendChild(x); });
        node.replaceChild(f, k);
      });
    })(h);
  });
  function lines() { heads.forEach(function (h) { var y = null, n = -1; all('.x', h).forEach(function (x) { if (y === null || Math.abs(x.offsetTop - y) > 8) { n++; y = x.offsetTop; } x.style.setProperty('--l', n); }); }); }
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -9% 0px' });
  function start(after) { Promise.all([ready, after]).then(function () { lines(); all('.ln,.rv,.sec,.cell').forEach(function (e) { io.observe(e); }); }); }

  // Menu
  var nav = $('.nav'), bg = $('.burger');
  function menu(o) { nav.classList.toggle('open', o); bg.setAttribute('aria-expanded', o); bg.setAttribute('aria-label', o ? 'Close menu' : 'Open menu'); document.body.style.overflow = o ? 'hidden' : ''; }
  bg.addEventListener('click', function () { menu(!nav.classList.contains('open')); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); bg.focus(); } });
  matchMedia('(min-width:861px)').addEventListener('change', function () { menu(false); });

  // Bhopal time
  function tell() { var s = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' }).format(new Date()).toLowerCase(); all('[data-time]').forEach(function (e) { e.textContent = s; }); }
  tell(); setInterval(tell, 10000);

  // Figures roll into place, digit by digit.
  if (!calm) all('[data-roll]').forEach(function (e) {
    var t = e.textContent, n = 0; e.innerHTML = '<span class="vh">' + t + '</span><span class="roll" aria-hidden="true">' + t.split('').map(function (c) { return /\d/.test(c) ? '<span><span style="--d:' + c + ';--n:' + n++ + '">' + '0123456789'.split('').map(function (d) { return '<i>' + d + '</i>'; }).join('') + '</span></span>' : '<b style="font-weight:inherit">' + c + '</b>'; }).join('') + '</span>';
    once(e, function () { $('.roll', e).classList.add('go'); }, .7);
  });

  // Hover light follows the pointer inside its own cell.
  if (matchMedia('(hover:hover)').matches) all('.glow').forEach(function (e) { e.addEventListener('pointermove', function (v) { var b = e.getBoundingClientRect(); e.style.setProperty('--x', v.clientX - b.left + 'px'); e.style.setProperty('--y', v.clientY - b.top + 'px'); }, { passive: true }); });

  function words(e) { e.classList.add('fill'); e.innerHTML = e.textContent.trim().split(/\s+/).map(function (w) { return '<span>' + w + '</span>'; }).join(' '); }
  function fill(e, p) { var w = e.children; for (var i = 0; i < w.length; i++) w[i].style.setProperty('--k', soft(p * (w.length + 6) / 6 - i / 6).toFixed(3)); }

  // One scroll loop for everything that follows it.
  var foot = $('.foot');
  function follow(move, fit) {
    var q = false; function step() { q = false; nav.classList.toggle('dk', foot.getBoundingClientRect().top < nav.offsetHeight / 2); move(); } function size() { fit && fit(); step(); }
    addEventListener('scroll', function () { if (!q) { q = true; requestAnimationFrame(step); } }, { passive: true }); addEventListener('resize', size); size(); ready.then(size);
  }

  var hb = $('.hush'); hb.addEventListener('click', function () { D.hush = !D.hush; hb.textContent = D.hush ? 'Play motion' : 'Pause motion'; });

  Object.assign(D, { $: $, all: all, calm: calm, clamp: clamp, soft: soft, out: out, play: play, once: once, light: light, slot: slot, start: start, words: words, fill: fill, follow: follow, ready: ready, nav: nav });
})();
