// studio.js: menu, header state, reveals, counters, topic filters, fit check. No scroll listeners.
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;

  // --- Mobile menu ---------------------------------------------------------
  var toggle = document.querySelector('.nav-toggle');
  function setMenu(open) {
    document.body.classList.toggle('nav-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  if (toggle) {
    toggle.addEventListener('click', function () {
      setMenu(!document.body.classList.contains('nav-open'));
    });
    document.querySelectorAll('.mobile-menu a').forEach(function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.body.classList.contains('nav-open')) {
        setMenu(false);
        toggle.focus();
      }
    });
  }

  // --- Header goes solid once the top sentinel leaves the viewport ---------
  var header = document.querySelector('.site-header');
  var sentinel = document.querySelector('[data-header-sentinel]');
  if (header && sentinel && hasIO) {
    new IntersectionObserver(function (entries) {
      header.classList.toggle('is-solid', !entries[0].isIntersecting);
    }).observe(sentinel);
  } else if (header) {
    header.classList.add('is-solid');
  }

  // --- Reveals: hero on load, sections on enter ----------------------------
  var hero = document.querySelector('.hero');
  var groups = document.querySelectorAll('[data-reveal]');
  if (reduce || !hasIO) {
    if (hero) hero.classList.add('is-in');
    groups.forEach(function (g) { g.classList.add('is-in'); });
  } else {
    if (hero) requestAnimationFrame(function () {
      requestAnimationFrame(function () { hero.classList.add('is-in'); });
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });
    groups.forEach(function (g) {
      g.querySelectorAll('.rise').forEach(function (el, i) {
        el.style.setProperty('--d', Math.min(i, 6) * 80 + 'ms');
      });
      io.observe(g);
    });
  }

  // --- Counters: real values ship in the HTML, animate only when allowed ---
  var counts = document.querySelectorAll('[data-count]');
  if (counts.length && !reduce && hasIO) {
    var run = function (el) {
      var target = parseFloat(el.getAttribute('data-count'));
      el.textContent = '0';
      var start = performance.now();
      var dur = 1400;
      (function tick(now) {
        var t = Math.min(1, (now - start) / dur);
        el.textContent = Math.round(target * (1 - Math.pow(1 - t, 3)));
        if (t < 1) requestAnimationFrame(tick);
      })(start);
    };
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        run(e.target);
        cio.unobserve(e.target);
      });
    }, { threshold: 0.6 });
    counts.forEach(function (el) { cio.observe(el); });
  }
  // --- Topic filter pills (work.html, writing.html) -------------------------
  // Markup ships an empty .filters container; without JS the full list shows.
  document.querySelectorAll('.filters[data-filter-target]').forEach(function (bar) {
    var list = document.getElementById(bar.getAttribute('data-filter-target'));
    if (!list) return;
    var items = list.querySelectorAll('li[data-tags]');
    var options = [['all', 'All']].concat(bar.getAttribute('data-filter-options').split('|').map(function (o) {
      var i = o.indexOf(':');
      return [o.slice(0, i), o.slice(i + 1)];
    }));
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', bar.getAttribute('data-filter-label') || 'Filter');
    var status = document.createElement('p');
    status.className = 'filter-status';
    status.setAttribute('aria-live', 'polite');
    var buttons = options.map(function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pill';
      b.textContent = o[1];
      b.setAttribute('data-value', o[0]);
      b.setAttribute('aria-pressed', o[0] === 'all' ? 'true' : 'false');
      b.addEventListener('click', function () { apply(o[0]); });
      bar.appendChild(b);
      return b;
    });
    bar.appendChild(status);
    function apply(value) {
      var shown = 0;
      items.forEach(function (li) {
        var match = value === 'all' || (' ' + li.getAttribute('data-tags') + ' ').indexOf(' ' + value + ' ') > -1;
        li.hidden = !match;
        if (match) shown++;
      });
      buttons.forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-value') === value ? 'true' : 'false');
      });
      status.textContent = value === 'all' ? '' : 'Showing ' + shown + ' of ' + items.length;
    }
  });

  // --- Retainer and agency fit check (opus-momentum.html) ------------------
  var fit = document.querySelector('[data-fitcheck]');
  if (fit) {
    fit.hidden = false;
    var error = fit.querySelector('[data-fit-error]');
    var resultBox = fit.querySelector('[data-fit-result]');
    var names = ['traction', 'ready', 'horizon', 'owner', 'budget'];
    fit.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = {};
      var missing = names.some(function (n) {
        var checked = fit.querySelector('input[name="fit-' + n + '"]:checked');
        if (!checked) return true;
        v[n] = parseInt(checked.value, 10);
        return false;
      });
      error.hidden = !missing;
      if (missing) return;
      var score = names.reduce(function (sum, n) { return sum + v[n]; }, 0);
      var result;
      if (v.traction === 0 || v.budget === 0 || score <= 4) result = 'notfit';
      else if (score >= 9 && names.every(function (n) { return v[n] >= 1; })) result = 'strong';
      else result = 'foundation';
      resultBox.querySelectorAll('[data-result]').forEach(function (el) {
        el.hidden = el.getAttribute('data-result') !== result;
      });
      resultBox.classList.add('is-shown');
      resultBox.focus({ preventScroll: true });
      resultBox.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
      if (typeof window.gtag === 'function') {
        window.gtag('event', 'fit_check_complete', { fit_result: result, fit_score: score });
      }
    });
  }
})();
