/* V136 · Redesigned SEO pages: the few things that respond to the visitor.
   How it works: switch between "I'm looking for myself" and "I'm a parent".
   FAQ: search the questions as you type. Blog: filter by topic. Articles: highlight the section you're reading. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* How it works: two paths */
  var sw = $('.hw2-sw');
  if (sw) {
    var pick = function (w, focus) {
      sw.setAttribute('data-on', w);
      $$('button', sw).forEach(function (b) {
        var on = b.getAttribute('data-w') === w;
        b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1;
        if (on && focus) b.focus();
      });
      $$('.hw2-path, .hw2-who').forEach(function (p) { p.hidden = p.getAttribute('data-w') !== w; });
    };
    $$('button', sw).forEach(function (b) {
      b.addEventListener('click', function () { pick(b.getAttribute('data-w')); });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); pick(b.getAttribute('data-w') === 'p' ? 'q' : 'p', true); }
      });
    });
    if (/parent/.test(location.hash)) pick('q');
  }

  /* FAQ: search as you type */
  var fi = $('#fq2q');
  if (fi) {
    var items = $$('.fq2 details'), groups = $$('.fq2-g'), empty = $('.fq2-empty');
    fi.addEventListener('input', function () {
      var q = fi.value.trim().toLowerCase(), any = false;
      items.forEach(function (d) {
        var hit = !q || d.textContent.toLowerCase().indexOf(q) > -1;
        d.hidden = !hit; if (hit) any = true;
        if (q && hit) d.open = true;
      });
      groups.forEach(function (g) { g.hidden = !$$('details', g).some(function (d) { return !d.hidden; }); });
      if (empty) empty.hidden = any;
    });
  }

  /* Blog: filter by topic */
  var chips = $$('.bl2-chips button');
  if (chips.length) {
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        var t = c.getAttribute('data-t');
        chips.forEach(function (x) { x.setAttribute('aria-pressed', x === c); });
        $$('[data-topic]').forEach(function (el) { el.hidden = !(t === 'all' || el.getAttribute('data-topic').split(' ').indexOf(t) > -1); });
        $$('.bl2-block').forEach(function (b) { b.hidden = !$$('[data-topic]', b).some(function (el) { return !el.hidden; }); });
      });
    });
  }

  /* Articles: mark the section being read in "In this article" */
  var toc = $$('.ar2-toc a');
  if (toc.length && 'IntersectionObserver' in window) {
    var map = {};
    toc.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        toc.forEach(function (a) { a.removeAttribute('aria-current'); });
        var a = map[e.target.id]; if (a) a.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-20% 0px -70% 0px' });
    $$('.ar2-body h2[id]').forEach(function (h) { io.observe(h); });
  }
})();
