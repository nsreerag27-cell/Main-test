/* =====================================================================
   OUR STORY · V133 scroll story engine
   One pinned stage (#osg). Scrolling moves a single number P (in "screens"); every scene, the heart,
   the hourglass and each transition is drawn from P, so it plays forwards and backwards exactly.
   P is eased towards the real scroll position each frame, so the motion stays smooth.
   - The heart (the site's blue) travels from scene to scene and becomes the dot of the dotless i's (.hi).
     When it moves on, a plain dot stays behind. Each landing leaves a soft ring (like the reference).
   - Scene 2: the 8 of "28" is an hourglass of tiny hearts: it flips, the hearts form a heart and drain.
   - Into scene 3 the camera dives into the neck of the 8; one falling heart becomes our guide.
   Reduced motion: nothing here runs; the page stays a plain stacked story.
   ===================================================================== */
(function () {
  'use strict';
  var H = document.documentElement, ost = document.getElementById('ost'), stage = document.getElementById('osg');
  if (!ost || !stage || !window.requestAnimationFrame) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  H.classList.add('osx');

  var scenes = [].slice.call(stage.querySelectorAll('.osc')), N = scenes.length;
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var c01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  var eio = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var eo = function (t) { return 1 - Math.pow(1 - t, 3); };
  var ei = function (t) { return t * t * t; };
  var eoq = function (t) { return 1 - (1 - t) * (1 - t); };
  var efs = function (t) { return 1 - Math.pow(1 - t, 2.2); };   // fast start: the screen visibly moves the moment a step begins
  var eiq = function (t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };   // gentle in-out for the heart's flights

  /* ---------- timing (units = one screen of scrolling) ---------- */
  var TT = { none: 0, whip: .5, dive: 1.05, wave: .62, iris: .62, shutters: .6, line: .6, flip: .62, split: .56, doors: .72 };
  var RISE = { none: 0, whip: .2, dive: .8, wave: .5, iris: .62, shutters: .62, line: .62, flip: .5, split: .6, doors: .66 };
  var S = [], T = [], L = [], total = 0;
  scenes.forEach(function (sc, i) {
    var tx = sc.getAttribute('data-tx') || 'whip';
    sc._tx = tx; sc._c = sc.getAttribute('data-c');
    var t = tx in TT ? TT[tx] : .5, len = t + (i === 1 ? 1.15 : .66);
    if (i === 0) len = .6;
    if (i === N - 1) len = t + .95;
    S.push(total); T.push(t); L.push(len); total += len;
  });

  /* ---------- split headings into words that rise out of a mask; dotless i's ---------- */
  function split(el) {
    var kids = [].slice.call(el.childNodes), out = [], cur = null;
    el.textContent = '';
    function open() {
      if (cur) return;
      var m = document.createElement('span'); m.className = 'wm';
      cur = document.createElement('span'); cur.className = 'wi';
      m.appendChild(cur); el.appendChild(m); out.push(cur);
    }
    kids.forEach(function (n) {
      if (n.nodeType === 3) {
        n.nodeValue.split(/(\s+)/).forEach(function (p) {
          if (!p) return;
          if (/^\s+$/.test(p)) { cur = null; el.appendChild(document.createTextNode(' ')); }
          else { open(); cur.appendChild(document.createTextNode(p)); }
        });
      } else if (n.nodeName === 'BR') { cur = null; el.appendChild(n); }
      else { open(); cur.appendChild(n); }
    });
    return out;
  }
  scenes.forEach(function (sc) {
    var h = sc.querySelector('.oh');
    sc._w = [];
    if (h) {
      if (!h.getAttribute('aria-label') && !sc.getAttribute('aria-label')) h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim());
      if (h.classList.contains('o28')) {
        sc._w = split(h.querySelector('.sm'));
        var big = h.querySelector('.big'), m = document.createElement('span'), w = document.createElement('span');
        m.className = 'wm'; w.className = 'wi';
        while (big.firstChild) w.appendChild(big.firstChild);
        m.appendChild(w); big.appendChild(m); sc._w.push(w);
      } else sc._w = split(h);
    }
    sc._hi = [].slice.call(sc.querySelectorAll('.hi'));
    sc._hi.forEach(function (b) { b.textContent = 'ı'; });
    sc._fade = [].slice.call(sc.querySelectorAll('.oc > .ob, .oc > .ol, .oc > .oty, .oc > .oend'));
  });
  var eightEl = stage.querySelector('.eight');
  if (eightEl) eightEl.style.color = 'transparent';

  /* ---------- the heart, rings, overlays, hourglass canvas ---------- */
  var HP = 'M12 21.2C5.2 15.6 1 11.8 1 7.1 1 3.7 3.6 1 7 1c2.1 0 3.9 1.1 5 2.8C13.1 2.1 14.9 1 17 1c3.4 0 6 2.7 6 6.1 0 4.7-4.2 8.5-11 14.1z';
  function mkHeart() {
    var d = document.createElement('div'); d.className = 'ohrt'; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = '<i><svg viewBox="0 0 24 22"><path d="' + HP + '"/></svg></i>';
    stage.appendChild(d); return d;
  }
  var heart = mkHeart(), heart2 = mkHeart();
  var rings = [0, 1, 2, 3].map(function () { var r = document.createElement('i'); r.className = 'orng'; r.setAttribute('aria-hidden', 'true'); stage.appendChild(r); return r; });
  var ringN = 0;
  function ring(x, y, s) {
    var r = rings[ringN++ % rings.length];
    r.classList.remove('go'); void r.offsetWidth;
    r.style.setProperty('--x', x + 'px'); r.style.setProperty('--y', y + 'px'); r.style.setProperty('--r', Math.max(5, s * .55).toFixed(1));
    r.classList.add('go');
  }
  function bump(h) { var i = h.firstChild; i.classList.remove('land'); void i.offsetWidth; i.classList.add('land'); }
  function ov(cls) { var d = document.createElement('div'); d.className = 'otx ' + (cls || ''); stage.appendChild(d); return d; }
  var panel = ov(), panel2 = ov(), bars = [0, 1, 2, 3, 4, 5].map(function () { return ov(); });
  var cv = document.createElement('canvas'); cv.className = 'ohg'; cv.setAttribute('aria-hidden', 'true'); stage.appendChild(cv);
  var cx2 = cv.getContext('2d');

  /* ---------- measuring: font metrics (where the dot of an i sits), targets, hourglass ---------- */
  var DB = null, W = 0, VH = 0, DPR = 1, M = null, TG = [], G = null, lineRect = null, dotsCv = null;
  function fontMetrics() {
    var fs = 200, c = document.createElement('canvas'); c.width = 420; c.height = 420;
    var x = c.getContext('2d', { willReadFrequently: true });
    x.font = '700 ' + fs + 'px "Mona Sans"'; x.textBaseline = 'alphabetic';
    function ink(ch) { x.clearRect(0, 0, 420, 420); x.fillStyle = '#000'; x.fillText(ch, 110, 300); return x.getImageData(0, 0, 420, 420).data; }
    var a = ink('i'), b = ink('ı'), mnx = 1e9, mxx = -1, mny = 1e9, mxy = -1;
    for (var y = 0; y < 420; y++) for (var k = 0; k < 420; k++) {
      var p = (y * 420 + k) * 4 + 3;
      if (a[p] > 120 && b[p] < 30) { if (k < mnx) mnx = k; if (k > mxx) mxx = k; if (y < mny) mny = y; if (y > mxy) mxy = y; }
    }
    var mi = x.measureText('ı'), adv = mi.width;
    var asc = mi.fontBoundingBoxAscent || fs * .93, desc = mi.fontBoundingBoxDescent || fs * .24;
    var mo = x.measureText('o');
    // the "28" is set lighter (weight 520): its digit height and stem width shape the hourglass
    x.font = '430 ' + fs + 'px "Mona Sans"';
    var m8 = x.measureText('8');
    var l = ink('l'), row = Math.round(300 - fs * .3), sw = 0;
    for (var q = 0; q < 420; q++) if (l[(row * 420 + q) * 4 + 3] > 120) sw++;
    if (mxx < 0) { mnx = 110 + adv * .3; mxx = 110 + adv * .7; mny = 300 - fs * .74; mxy = 300 - fs * .6; }
    return {
      dx: ((mnx + mxx) / 2 - 110 - adv / 2) / fs, dyB: ((mny + mxy) / 2 - 300) / fs, dd: (mxx - mnx + 1) / fs,
      asc: asc / fs, desc: desc / fs, h8: (m8.actualBoundingBoxAscent || fs * .72) / fs, xh: (mo.actualBoundingBoxAscent || fs * .53) / fs, sw: (sw || fs * .13) / fs
    };
  }
  function baseTop(lh) { return (lh - M.asc - M.desc) / 2 + M.asc; }   // baseline, in em, from the top of an inline-block
  function rel(el) { var r = el.getBoundingClientRect(), s = stage.getBoundingClientRect(); return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height }; }
  function fsOf(el) { return parseFloat(getComputedStyle(el).fontSize); }
  var HDR = { dx: 0, dy: 0 };
  function measure() {
    W = stage.clientWidth; VH = stage.clientHeight; DPR = Math.min(2, window.devicePixelRatio || 1);
    ost.style.height = Math.round((total + 1) * VH) + 'px';
    if (!M) M = fontMetrics();
    var lh = 1.03, dy = baseTop(lh) + M.dyB;
    stage.style.setProperty('--dx', M.dx.toFixed(4)); stage.style.setProperty('--dy', dy.toFixed(4)); stage.style.setProperty('--dd', M.dd.toFixed(4));
    // lay every scene out at rest, read positions, then put things back
    stage.classList.add('osm');
    var saved = scenes.map(function (sc) {
      var o = { v: sc.style.visibility, t: sc.style.transform, c: sc.style.clipPath, f: sc.style.filter, o: sc.style.opacity, oc: sc.firstElementChild ? null : null };
      sc.style.visibility = 'visible'; sc.style.transform = 'none'; sc.style.clipPath = 'none'; sc.style.filter = 'none'; sc.style.opacity = '1';
      var oc = sc.querySelector('.oc'); o.ocT = oc.style.transform; oc.style.transform = 'none';
      o.w = sc._w.map(function (w) { var t = w.style.transform; w.style.transform = 'none'; return t; });
      return o;
    });
    TG = scenes.map(function (sc, i) {
      var list = sc._hi.map(function (b) {
        var r = rel(b), f = fsOf(b);
        return { x: r.x + r.w / 2 + M.dx * f, y: r.y + dy * f, s: Math.max(9, M.dd * f * 1.75), el: b, k: 'hi' };
      });
      if (sc.classList.contains('o28s')) {
        // an "8" drawn like a real one: two loops joined by two strokes that cross in an X at the waist (a funnel)
        // the crossing strokes meet each loop at a tangent, so the outline flows: cos(dl) = 2 Ri / (distance between centres)
        var e = eightEl, r = rel(e), f = fsOf(e), h8 = M.h8 * f, sw = M.sw * f, yB = r.y + baseTop(.86) * f, dl = 34 * Math.PI / 180;
        var Ri = (h8 - sw) / (2 / Math.cos(dl) + 2), Dc = 2 * Ri / Math.cos(dl), cxx = r.x + r.w / 2, cy1 = yB - h8 + sw / 2 + Ri;
        G = { cx: cxx, cy1: cy1, cy2: cy1 + Dc, Ri: Ri, Ro: Ri + sw / 2, Rb: Ri - sw / 2, sw: sw, dl: dl, ny: cy1 + Dc / 2, g: Math.max(2.5, sw * .3) };
        list = [{ x: G.cx, y: G.cy1, s: 8, k: 'absorb' }];
      }
      if (sc.classList.contains('o-ln')) {
        var ln = sc.querySelector('.oln'), lr = rel(ln), s0 = list[0] ? list[0].s : 14;
        lineRect = lr;
        list.unshift({ x: lr.x + lr.w, y: lr.y - s0 * .45, s: s0, k: 'roll' });
        list.unshift({ x: lr.x, y: lr.y - s0 * .45, s: s0, k: 'hi0' });
      }
      if (sc.classList.contains('o-no')) {
        var sq = sc.querySelector('.sq'), qr = rel(sq), qf = fsOf(sq), s1 = list[0] ? list[0].s : 14;
        list.unshift({ x: qr.x + qr.w / 2, y: qr.y + (baseTop(1.03) - M.xh) * qf - s1 * .42, s: s1, k: 'sq', el: sq });
      }
      if (sc.classList.contains('o-dots')) {   // the 1,000 dots sit as a band under the words
        var ob = rel(sc.querySelector('.ob')), ocr = rel(sc.querySelector('.oc')), top0 = ob.y + ob.h + 34;
        DB = { x: ocr.x, w: Math.min(ocr.w, 820), y: top0, h: Math.max(0, Math.min(170, VH - top0 - 34)) };
      }
      if (sc.classList.contains('o-end')) {
        var sl = sc.querySelector('.slot'), sr = rel(sl);
        list.push({ x: sr.x + sr.w / 2, y: sr.y + sr.h / 2, s: sr.w, k: 'slot', el: sc.querySelector('.ojoin') });
      }
      return list;
    });
    scenes.forEach(function (sc, i) {
      var o = saved[i];
      sc.style.visibility = o.v; sc.style.transform = o.t; sc.style.clipPath = o.c; sc.style.filter = o.f; sc.style.opacity = o.o;
      sc.querySelector('.oc').style.transform = o.ocT;
      sc._w.forEach(function (w, k) { w.style.transform = o.w[k]; });
    });
    stage.classList.remove('osm');
    // hop schedule: when the heart lands on / leaves each target
    TG.forEach(function (list, i) {
      var t = i === 0 ? 0 : T[i] + .1, prevEnd = t;
      list.forEach(function (p, k) {
        if (k === 0) { p.arr = t; p.st = 0; }
        else { var hd = p.k === 'roll' ? .17 : p.k === 'slot' ? .13 : .085; p.st = prevEnd + .035; p.arr = p.st + hd; }
        prevEnd = p.arr;
      });
      list.forEach(function (p, k) { p.dep = list[k + 1] ? list[k + 1].st : 1e9; });
    });
    // No dead scroll distance: each scene is only as long as its own motion (transition, words, heart hops, effects),
    // and each resting point is the very end of a scene, so the next scroll changes the screen straight away.
    var tot = 0;
    TG.forEach(function (list, i) {
      var la = list.length ? list[list.length - 1].arr : T[i] + .3;
      var len = i === 0 ? .02 : i === 1 ? T[1] + 1.15 : Math.max(T[i] + .6, la + .1);
      S[i] = tot; L[i] = len; tot += len;
      scenes[i]._rest = len - .02;
    });
    total = tot;
    ost.style.height = Math.round((total + 1) * VH) + 'px';
    // canvases
    cv.width = Math.round(W * DPR); cv.height = Math.round(VH * DPR);
    dotsCv = stage.querySelector('.odf');
    if (dotsCv) { dotsCv.width = Math.round(W * DPR); dotsCv.height = Math.round(VH * DPR); dotsCv._u = -1; }
    readColours();
    lastLand = ''; dirty = true;
    if (typeof buildStops === 'function') buildStops();
  }
  var COL = {};
  function readColours() {
    var cs = getComputedStyle(document.body);
    ['--bg', '--ink', '--hc', '--bd', '--yl', '--mn', '--pk', '--mute'].forEach(function (k) { COL[k] = cs.getPropertyValue(k).trim(); });
    panel.style.background = COL['--hc'];
  }

  /* ---------- scroll position -> P ---------- */
  var P = 0, intro = 0, introT0 = 0, raf = 0, lastT = 0, dirty = true;
  function targetP() { var top = ost.getBoundingClientRect().top; return clamp(-top / Math.max(1, VH), 0, total - .0001); }
  function sceneAt(p) { for (var i = N - 1; i >= 0; i--) if (p >= S[i]) return i; return 0; }

  /* ---------- the heart's path ---------- */
  function arc(a, b, t, hgt) {
    var e = eiq(t);
    return { x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e) - hgt * 4 * t * (1 - t), s: lerp(a.s, b.s, e) };
  }
  function hopH(a, b) { var d = Math.hypot(b.x - a.x, b.y - a.y); return Math.min(170, d * .32 + b.s * 1.4); }
  function endOf(i) { var l = TG[i]; return l && l.length ? l[l.length - 1] : { x: W / 2, y: VH / 2, s: 14 }; }
  // returns {x,y,s,o,land:index or -1}
  function heartAt(i, u) {
    var list = TG[i], tx = scenes[i]._tx;
    if (!list || !list.length) return { o: 0 };
    var t0 = list[0];
    if (i === 0) {   // first screen: on load the heart drops onto "did", then hops onto "build"
      var it = intro;
      if (it < .34) { var e = c01(it / .34), y = lerp(-40, t0.y, e * e); return { x: t0.x, y: y, s: t0.s, o: c01(it / .08), land: -1 }; }
      if (list[1] && it >= .5) {
        if (it < .7) { var p = arc(t0, list[1], (it - .5) / .2, hopH(t0, list[1])); p.o = 1; p.land = -1; return p; }
        return { x: list[1].x, y: list[1].y, s: list[1].s, o: 1, land: 1 };
      }
      return { x: t0.x, y: t0.y, s: t0.s, o: 1, land: 0 };
    }
    var from = endOf(i - 1);
    if (u < t0.arr) {
      if (tx === 'iris') return { o: 0 };
      if (tx === 'dive') {
        var a0 = T[i] * .66;
        if (u < a0) return { o: 0 };
        var q = c01((u - a0) / (t0.arr - a0));
        return { x: lerp(W * .5, t0.x, eo(q)), y: lerp(-VH * .08, t0.y, q * q), s: lerp(Math.min(64, W * .06), t0.s, eo(q)), o: 1, land: -1 };
      }
      if (i === 2) return { o: 0 };
      var st = tx === 'flip' ? T[i] * .3 : .04;
      if (u < st) return { x: from.x, y: from.y, s: from.s, o: 1, land: -1 };
      var r = arc(from, t0, c01((u - st) / (t0.arr - st)), hopH(from, t0) + 40);
      r.o = t0.k === 'absorb' ? 1 - c01((u - st) / (t0.arr - st) * 1.4 - .4) : 1;
      if (t0.k === 'absorb') r.s *= 1 - .6 * c01((u - st) / (t0.arr - st));
      r.land = -1; return r;
    }
    if (t0.k === 'absorb') return { o: 0 };
    for (var k = list.length - 1; k >= 0; k--) {
      var p2 = list[k];
      if (u >= p2.arr) return { x: p2.x, y: p2.y, s: p2.s, o: p2.k === 'slot' ? 0 : 1, land: k };
      if (u >= p2.st && k > 0) {
        var pr = list[k - 1], tt = (u - p2.st) / (p2.arr - p2.st);
        if (p2.k === 'roll') { var e2 = eio(tt); return { x: lerp(pr.x, p2.x, e2), y: pr.y, s: pr.s, o: 1, land: -1, roll: e2 }; }
        var r2 = arc(pr, p2, tt, hopH(pr, p2)); r2.o = 1; r2.land = -1;
        if (p2.k === 'slot') r2.s = lerp(pr.s, p2.s * .9, eio(tt));
        return r2;
      }
    }
    return { x: t0.x, y: t0.y, s: t0.s, o: 1, land: 0 };
  }
  function placeHeart(h, p) {
    if (!p || !p.o) { h.style.opacity = '0'; return; }
    h.style.opacity = p.o.toFixed(3);
    var sc = p.s / 24;
    h.style.transform = 'translate3d(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px,0) scale(' + sc.toFixed(3) + ')';
  }

  /* ---------- the hourglass (scene 2) and the dive (into scene 3) ---------- */
  var grain = null;
  function grainPattern() {
    var c = document.createElement('canvas'), n = 24; c.width = c.height = n;
    var x = c.getContext('2d'); x.fillStyle = COL['--hc']; x.fillRect(0, 0, n, n);
    var rnd = 7; function r() { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; }
    for (var k = 0; k < 70; k++) { x.fillStyle = r() > .5 ? 'rgba(255,255,255,.28)' : 'rgba(20,10,80,.22)'; x.beginPath(); x.arc(r() * n, r() * n, .5 + r() * .9, 0, 6.3); x.fill(); }
    return cx2.createPattern(c, 'repeat');
  }
  function heartPath(c, x, y, s) {   // a heart of width s, centred on (x,y)
    var k = s / 24, X = function (v) { return x + (v - 12) * k; }, Y = function (v) { return y + (v - 11) * k; };
    c.moveTo(X(12), Y(21.2));
    c.bezierCurveTo(X(5.2), Y(15.6), X(1), Y(11.8), X(1), Y(7.1));
    c.bezierCurveTo(X(1), Y(3.7), X(3.6), Y(1), X(7), Y(1));
    c.bezierCurveTo(X(9.1), Y(1), X(10.9), Y(2.1), X(12), Y(3.8));
    c.bezierCurveTo(X(13.1), Y(2.1), X(14.9), Y(1), X(17), Y(1));
    c.bezierCurveTo(X(20.4), Y(1), X(23), Y(3.7), X(23), Y(7.1));
    c.bezierCurveTo(X(23), Y(11.8), X(18.8), Y(15.6), X(12), Y(21.2));
    c.closePath();
  }
  // the inside of a bowl (round part + the funnel down to the neck), for clipping the sand
  function bowl(c, top) {
    var cy = top ? G.cy1 : G.cy2, sg = top ? 1 : -1, sn = Math.sin(G.dl), cs = Math.cos(G.dl);
    c.beginPath(); c.arc(G.cx, cy, G.Rb + .6, 0, 6.2832);
    c.moveTo(G.cx - G.Rb * sn, cy + sg * G.Rb * cs); c.lineTo(G.cx + G.Rb * sn, cy + sg * G.Rb * cs); c.lineTo(G.cx, G.ny - sg * G.sw * .55); c.closePath();
  }
  function eightPath(c) {
    var d = G.dl, h = Math.PI / 2;
    c.beginPath();
    c.arc(G.cx, G.cy1, G.Ri, h + d, h * 5 - d, false);             // top loop, open at the bottom
    c.lineTo(G.cx - G.Ri * Math.sin(d), G.cy2 - G.Ri * Math.cos(d)); // stroke crossing down-left
    c.arc(G.cx, G.cy2, G.Ri, h * 3 - d, -h + d, true);              // bottom loop, open at the top
    c.closePath();                                                   // stroke crossing back up-left
  }
  // u = position inside scene 2; dq = dive progress (0..1) or -1
  function drawGlass(u, dq, now) {
    if (!G) return;
    var c = cx2, t = T[1];
    var f = eiq(c01((u - (t + .06)) / .34));                // flip 0..1
    var settle = c01((u - (t + .42)) / .12);
    var d = c01((u - (t + .52)) / .62) * .62;                 // drain (some sand stays for the dive)
    if (dq >= 0) { f = 1; settle = 1; d = .62; }
    var z = 1, Cx = G.cx, Cy = G.ny;
    if (dq >= 0) {
      var zmax = Math.max(40, W * 1.5 / G.g);
      z = Math.exp(Math.log(zmax) * Math.pow(dq, 1.7));
      var mv = efs(c01(dq / .4));
      Cx = lerp(G.cx, W / 2, mv); Cy = lerp(G.ny, VH * .5, mv);
      Cy = lerp(Cy, -VH * .65, eio(c01((dq - .62) / .38)));
    }
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    c.setTransform(DPR * z, 0, 0, DPR * z, DPR * (Cx - G.cx * z), DPR * (Cy - G.ny * z));
    if (!grain) grain = grainPattern();
    var ink = COL['--ink'], bg = COL['--bg'];
    var sand = z > 3 ? COL['--hc'] : grain;   // close up, the grain texture is replaced by the plain colour (cheap to draw)
    var wallA = dq >= 0 ? 1 - c01((dq - .76) / .16) : 1;   // at the very end the walls fade, leaving white and falling hearts
    if (G.Ri * Math.sin(G.dl) * z > 1.3 * Math.max(W, VH)) { nearView(c, z, Cx, Cy, now, dq, wallA); return; }
    // sand
    c.save();
    if (f < 1) {
      var fk0 = 1 - .22 * Math.sin(Math.PI * f);
      c.translate(G.cx, G.ny); c.rotate(Math.PI * f); c.scale(fk0, fk0); c.translate(-G.cx, -G.ny);
      bowl(c, false); c.clip();
      c.fillStyle = grain; c.fillRect(G.cx - G.Ro, G.cy2 - G.Rb * .05, G.Ro * 2, G.Ro * 2);
    } else {
      // top: the hearts settle into a heart, then drain through the neck
      c.save();
      bowl(c, true); c.clip();
      var tipY = G.ny - G.sw * .5, hs = (tipY - (G.cy1 - G.Rb * .78)) * 24 / 20.2, hy = tipY - hs * (21.2 - 11) / 24 - 0;
      var topY = hy - hs * 10 / 24, lvl = lerp(topY, tipY, d);
      c.globalAlpha = settle;
      c.beginPath(); heartPath(c, G.cx, hy, hs); c.clip();
      c.fillStyle = sand; c.fillRect(G.cx - G.Ro, lvl, G.Ro * 2, tipY - lvl + 2);
      c.globalAlpha = 1 - settle;
      c.restore();
      if (settle < 1) {   // the flipped sand, just before it settles
        c.save(); c.globalAlpha = 1 - settle;
        bowl(c, true); c.clip();
        c.fillStyle = grain; c.fillRect(G.cx - G.Ro, G.cy1 - G.Ro, G.Ro * 2, G.Ro * 1.05);
        c.restore();
      }
      // bottom pile
      if (d > 0) {
        c.save(); bowl(c, false); c.clip();
        var by = G.cy2 + G.Rb, pt = by - G.Rb * 1.0 * d;
        c.fillStyle = sand; c.beginPath(); c.moveTo(G.cx - G.Ro, by + 2); c.lineTo(G.cx - G.Ro, pt + G.Rb * .12 * d);
        c.quadraticCurveTo(G.cx, pt - G.Rb * .22 * d, G.cx + G.Ro, pt + G.Rb * .12 * d); c.lineTo(G.cx + G.Ro, by + 2); c.fill();
        c.restore();
      }
    }
    c.restore();
    // the glass: an 8 drawn as two loops crossing at the neck (it shrinks a little while it turns, so it clears the 2)
    c.save();
    var fk = 1 - .22 * Math.sin(Math.PI * f);
    c.translate(G.cx, G.ny); c.rotate(Math.PI * f); c.scale(fk, fk); c.translate(-G.cx, -G.ny);
    c.strokeStyle = ink; c.lineWidth = G.sw; c.lineJoin = 'round'; c.globalAlpha = wallA;
    eightPath(c); c.stroke(); c.globalAlpha = 1;
    var nh = G.sw / Math.cos(G.dl) * .62;
    c.fillStyle = bg; c.fillRect(G.cx - G.g / 2, G.ny - nh, G.g, nh * 2);   // the neck: a narrow gap through the X
    c.restore();
    if (f >= 1 && d > 0) stream(c, z, Cx, Cy, now, dq, d);
  }
  // close up (deep in the dive): only the crossing strokes near the neck are on screen, so draw just those
  function nearView(c, z, Cx, Cy, now, dq, wallA) {
    var sn = Math.sin(G.dl), cs = Math.cos(G.dl), ax = G.Ri * sn, ay1 = G.cy1 + G.Ri * cs, ay2 = G.cy2 - G.Ri * cs;
    var tipY = G.ny - G.sw * .5, hs = (tipY - (G.cy1 - G.Rb * .78)) * 24 / 20.2, hy = tipY - hs * 10.2 / 24, lvl = lerp(hy - hs * 10 / 24, tipY, .62);
    c.fillStyle = COL['--hc'];
    c.beginPath(); c.moveTo(G.cx, tipY); c.lineTo(G.cx - (tipY - lvl) * 1.6, lvl); c.lineTo(G.cx + (tipY - lvl) * 1.6, lvl); c.closePath(); c.fill();
    c.strokeStyle = COL['--ink']; c.lineWidth = G.sw; c.lineCap = 'butt'; c.globalAlpha = wallA;
    var ex = 4, X = function (x) { return G.cx + (x - G.cx) * ex; }, Y = function (y) { return G.ny + (y - G.ny) * ex; };   // long enough to leave the screen
    c.beginPath(); c.moveTo(X(G.cx - ax), Y(ay1)); c.lineTo(X(G.cx + ax), Y(ay2)); c.moveTo(X(G.cx + ax), Y(ay1)); c.lineTo(X(G.cx - ax), Y(ay2)); c.stroke();
    c.globalAlpha = 1;
    var nh = G.sw / cs * .62;
    c.fillStyle = COL['--bg']; c.fillRect(G.cx - G.g / 2, G.ny - nh, G.g, nh * 2);
    stream(c, z, Cx, Cy, now, dq, .62);
  }
  // falling hearts through the neck (time-based, so they keep falling while you read)
  function stream(c, z, Cx, Cy, now, dq, d) {
    {
      var tm = now / 1000, n = dq >= 0 ? Math.round(16 + 30 * c01(dq * 1.4)) : 9;
      var y0 = G.ny - G.sw * .3, y1 = G.cy2 + G.Rb - G.Rb * d;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = COL['--hc'];
      for (var k = 0; k < n; k++) {
        var ph = (tm * (dq >= 0 ? .55 : 1.4) + k / n + (k * 0.618) % 1 * .3) % 1;
        var jx = ((k * 0.754877) % 1 - .5) * G.g * (dq >= 0 ? .85 : .5);
        var wy = lerp(y0, dq >= 0 ? lerp(y1, y0 + VH * 3 / z + G.Rb, c01((z - 3) / 6)) : y1, ph * ph);
        var wx = G.cx + jx;
        var sx = (Cx + (wx - G.cx) * z), sy = (Cy + (wy - G.ny) * z);
        var size = clamp(G.g * .42 * z, 3, dq >= 0 ? Math.min(58, W * .05) : 6);
        if (sy < -60 || sy > VH + 60) continue;
        c.beginPath(); heartPath(c, sx * DPR, sy * DPR, size * DPR); c.fill();
      }
    }
  }

  /* ---------- 1,000 dots, ten picked (scene 4) ---------- */
  var picks = (function () { var s = 11, o = [], r = function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; while (o.length < 10) { var v = Math.floor(r() * 1000); if (o.indexOf(v) < 0) o.push(v); } return o; })();
  function drawDots(u, i) {
    if (!dotsCv) return;
    var key = Math.round(u * 400);
    if (dotsCv._u === key) return; dotsCv._u = key;
    var c = dotsCv.getContext('2d'), wide = false;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, dotsCv.width, dotsCv.height);
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (!DB || DB.h < 40) return;
    var bx = DB.x, bw = DB.w, by = DB.y, bh = DB.h;
    var cols = Math.round(Math.sqrt(1000 * bw / bh)), rows = Math.ceil(1000 / cols), gx = bw / cols, gy = bh / rows, r0 = Math.min(gx, gy) * .2;
    var rs = T[i] * RISE[scenes[i]._tx], a = c01((u - rs) / .3), b = eo(c01((u - (T[i] + .12)) / .18)), out = eio(c01((u - (T[i] + .32)) / .28));
    var ink = COL['--ink'];
    c.fillStyle = ink;
    for (var n = 0; n < 1000; n++) {
      if (picks.indexOf(n) >= 0) continue;
      var col = n % cols, row = Math.floor(n / cols), ap = c01(a * 1.6 - (col / cols) * .6);
      if (ap <= 0) continue;
      c.globalAlpha = .2 * ap * (1 - out * .45);
      c.beginPath(); c.arc(bx + (col + .5) * gx, by + (row + .5) * gy, r0, 0, 6.2832); c.fill();
    }
    c.fillStyle = COL['--hc'];
    picks.forEach(function (n, j) {
      var col = n % cols, row = Math.floor(n / cols), ap = c01(a * 1.6 - (col / cols) * .6);
      var x = bx + (col + .5) * gx, y = by + (row + .5) * gy;
      var oj = eio(c01(out * 1.3 - j * .03));
      x = lerp(x, bx - (wide ? 40 + j * 9 : 0), oj); y = lerp(y, wide ? by + bh * (.15 + j * .07) : by - 30 - j * 3, oj * .6);
      c.globalAlpha = ap * (1 - oj);
      if (b <= 0) { c.globalAlpha = .2 * ap; c.fillStyle = ink; c.beginPath(); c.arc(x, y, r0, 0, 6.2832); c.fill(); c.fillStyle = COL['--hc']; return; }
      c.beginPath(); heartPath(c, x, y, lerp(r0 * 2, Math.min(gx, gy) * 1.5, b)); c.fill();
    });
    c.globalAlpha = 1;
  }

  /* ---------- the wave edge (from the 32 fps reference) ---------- */
  function wavePoly(p) {
    var e = efs(p), base = -12 + 124 * e, A = 7.5 * Math.sin(Math.PI * p), ph = 1 + 2.8 * p, pts = [];
    for (var x = 0; x <= 100; x += 5) pts.push(x + '% ' + (base + A * Math.sin(2 * Math.PI * x / 100 * .9 + ph)).toFixed(2) + '%');
    return 'polygon(' + pts.join(',') + ',100% 100%,0% 100%)';
  }

  /* ---------- per-frame drawing ---------- */
  var shown = [], lastLand = '', overlaysOn = false;
  function resetScene(sc) {
    sc.style.transform = ''; sc.style.opacity = ''; sc.style.clipPath = ''; sc.style.filter = ''; sc.style.zIndex = ''; sc.style.background = '';
    sc.style.transformOrigin = '';
    var oc0 = sc.querySelector('.oc'); oc0.style.transform = ''; oc0.style.filter = '';
  }
  function hideOverlays() {
    if (!overlaysOn) return; overlaysOn = false;
    [panel, panel2].concat(bars).forEach(function (o) { o.style.display = 'none'; o.style.clipPath = ''; o.style.transform = ''; });
  }
  function show(o, bg) { o.style.display = 'block'; if (bg) o.style.background = bg; overlaysOn = true; }
  // motion blur on the text block only (a small area), never on the whole screen: keeps the swipes light
  function blur(sc, v) { var oc = sc.querySelector('.oc'); oc.style.filter = v > .5 ? 'blur(' + Math.min(5, v).toFixed(1) + 'px)' : ''; }

  function words(sc, i, u) {
    var rs = i === 0 ? 0 : T[i] * RISE[sc._tx];
    sc._w.forEach(function (w, j) {
      var r = i === 0 ? c01((intro * 2.1 - j * .07) / .55) : c01((u - rs - j * .022) / .26);
      var y = (1 - eo(r)) * 108;
      w.style.transform = y > .1 ? 'translate3d(0,' + y.toFixed(1) + '%,0)' : '';
    });
    var b = i === 0 ? c01((intro - .5) / .4) : c01((u - rs - .16) / .26);
    sc._fade.forEach(function (el, j) {
      var bb = c01(b * 1.2 - j * .12);
      el.style.opacity = bb.toFixed(3); el.style.transform = bb < 1 ? 'translate3d(0,' + ((1 - eo(bb)) * 22).toFixed(1) + 'px,0)' : '';
    });
  }
  function dots(i, u, cur) {
    var list = TG[i]; if (!list) return;
    list.forEach(function (p) {
      if (p.k !== 'hi' || !p.el) return;
      var on = i < cur ? true : i > cur ? false : (i === 0 ? (p === list[0] ? intro >= .5 : false) : u >= p.dep);
      if (on !== p.on) { p.on = on; p.el.classList.toggle('on', on); }
    });
  }
  function props(i, u, now) {
    var sc = scenes[i], list = TG[i] || [];
    if (sc.classList.contains('o-dots')) drawDots(u, i);
    if (i === 4) {
      var a = TG[i][0] ? TG[i][0].arr : T[i];
      sc.querySelector('.qa').style.setProperty('--s', (eio(c01((u - a + .02) / .2)) * 100).toFixed(1) + '%');
      sc.querySelector('.qb').style.setProperty('--u', (eio(c01((u - a - .16) / .2)) * 100).toFixed(1) + '%');
    }
    if (sc.classList.contains('o-ln')) {
      var ln = sc.querySelector('.oln'), p0 = list[0], p1 = list[1], lp = 0;
      if (p0 && p1) lp = u >= p1.arr ? 1 : u >= p1.st ? eio((u - p1.st) / (p1.arr - p1.st)) : 0;
      ln.style.transform = 'scaleX(' + lp.toFixed(4) + ')';
      if (window.GzSfx) GzSfx.line(lp);   /* V137 r16: the line-drawing sound */
    }
    if (sc.classList.contains('o-wa')) {
      var bbs = sc._bb || (sc._bb = [].slice.call(sc.querySelectorAll('.bb'))), rs = T[i] * RISE[sc._tx], up = 0, box = sc.querySelector('.owa');
      bbs.forEach(function (b, j) {
        var p = eo(c01((u - rs - j * .07) / .12));
        b.style.opacity = (j === 0 ? p * (1 - c01((up - 60) / 120)) : p).toFixed(3);
        b.style.transform = 'translate3d(0,' + ((1 - p) * 26).toFixed(1) + 'px,0) scale(' + (.94 + .06 * p).toFixed(3) + ')';
        if (j >= 3) up += p * (b.offsetHeight + 10);
      });
      bbs[0].style.opacity = (eo(c01((u - rs) / .12)) * (1 - c01((up - 40) / 110))).toFixed(3);
      box.style.transform = 'translateY(calc(-44% - ' + up.toFixed(1) + 'px))';
    }
    if (sc.classList.contains('o-out')) {
      var a0 = list[0] ? list[0].arr - .08 : T[i];
      sc._w.forEach(function (w, j) {
        var f = c01((u - a0 - j * .03) / .14);
        w.style.setProperty('--f', f.toFixed(3));
        w.classList.toggle('full', f >= 1);
      });
    }
  }

  function render(now) {
    if (!TG.length) return;
    var i = sceneAt(P), u = P - S[i], tx = scenes[i]._tx, q = T[i] ? c01(u / T[i]) : 1;
    var inT = i > 0 && u < T[i];
    var vis = [i]; if (inT) vis.push(i - 1);
    // hide scenes that left
    shown.forEach(function (j) { if (vis.indexOf(j) < 0) { scenes[j].style.visibility = 'hidden'; resetScene(scenes[j]); } });
    vis.forEach(function (j) { scenes[j].style.visibility = 'visible'; resetScene(scenes[j]); });
    shown = vis;
    hideOverlays();
    var cur = scenes[i], prev = inT ? scenes[i - 1] : null;
    words(cur, i, u); dots(i, u, i);
    if (prev) { words(prev, i - 1, L[i - 1]); dots(i - 1, L[i - 1], i); props(i - 1, L[i - 1], now); }
    props(i, u, now);
    // the hourglass canvas
    var glass = (i === 1) || (i === 2 && u < T[2]);
    cv.style.display = glass ? 'block' : 'none';
    cv.style.transform = ''; cv.style.opacity = ''; cv.style.zIndex = '';
    if (glass) drawGlass(i === 1 ? u : L[1], i === 2 ? q : -1, now);
    if (window.GzSfx) GzSfx.sand(!glass ? 0 : i === 2 ? 1 - c01(q / .5) : (u > T[1] + .52 ? 1 : 0));   /* V137 r16: sand sound while the hearts drain */

    var hp = heartAt(i, u), h2 = { o: 0 };
    if (inT) transition(tx, prev, cur, q, i, u, hp);
    // second heart (scene 14): comes in from the right and meets ours on "Alongside"
    if (cur.classList.contains('o-two') && TG[i][2]) {
      var tgt = TG[i][2], st = tgt.st - .05;
      if (u >= st && u < tgt.arr + .06) {
        var src = { x: W + 30, y: tgt.y - 120, s: tgt.s };
        var pp = u < tgt.arr ? arc(src, tgt, c01((u - st) / (tgt.arr - st)), 60) : { x: tgt.x, y: tgt.y, s: tgt.s };
        pp.o = u < tgt.arr ? 1 : 1 - c01((u - tgt.arr) / .06);
        h2 = pp;
      }
    }
    placeHeart(heart, hp); placeHeart(heart2, h2);
    // the button on the last screen holds the heart once it lands
    var jb = stage.querySelector('.ojoin');
    if (jb) {
      var got = i === N - 1 && hp.land === TG[i].length - 1;
      if (got !== jb._got) { jb._got = got; jb.classList.toggle('got', got); if (got) { jb.classList.remove('hit'); void jb.offsetWidth; jb.classList.add('hit'); } }
    }
    // landing: squash + ring
    var key = hp.o && hp.land >= 0 ? i + ':' + hp.land : '';
    if (key && key !== lastLand) {
      var tp = TG[i][hp.land];
      if (tp && tp.k !== 'slot' && tp.k !== 'roll') { bump(heart); ring(tp.x, tp.y, tp.s); if (window.GzSfx) GzSfx.land(i * 3 + hp.land); }   /* V137 r16: the heart's landing sound */
      if (tp && tp.k === 'sq') { tp.el.classList.remove('hit'); void tp.el.offsetWidth; tp.el.classList.add('hit'); }
    }
    if (key || !hp.o) lastLand = key;
  }

  function transition(tx, prev, cur, q, i, u, hp) {
    if (tx === 'whip') {
      var a = efs(c01(q / .58)), b = eo(c01((q - .3) / .7));
      prev.style.transform = 'translate3d(0,' + (-a * 40).toFixed(2) + '%,0) scaleY(' + (1 + a * .1).toFixed(3) + ')';
      prev.style.opacity = (1 - a).toFixed(3); blur(prev, a * 7);
      cur.style.transform = 'translate3d(0,' + ((1 - b) * 40).toFixed(2) + '%,0) scaleY(' + (1 + (1 - b) * .1).toFixed(3) + ')';
      cur.style.opacity = b.toFixed(3); blur(cur, (1 - b) * 7);
      if (i === 1) { cv.style.transform = cur.style.transform; cv.style.opacity = cur.style.opacity; }
    } else if (tx === 'dive') {
      // scene 2's words ride the camera into the neck, then fade
      var zmax = Math.max(40, W * 1.5 / G.g), z = Math.exp(Math.log(zmax) * Math.pow(q, 1.7)), mv = efs(c01(q / .4));
      var Cx = lerp(G.cx, W / 2, mv), Cy = lerp(lerp(G.ny, VH * .5, mv), -VH * .65, eio(c01((q - .62) / .38)));
      prev.style.transformOrigin = '0 0';
      prev.style.transform = 'matrix(' + z.toFixed(4) + ',0,0,' + z.toFixed(4) + ',' + (Cx - G.cx * z).toFixed(1) + ',' + (Cy - G.ny * z).toFixed(1) + ')';
      prev.style.opacity = (1 - c01(q / .16)).toFixed(3);
      if (q > .16) prev.style.visibility = 'hidden';
      var c2 = eo(c01((q - .78) / .22));
      cur.style.transform = 'translate3d(0,' + ((1 - c2) * 30).toFixed(2) + '%,0)'; cur.style.opacity = c2.toFixed(3); blur(cur, (1 - c2) * 6);
    } else if (tx === 'wave') {
      var p1 = c01(q / .66), p2 = c01((q - .24) / .7), col = cur._c === 'm' ? COL['--mn'] : COL['--yl'];
      prev.style.zIndex = 3; prev.style.background = COL['--bg']; prev.style.clipPath = wavePoly(p1);
      prev.querySelector('.oc').style.transform = 'translate3d(0,' + (eio(p1) * 10).toFixed(2) + '%,0)';
      if (p1 >= 1) prev.style.visibility = 'hidden';
      show(panel, col); panel.style.zIndex = 2; panel.style.clipPath = wavePoly(p2);
      cur.style.zIndex = 1;
      cur.style.transform = 'scale(' + (.9 + .1 * eo(c01((q - .3) / .7))).toFixed(4) + ')';
    } else if (tx === 'iris') {
      // the heart grows until it fills the screen, then shrinks onto the first i of the next scene (drawn on the canvas: cheap)
      var from = endOf(i - 1), to = TG[i][0], big = Math.max(W, VH) * 4.2, hx, hy2, hs2;
      if (q < .5) {
        var g = eoq(c01(q / .5));
        hx = from.x; hy2 = lerp(from.y, VH * .5, g * .3); hs2 = lerp(from.s, big, g);
        if (q > .48) prev.style.visibility = 'hidden';
        cur.style.visibility = 'hidden';
      } else {
        var s2 = eo(c01((q - .5) / .5));
        prev.style.visibility = 'hidden';
        hx = lerp(W * .5, to.x, s2); hy2 = lerp(VH * .5, to.y, s2); hs2 = lerp(big, to.s, s2);
      }
      cv.style.display = 'block'; cv.style.zIndex = 25;
      var cc = cx2; cc.setTransform(1, 0, 0, 1, 0, 0); cc.clearRect(0, 0, cv.width, cv.height);
      cc.fillStyle = COL['--hc']; cc.beginPath(); heartPath(cc, hx * DPR, hy2 * DPR, hs2 * DPR); cc.fill();
    } else if (tx === 'shutters') {
      var cl = q < .5;
      bars.forEach(function (bar, j) {
        var e = cl ? efs(c01(q / .5 * 1.25 - j * .05)) : 1 - eio(c01((q - .5) / .5 * 1.25 - j * .05));
        show(bar, COL['--pk']);
        bar.style.left = (j * 100 / 6) + '%'; bar.style.right = 'auto'; bar.style.width = (100 / 6 + .2) + '%';
        bar.style.transformOrigin = cl ? '50% 0' : '50% 100%';
        bar.style.transform = 'scaleY(' + e.toFixed(4) + ')';
      });
      if (cl) cur.style.visibility = 'hidden'; else prev.style.visibility = 'hidden';
    } else if (tx === 'line') {
      var lr = lineRect || { x: W * .1, y: VH * .5, w: W * .5, h: 6 };
      show(panel, COL['--hc']); panel.style.zIndex = 25;
      if (q < .5) {
        var e1 = efs(c01(q / .5));
        var top = lerp(lr.y, 0, e1), left = lerp(lr.x, 0, e1), right = lerp(W - lr.x - lr.w, 0, e1), bot = lerp(VH - lr.y - lr.h, 0, e1);
        panel.style.clipPath = 'inset(' + top.toFixed(1) + 'px ' + right.toFixed(1) + 'px ' + bot.toFixed(1) + 'px ' + left.toFixed(1) + 'px round ' + lerp(9, 0, e1).toFixed(1) + 'px)';
        cur.style.visibility = 'hidden';
      } else {
        var e2 = eio(c01((q - .5) / .5));
        panel.style.clipPath = 'inset(0 0 ' + (e2 * 100).toFixed(2) + '% 0)';
        prev.style.visibility = 'hidden';
        cur.style.transform = 'translate3d(0,' + ((1 - e2) * 8).toFixed(2) + '%,0)';
      }
    } else if (tx === 'flip') {
      var f1 = efs(c01(q / .55)), f2 = eo(c01((q - .45) / .55));
      prev.style.transform = 'rotate(' + (f1 * 120).toFixed(2) + 'deg) scale(' + (1 - f1 * .32).toFixed(3) + ')'; prev.style.opacity = (1 - f1).toFixed(3);
      cur.style.transform = 'rotate(' + ((f2 - 1) * 120).toFixed(2) + 'deg) scale(' + (.68 + f2 * .32).toFixed(3) + ')'; cur.style.opacity = f2.toFixed(3);
    } else if (tx === 'split') {
      var cl2 = q < .5, e3 = cl2 ? efs(c01(q / .5)) : 1 - eio(c01((q - .5) / .5));
      show(bars[0], COL['--pk']); show(bars[1], COL['--pk']);
      [bars[0], bars[1]].forEach(function (bar, j) {
        bar.style.left = '0'; bar.style.right = '0'; bar.style.width = 'auto';
        bar.style.clipPath = j ? 'inset(50% 0 0 0)' : 'inset(0 0 50% 0)';
        bar.style.transformOrigin = j ? '50% 100%' : '50% 0';
        bar.style.transform = 'scaleY(' + e3.toFixed(4) + ')';
      });
      if (cl2) cur.style.visibility = 'hidden'; else prev.style.visibility = 'hidden';
    } else if (tx === 'doors') {
      var d1 = efs(c01(q / .45)), d2 = eio(c01((q - .5) / .5));
      show(bars[0], COL['--bd']); show(bars[1], COL['--hc']);   // two blues meet, then the last scene opens from the seam
      bars[0].style.left = '0'; bars[0].style.right = 'auto'; bars[0].style.width = 'calc(50% + 1px)'; bars[0].style.transform = 'translate3d(' + ((d1 - 1) * 100).toFixed(2) + '%,0,0)';
      bars[1].style.left = 'auto'; bars[1].style.right = '0'; bars[1].style.width = 'calc(50% + 1px)'; bars[1].style.transform = 'translate3d(' + ((1 - d1) * 100).toFixed(2) + '%,0,0)';
      bars[0].style.transformOrigin = bars[1].style.transformOrigin = '50% 50%';
      if (q < .47) cur.style.visibility = 'hidden';
      else {
        prev.style.visibility = 'hidden';
        cur.style.zIndex = 26; cur.style.background = COL['--bg'];
        cur.style.clipPath = 'inset(0 ' + ((1 - d2) * 50).toFixed(2) + '% 0 ' + ((1 - d2) * 50).toFixed(2) + '%)';
      }
    }
  }

  /* ---------- the loop ---------- */
  /* Story steps: one normal scroll gesture (a wheel flick, a swipe, an arrow key) plays exactly one step of the story
     at a fixed, readable speed, however hard you scroll. The page's real scroll position follows along, so the scrollbar,
     "Back to top" and the footer still work. Dragging the scrollbar still moves the story directly. */
  var stops = [], anim = null, coolUntil = 0;
  function buildStops() {
    stops = [0];
    for (var i = 1; i < N; i++) {
      if (i === 1) stops.push(S[1] + T[1] + .04);   // the hourglass gets two stops: shown, then flipped and drained
      stops.push(S[i] + scenes[i]._rest);
    }
  }
  function stopIndex(p, dir) {   // the next stop in a direction from position p
    if (dir > 0) { for (var k = 0; k < stops.length; k++) if (stops[k] > p + .02) return k; return -1; }
    for (var j = stops.length - 1; j >= 0; j--) if (stops[j] < p - .02) return j; return -1;
  }
  function scrollFor(p) { return Math.round(ost.getBoundingClientRect().top + window.scrollY + p * VH); }
  function go(dir) {
    var from = anim ? anim.to : P, k = stopIndex(from, dir);
    if (k < 0) return false;
    var to = stops[k], dist = Math.abs(to - P);
    anim = { from: P, to: to, t0: performance.now(), dur: clamp(dist * 2600, 2200, 5200) };
    kick(); return true;
  }
  // moves from the very first frame (1.5x the average speed), then slows into the stop: no "waiting" after a scroll
  function stepEase(t) { return .5 * t + .5 * (1 - (1 - t) * (1 - t)); }
  var pending = 0;
  function inStory() { var p = targetP(); return ost.getBoundingClientRect().bottom > VH * .5 && p <= stops[stops.length - 1] + .02; }
  function needLoop() {
    var i = sceneAt(P), u = P - S[i];
    return !!anim || intro < 1 || i === 1 || (i === 2 && u < T[2]);
  }
  function frame(now) {
    raf = 0;
    var dt = Math.min(.05, lastT ? (now - lastT) / 1000 : .016); lastT = now;
    if (introT0) intro = c01((now - introT0) / 4600);
    if (anim) {
      var t = c01((now - anim.t0) / anim.dur);
      P = lerp(anim.from, anim.to, stepEase(t));
      window.scrollTo({ top: scrollFor(P), behavior: 'instant' });
      if (t >= 1) { anim = null; coolUntil = now + 90; if (pending) { var pd = pending; pending = 0; go(pd); } }
      render(now);
    } else {
      var tg = targetP(), k = 1 - Math.pow(.0012, dt);
      var d = tg - P;
      if (Math.abs(d) > 4) P = tg - Math.sign(d) * 4;   // big jumps (links, "back to top"): don't replay everything
      P += (tg - P) * k; if (Math.abs(tg - P) < .0005) P = tg;
      render(now);
      if (P === tg && !needLoop()) { lastT = 0; return; }
    }
    raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  // wheel / trackpad: one gesture = one step. Trackpads keep sending small "momentum" events after a flick:
  // those are ignored until the step has finished and the wheel has been quiet for a moment.
  var lastWheel = 0;
  addEventListener('wheel', function (e) {
    if (e.ctrlKey || !stops.length) return;
    var dir = e.deltaY > 0 ? 1 : e.deltaY < 0 ? -1 : 0, now = performance.now(), quiet = now - lastWheel;
    lastWheel = now;
    if (!dir || !inStory()) return;
    var p = anim ? anim.to : P, last = stops[stops.length - 1];
    if (dir > 0 && p >= last - .02 && !anim) return;     // after the last scene: scroll on to the footer
    if (dir < 0 && p <= .02 && !anim) return;
    e.preventDefault();
    if (quiet < 140 && Math.abs(e.deltaY) < 40) return;   // trackpad momentum from the same flick
    if (anim) { if (quiet >= 140) pending = dir; return; }   // a new flick during a step: play it next
    if (now < coolUntil) return;
    go(dir);
  }, { passive: false });
  // touch: a swipe = one step, started the moment the finger has moved a little (no waiting for the swipe to end).
  // The story screen does not scroll by itself on touch (touch-action: none in our-story.css), so the phone never
  // scrolls the page natively and then glides afterwards. After the last scene a swipe up scrolls on to the footer.
  function covering() { var r = ost.getBoundingClientRect(); return r.top <= 1 && r.bottom >= VH - 1; }
  var ty = null;
  addEventListener('touchstart', function (e) { ty = e.touches.length === 1 && covering() ? e.touches[0].clientY : null; }, { passive: true });
  addEventListener('touchmove', function (e) {
    if (ty === null || !stops.length) return;
    var dy = ty - e.touches[0].clientY;
    if (e.cancelable) e.preventDefault();
    if (Math.abs(dy) < 22) return;
    var dir = dy > 0 ? 1 : -1, p = anim ? anim.to : P, last = stops[stops.length - 1];
    ty = null;
    if (dir > 0 && p >= last - .02 && !anim) { window.scrollBy({ top: Math.round(VH * .85), behavior: 'smooth' }); return; }   // on to the footer
    if (dir < 0 && p <= .02 && !anim) return;
    if (anim) pending = dir; else go(dir);
  }, { passive: false });
  addEventListener('touchend', function () { ty = null; });
  // keyboard: arrows, Page Up/Down, Space
  addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey || !stops.length || !inStory()) return;
    var t = e.target; if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
    var dir = /ArrowDown|PageDown/.test(e.key) || (e.key === ' ' && !e.shiftKey) ? 1 : /ArrowUp|PageUp/.test(e.key) || (e.key === ' ' && e.shiftKey) ? -1 : 0;
    if (!dir) return;
    var p = anim ? anim.to : P, last = stops[stops.length - 1];
    if (dir > 0 && p >= last - .02 && !anim) return;
    if (dir < 0 && p <= .02 && !anim) return;
    e.preventDefault();
    if (anim) pending = dir; else go(dir);
  });

  /* settle: if the scrollbar is dragged and let go halfway through a step, glide to the nearest stop */
  var idle = 0;
  var DBG = /osdbg/.test(location.search);
  function settle() {
    if (DBG || anim || !stops.length) return;
    var tg = targetP(), last = stops[stops.length - 1];
    if (tg >= last - .01) return;
    var best = stops[0];
    stops.forEach(function (s0) { if (Math.abs(s0 - tg) < Math.abs(best - tg)) best = s0; });
    if (Math.abs(best - tg) < .03) return;
    anim = { from: P, to: best, t0: performance.now(), dur: 1400 }; kick();
  }
  addEventListener('scroll', function () {
    if (anim || performance.now() < coolUntil) return;   // our own scrolling while a step plays
    kick(); clearTimeout(idle); idle = setTimeout(settle, 260);
  }, { passive: true });
  var rw = 0, lastW = 0;
  addEventListener('resize', function () {
    clearTimeout(rw);
    rw = setTimeout(function () {
      var w = stage.clientWidth, h = stage.clientHeight;
      if (w === lastW && Math.abs(h - VH) < 120 && matchMedia('(pointer:coarse)').matches) return;   // phone address bar
      lastW = w; measure(); grain = null; kick();
    }, 140);
  });
  new MutationObserver(function () { readColours(); grain = null; if (dotsCv) dotsCv._u = -1; kick(); }).observe(H, { attributes: true, attributeFilter: ['class'] });

  if (/osdbg/.test(location.search)) window.osSeek = function (p, t) { P = clamp(p, 0, total - .0001); intro = 1; introT0 = 0; render(t || performance.now()); return { i: sceneAt(P), S: S, T: T, L: L, total: total }; };
  function start() {
    measure(); lastW = stage.clientWidth;
    P = targetP();
    introT0 = P > .3 ? 0 : performance.now(); if (!introT0) intro = 1;
    kick();
  }
  var ready = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('700 100px "Mona Sans"', 'iıo8'), document.fonts.ready]) : Promise.resolve();
  var done = false;
  ready.then(function () { if (!done) { done = true; start(); } }, function () { if (!done) { done = true; start(); } });
  setTimeout(function () { if (!done) { done = true; start(); } }, 2500);
})();
