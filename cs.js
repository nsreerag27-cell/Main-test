/* =====================================================================
   MOONFALL V137 · Normal mode, sections 2-4 as one card stage.
   The page scroll is turned into one number G (0 = hero, 1 = "Why we built it",
   2-5 = the four "Two worlds" lines, 6 = "Your intent", 7 = the three intents,
   8 = section 5). Cards, words and the growing window are drawn from G, so they
   follow the scroll both ways. Only transform / opacity / clip-path change.
   No libraries. Reduce motion or GenZ: nothing runs and the page stays stacked.
   ===================================================================== */
(function () {
  'use strict';
  var B = document.body, dk = document.getElementById('cst');
  if (!dk || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var st = $('#csst'), film = $('.cs-film', dk), wy = $('.cs-wy', dk), deck = $('#deck');
  var U = function (id) { return 'url("https://images.unsplash.com/' + id + '?w=520&q=72&auto=format&fit=crop")'; };
  var PH = { meera: U('photo-1781674432861-741d7b20709b'), rohan: U('photo-1757744705465-ea08b0ddc38a'), ananya: U('photo-1728141123512-87c415cecc9d') };

  /* ---- the cards: the hero's 13 profiles ---- */
  var prof = {};
  $$('.n-pc', deck || document.createElement('i')).forEach(function (c) {
    var b = $(':scope > b', c), n = b ? b.textContent.trim() : '', f = n.split(',')[0];
    var j = $(':scope > span:not(.n-bd)', c), bd = $('.n-bd', c), id = c.getAttribute('data-photo');
    prof[f] = { n: n, j: j ? j.textContent.trim() : '', b: bd ? bd.textContent.trim() : '', ph: id ? U(id) : PH[f.toLowerCase()] || '' };
  });
  var ORDER = ['Arjun', 'Neha', 'Kevin', 'Rohan', 'Meera', 'Divya', 'Ananya', 'Siddharth', 'Pranav', 'Ayesha', 'Sharon', 'Aditya', 'Shreya'];
  var SIX = ['Kevin', 'Neha', 'Rohan', 'Meera', 'Divya', 'Ananya'];     /* first three go left, last three right */
  var TOPS = [0, 0, 3, 4, 5, 6, 8, 10, 11];                             /* which card sits at the top of the wheel, per stop */
  var lay = document.createElement('div'); lay.className = 'cs-lay'; lay.setAttribute('aria-hidden', 'true');
  var C = ORDER.map(function (k, i) {
    var el = document.createElement('div');
    var p = prof[k] || { n: k, j: '', b: '' }, jp = p.j.split(' · ');
    el.className = 'cs-c';
    el.innerHTML = '<i class="cs-ph"></i>' + (p.b ? '<span class="bd">' + p.b + '</span>' : '') + '<span class="nm">' + p.n + '<small>' + (jp[0] || '') + (jp[1] ? ' &middot; ' + jp[1] : '') + '</small></span>';
    if (p.ph) el.querySelector('.cs-ph').style.setProperty('--ph', p.ph);
    lay.appendChild(el);
    return { el: el, n: k, w: i, six: SIX.indexOf(k), b: p.b || '', last: '' };
  });

  /* ---- the window: the blue full stop grows into section 5 ---- */
  var win = document.createElement('div'); win.className = 'cs-win';
  lay.appendChild(win);
  var cps = [];
  B.appendChild(lay);

  /* ---- words: every headline and line is split into words once; each word sits in its own little window (.wm)
     and slides up into it, then up and out of it ---- */
  function split(el) {
    var out = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var parts = n.textContent.split(/(\s+)/), frag = document.createDocumentFragment();
          parts.forEach(function (t) {
            if (!t) return;
            if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(' ')); return; }
            var m = document.createElement('span'); m.className = 'wm';
            var s = document.createElement('span'); s.className = 'w'; s.textContent = t; m.appendChild(s); frag.appendChild(m); out.push(s);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.classList.contains('cs-dot')) {
          if (out.length) out[out.length - 1].appendChild(n);     /* the blue full stop travels with its word */
        } else if (n.nodeType === 1) walk(n);
      });
    })(el);
    return out;
  }
  var dot = $('.cs-dot', dk), dotR = null, lastShow = false;
  t7 = t7T = aimTop();
  var groups = [];          /* { els, a: stop it arrives, b: stop it leaves, slide } */
  $$('.cs-s', dk).forEach(function (s) {
    var a = +s.getAttribute('data-at'), b = +(s.getAttribute('data-to') || a + 1);
    if (a === 6) b = 99;    /* the last headline stays; the window covers it */
    var h = $('.cs-h', s), p = $('.cs-p', s), inn = $('.cs-in', s);
    groups.push({ els: split(h), a: a, b: b, s: s });
    if (p) groups.push({ els: split(p), a: a, b: +(p.getAttribute('data-to') || b), s: s, p: 1 });
    if (inn) groups.push({ els: $$('button', inn), a: +inn.getAttribute('data-at'), b: 8, s: s, btn: 1 });
    s.__g = [];
  });
  groups.forEach(function (g) { g.s.__g.push(g); g.els.forEach(function (e) { e.__l = ''; }); });

  /* ---- intents: pick one (it lights up its card) ---- */
  var ib = $$('#csin button'), pickB = 'Open to Right Match';
  /* the wheel turns so the nearest card with the picked intent comes to the top (t7 eases to t7T) */
  function aimTop() {
    var best = null;
    C.forEach(function (c) { if (c.b === pickB) { var d = Math.abs(c.w - TOPS[7]); if (!best || d < best.d) best = { w: c.w, d: d }; } });
    return best ? best.w : TOPS[7];
  }
  var t7 = TOPS[7], t7T = TOPS[7];
  function TS(i) { return i === 7 ? t7 : i === 8 ? t7 + 1 : TOPS[i]; }
  function pick(b) { ib.forEach(function (x) { x.setAttribute('aria-checked', x === b); x.tabIndex = x === b ? 0 : -1; }); pickB = b.getAttribute('data-b'); t7T = aimTop(); queue(); }
  ib.forEach(function (b, k) {
    b.tabIndex = b.getAttribute('aria-checked') === 'true' ? 0 : -1;
    b.addEventListener('click', function () { pick(b); });
    b.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!d) return; e.preventDefault(); var n = ib[(k + d + ib.length) % ib.length]; n.focus(); pick(n);
    });
  });

  /* ---- measuring ---- */
  var live = false, W = 0, H = 0, mob = false, cw = 0, ch = 0, R = 0, SP = 0, cy = 0, L = 0, dkTop = 0, sEnd = 0;
  var dX = 0, dY = 0, dS = 1, fy = 0, fw = 0, target = null, story = $('#story'), markers = $$('.cs-mk', dk);
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function measure() {
    if (!live) return;
    W = innerWidth; H = innerHeight; mob = W < 700;
    var tall = H > W * 1.1;
    cw = mob ? Math.min(W * .4, H * .2) : Math.max(140, Math.min(300, Math.max(W * .17, Math.min(H * .2, W * .27))));
    var f = deck && $('.n-pc[data-pos="0"]', deck), r = f && f.getBoundingClientRect();
    var ratio = r && r.width > 20 ? Math.max(1.05, Math.min(1.6, r.height / r.width)) : 1.32;
    ch = cw * ratio;
    if (r && r.width > 20) { dX = r.left + r.width / 2; dY = r.top + r.height / 2 + scrollY; dS = r.width / cw; }
    else { dX = W * .72; dY = H * .5; dS = 1.3; }
    R = mob ? W * 1.15 : Math.max(W * .7, cw * 3.6);
    SP = 2 * Math.asin(Math.min(.9, cw * 1.08 / (2 * R)));
    cy = H - ch * (mob || tall ? .82 : .62) + R;
    L = H * .9;
    dk.style.height = (7 * L + H) + 'px';
    dkTop = dk.getBoundingClientRect().top + scrollY;
    sEnd = dkTop + 7 * L;
    var m = [[0, .6 * L + .5 * H], [.6 * L + .5 * H, 5.1 * L], [5.1 * L, 7 * L + H]];
    markers.forEach(function (k, i) { k.style.top = m[i][0] + 'px'; k.style.height = (m[i][1] - m[i][0]) + 'px'; });
    /* the film sits on whole pixels (a half-pixel position made a thin seam along its edge) */
    fw = 2 * Math.round((mob ? W * .8 : Math.min(W * .36, H * .52, 560)) / 2); fy = mob ? .4 : .43;
    var ft = Math.round(fy * H - fw / 2);
    st.style.setProperty('--fw', fw + 'px'); st.style.setProperty('--fy', ft + 'px');
    st.style.setProperty('--fx', Math.round(((st.clientWidth || W) - fw) / 2) + 'px');
    st.style.setProperty('--wyy', (ft + fw + (mob ? 18 : 26)) + 'px');
    st.style.setProperty('--ty', (mob ? 12 : 14) + 'vh');
    lay.style.setProperty('--cw', cw + 'px'); lay.style.setProperty('--ch', ch + 'px');
    C.forEach(function (c) { c.last = ''; });
    groups.forEach(function (g) { g.els.forEach(function (e) { e.__l = ''; }); });
    dotR = null;
    gradPhrases();
    copyHeading();
  }
  /* the logo-blue gradient runs once across the whole key phrase (as on the SEO pages), not once per word:
     every word gets the phrase's full gradient, shifted by how far into the phrase the word starts */
  function gradPhrases() {
    $$('.cs-h .lo', dk).forEach(function (lo) {
      var ws = $$('.wm', lo), x = 0, prev = null, pos = [];
      ws.forEach(function (m) {
        var r = m.getBoundingClientRect(), fs = parseFloat(getComputedStyle(m).fontSize) || 40;
        if (prev) x += Math.abs(r.top - prev.top) < 4 ? Math.max(0, r.left - prev.right) : fs * .25;
        pos.push([m, x]); x += r.width; prev = r;
      });
      pos.forEach(function (p) { var w = p[0].firstChild; w.style.setProperty('--gx', p[1] + 'px'); w.style.setProperty('--gw', x + 'px'); });
    });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (live) gradPhrases(); });
  /* section 5's heading, copied into the window at the exact place it will be when section 5 reaches the top */
  function copyHeading() {
    cps.forEach(function (c) { c.remove(); }); cps = [];
    var hw = $('#hw'), nhw = $('#nhw');
    target = hw && hw.getClientRects().length && hw.offsetHeight ? hw : nhw;
    if (!target) return;
    $$('.rv', target).forEach(function (e) { e.classList.add('in'); });
    /* positions from the layout (offsets), not the screen, so a heading still sliding in doesn't shift the copy */
    function off(e) { var x = 0, y = 0; while (e && e !== target) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return [x, y]; }
    var TP = ['fontFamily', 'fontSize', 'fontWeight', 'fontStretch', 'letterSpacing', 'lineHeight', 'color', 'textTransform', 'backgroundColor', 'backgroundImage', 'padding', 'borderRadius', 'textAlign', 'display', 'boxSizing', 'webkitTextFillColor', 'webkitBackgroundClip', 'backgroundClip'];
    $$('.n-sec-h > *, .m-h > *', target).forEach(function (e) {
      var o = off(e), cs = getComputedStyle(e), c = e.cloneNode(true);
      c.removeAttribute('id'); c.classList.remove('rv'); c.classList.add('cs-cp');
      TP.forEach(function (p) { c.style[p] = cs[p]; });
      /* inner words (the gradient "in four steps.") keep the exact colours they have in section 5 */
      var src = e.querySelectorAll('*'), dst = c.querySelectorAll('*');
      for (var i = 0; i < src.length; i++) { var s2 = getComputedStyle(src[i]); TP.slice(6).forEach(function (p) { dst[i].style[p] = s2[p]; }); }
      c.style.left = o[0] + 'px'; c.style.top = o[1] + 'px'; c.style.width = e.offsetWidth + 'px';
      c.style.transform = 'none'; c.style.translate = 'none'; c.style.opacity = ''; c.style.margin = '0';
      win.appendChild(c); cps.push(c);
    });
  }

  /* ---- poses ---- */
  var SIDE = {
    d: [[.105, .28, -8, .72], [.065, .59, -12, .72], [.165, .88, 7, .7], [.895, .28, 9, .72], [.93, .59, 11, .72], [.835, .88, -6, .7]],
    m: [[.07, .1, -10, .85], [.07, .1, -10, 0], [.12, .94, 8, .85], [.93, .11, 9, .85], [.93, .11, 9, 0], [.89, .95, -7, .85]]
  };
  function wheel(i, top, dy, o) {
    var a = (i - top) * SP, x = W / 2 + R * Math.sin(a), y = cy - R * Math.cos(a) + dy, aa = Math.abs(a);
    return [x, y, a * 57.2958, 1, (aa < 1.15 ? 1 : clamp(1 - (aa - 1.15) / .3)) * o];
  }
  function pose(c, k, s) {
    if (k === 0) {
      if (c.six < 0) { var p2 = wheel(c.w, TOPS[2], H * .7, 0); return p2; }
      var q = Math.min(c.six % 3, 2);
      return [dX + q * 10, dY - s + q * 10, q * 2.5, dS * (1 - q * .05), c.six === 0 || c.six === 3 ? 1 : 0];
    }
    if (k === 1) {
      if (c.six < 0) return wheel(c.w, TOPS[2], H * .7, 0);
      var t = SIDE[mob ? 'm' : 'd'][c.six];
      return [t[0] * W, t[1] * H, t[2], t[3], t[3] ? 1 : 0];
    }
    return wheel(c.w, TS(k), k === 8 ? H * .9 : 0, 1);
  }
  function io(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function back(t) { var c1 = 1.2, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  /* motion inside one pinned step: hold for the first 30% of the scroll, then move */
  function mo(G, k) { return clamp((G - k - .3) / .7); }

  /* ---- drawing ---- */
  var lastPast = null;
  function render(G) {
    var s = scrollY, past = s >= sEnd - 1;
    if (past !== lastPast) { lastPast = past; B.classList.toggle('cs-hide', !past); st.style.visibility = past ? 'hidden' : ''; }
    if (story) story.style.setProperty('--csp', clamp((s - sEnd) / (H * .45)).toFixed(3));
    /* the real hero stack stays (and stays clickable) until the split begins; then the travelling copies take over,
       starting from wherever the stack is and with its current front card */
    var split0 = G > .1, showLay = split0 && !past;
    if (showLay && !lastShow && G < 1) syncDeck(s);
    lastShow = showLay;
    lay.classList.toggle('on', showLay);
    if (deck) deck.classList.toggle('cs-gone', split0);
    var k = Math.min(7, Math.floor(G)), f = G - k;
    filmAndWords(G, k, f);
    if (!showLay) return;

    /* cards */
    var hiOn = G > 6.6 && G < 8;
    C.forEach(function (c) {
      var p;
      if (k === 0) {
        var A = pose(c, 0, s), Z = pose(c, 1, s), d = c.six < 0 ? 0 : (c.six % 3) * .07 + (c.six > 2 ? .03 : 0), u = clamp((f - .12 - d) / .75);
        var e = back(u), eo = clamp(u * 3);
        p = [lerp(A[0], Z[0], e), lerp(A[1], Z[1], e), lerp(A[2], Z[2], e), lerp(A[3], Z[3], clamp(e)), c.six < 0 ? 0 : (A[4] ? lerp(1, Z[4], u) : Z[4] * eo)];
      } else if (k === 1) {
        var A1 = pose(c, 1, s), Z1 = pose(c, 2, s), m = mo(G, 1), d1 = (c.w % 5) * .05, u1 = clamp((m - d1) / .8), e1 = io(u1);
        p = [lerp(A1[0], Z1[0], e1), lerp(A1[1], Z1[1], e1) - Math.sin(Math.PI * e1) * H * .05, lerp(A1[2], Z1[2], e1), lerp(A1[3], Z1[3], e1), lerp(A1[4], Z1[4], c.six < 0 ? clamp(u1 * 2) : e1)];
      } else {
        var m2 = io(mo(G, k));
        p = wheel(c.w, lerp(TS(k), TS(k + 1), m2), k === 7 ? H * .9 * m2 : 0, 1);
      }
      var key = p[4] < .005 ? 'x' : p[0].toFixed(1) + ',' + p[1].toFixed(1) + ',' + p[2].toFixed(2) + ',' + p[3].toFixed(3) + ',' + p[4].toFixed(3);
      if (key !== c.last) {
        c.last = key;
        if (key === 'x') { c.el.style.opacity = '0'; c.el.style.transform = 'translate3d(-999px,-999px,0)'; }
        else { c.el.style.opacity = p[4].toFixed(3); c.el.style.transform = 'translate3d(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px,0) rotate(' + p[2].toFixed(2) + 'deg) scale(' + p[3].toFixed(3) + ')'; }
      }
      var hi = hiOn && c.b === pickB && c.w === t7T && Math.abs(t7 - t7T) < .35;
      if (c.el.classList.contains('hi') !== hi) c.el.classList.toggle('hi', hi);
    });

    /* the window (step 8): the blue full stop after "looking for" opens into section 5 */
    var mw = k === 7 ? mo(G, 7) : 0;
    if (mw > 0 && !dotR && dot) {
      var cr = dot.getBoundingClientRect();
      dotR = { x: cr.left + cr.width / 2, y: cr.top + cr.height / 2, r: cr.width / 2 };
    } else if (mw === 0) dotR = null;
    win.classList.toggle('on', mw > 0 && !!dotR);
    if (dot) dot.style.visibility = mw > 0 && dotR ? 'hidden' : '';
    if (mw > 0 && dotR) {
      var e = io(mw), far = Math.sqrt(Math.pow(Math.max(dotR.x, W - dotR.x), 2) + Math.pow(Math.max(dotR.y, H - dotR.y), 2)) + 2;
      win.style.clipPath = 'circle(' + lerp(dotR.r, far, e).toFixed(1) + 'px at ' + dotR.x.toFixed(1) + 'px ' + dotR.y.toFixed(1) + 'px)';
      win.style.setProperty('--cpo', clamp((e - .6) / .4).toFixed(3));
    }
  }

  function syncDeck(s) {
    var f = deck && $('.n-pc[data-pos="0"]', deck); if (!f) return;
    var r = f.getBoundingClientRect();
    if (r.width > 20) { dX = r.left + r.width / 2; dY = r.top + r.height / 2 + s; dS = r.width / cw; }
    var b = $(':scope > b', f), nm = b ? b.textContent.split(',')[0].trim() : '';
    var a = C.filter(function (c) { return c.n === nm; })[0], z = C.filter(function (c) { return c.six === 0; })[0];
    if (a && z && a !== z) { var t = a.six; a.six = z.six; z.six = t; t = a.w; a.w = z.w; z.w = t; a.last = z.last = ''; }
    t7T = aimTop(); t7 = t7T;
  }

  function filmAndWords(G, k, f) {
    /* section 2: the film and its heading */
    var fin = k === 0 ? f : 1, fout = k >= 1 ? mo(G, 1) : 0, fo = clamp(fout / .6);
    var fop = (k === 0 ? .35 + .65 * io(fin) : 1) * (1 - io(fo));
    st.style.setProperty('--f-o', fop.toFixed(3));
    st.style.setProperty('--f-s', ((k === 0 ? .93 + .07 * io(fin) : 1) - .06 * io(fo)).toFixed(4));
    st.style.setProperty('--f-y', (-70 * io(fo)).toFixed(1) + 'px');
    st.style.setProperty('--w-o', (1 - io(clamp(fout / .4))).toFixed(3));
    st.style.setProperty('--w-y', (-40 * io(clamp(fout / .4))).toFixed(1) + 'px');
    var still = fop > .999 && (k === 0 ? f > .999 : fo < .0005);
    if (film.classList.contains('mv') === still) film.classList.toggle('mv', !still);
    var fd = fop < .01 ? 'none' : '';
    if (film.style.display !== fd) film.style.display = fd;      /* hidden = the film pauses itself */
    if (wy.style.visibility !== (fop < .01 ? 'hidden' : '')) wy.style.visibility = fop < .01 ? 'hidden' : '';

    /* words */
    groups.forEach(function (g) {
      var mi = g.a <= 1 ? 1 : mo(G, g.a - 1), mOut = G >= g.b - 1 ? mo(G, g.b - 1) : 0, n = g.els.length;
      if (G < g.a - 1) mi = 0;
      g.els.forEach(function (e, j) {
        if (g.btn) {          /* the three intents: a short rise and fade */
          var v = clamp((mi - .4 - j * .1) / .3), o = clamp((mOut - j * .05) / .25), op = v * (1 - o);
          var key = op < .003 ? 'x' : op.toFixed(3) + ',' + v.toFixed(3) + ',' + o.toFixed(3);
          if (key === e.__l) return; e.__l = key;
          if (key === 'x') { e.style.opacity = '0'; e.style.transform = ''; return; }
          e.style.opacity = op.toFixed(3);
          var y = (1 - v) * 18 - o * 18;
          e.style.transform = Math.abs(y) > .1 ? 'translate3d(0,' + y.toFixed(1) + 'px,0)' : '';
          return;
        }
        /* words: rise up into their window one after another, and leave the same way, upwards */
        var vi = clamp((mi - .3 - j * (.3 / n)) / .34), vo = clamp((mOut - j * (.22 / n)) / .3);
        var yy = (1 - ease(vi)) * 120 - ease(vo) * 120;
        var k2 = vi <= 0 || vo >= 1 ? 'x' : yy.toFixed(1);
        if (k2 === e.__l) return; e.__l = k2;
        if (k2 === 'x') { e.style.opacity = '0'; e.style.transform = 'translate3d(0,120%,0)'; return; }
        e.style.opacity = '';
        e.style.transform = Math.abs(yy) > .05 ? 'translate3d(0,' + yy + '%,0)' : '';
      });
    });
    $$('.cs-s', dk).forEach(function (s) {
      var on = G > s.__g[0].a - 1 && G < Math.min(s.__g[0].b, 8.01);
      if (s.classList.contains('on') !== on) s.classList.toggle('on', on);
    });
  }
  function ease(t) { return 1 - Math.pow(1 - t, 3); }

  /* ---- the loop: the page scroll, eased a little so the motion is smooth on any mouse ---- */
  var Gt = 0, Gs = 0, raf = 0, lt = 0;
  function aim() { var s = scrollY; return s < dkTop ? (dkTop > 0 ? s / dkTop : 1) : Math.min(8, 1 + (s - dkTop) / L); }
  function frame(t) {
    raf = 0; if (!live) return;
    Gt = aim();
    var dt = lt ? Math.min(64, t - lt) : 16; lt = t;
    Gs += (Gt - Gs) * (1 - Math.exp(-dt / 70));
    if (Math.abs(Gt - Gs) < .0008 || Math.abs(Gt - Gs) > 2.5) Gs = Gt;
    t7 += (t7T - t7) * (1 - Math.exp(-dt / 140));
    if (Math.abs(t7T - t7) < .002) t7 = t7T;
    render(Gs);
    if (Gs !== Gt || t7 !== t7T) raf = requestAnimationFrame(frame); else lt = 0;
  }
  function queue() { if (!raf && live) raf = requestAnimationFrame(frame); }

  /* ---- on / off: Normal mode only (lv.js sets body.lv), screens tall enough for the stage ---- */
  function want() { return B.classList.contains('lv') && !B.classList.contains('genz') && innerHeight >= 460; }
  function setLive() {
    var w = want();
    if (w === live) { if (live) { measure(); Gs = Gt = aim(); render(Gs); } return; }
    live = w;
    dk.classList.toggle('cs-live', live); B.classList.toggle('cs-on', live);
    if (live) { measure(); Gs = Gt = aim(); lastPast = null; render(Gs); }
    else {
      lay.classList.remove('on'); B.classList.remove('cs-hide'); st.style.visibility = ''; dk.style.height = '';
      if (deck) deck.classList.remove('cs-gone');
      film.style.display = ''; wy.style.visibility = '';
      $$('.w, .cs-in button', dk).forEach(function (e) { e.style.opacity = e.style.filter = e.style.transform = ''; e.__l = ''; });
    }
  }
  addEventListener('scroll', queue, { passive: true });
  var rt = 0;
  addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(setLive, 120); });
  addEventListener('load', setLive);
  var lastD = B.classList.contains('lvd');   /* Light <-> Dark: copy section 5's heading again in the new colours */
  new MutationObserver(function () {
    var d = B.classList.contains('lvd');
    if (want() !== live || d !== lastD) { lastD = d; setTimeout(setLive, 30); }
  }).observe(B, { attributes: true, attributeFilter: ['class'] });
  if (window.ResizeObserver) { var ro = 0; new ResizeObserver(function () { clearTimeout(ro); ro = setTimeout(setLive, 150); }).observe(document.getElementById('nm') || B); }
  setTimeout(setLive, 9000);
  setLive();
})();
