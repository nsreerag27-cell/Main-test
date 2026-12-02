/* =====================================================================
   V137 · STICKER PEEL (GenZ mode) · vanilla JS, no libraries, no WebGL
   Replaces the camera-focus brackets / resize handles on the GenZ stickers and pills.
   Behaviour follows the React Bits "StickerPeel" component:
   - hover: the edge or corner nearest the pointer peels back (25 %), pressed: peels more (40 %)
   - the peeled part folds over and shows the back of the sticker (light grey), with a soft shadow and a curl
   - drag: the sticker lifts, swings around the point you hold, and can be thrown (friction + bounce inside its area)
   - a small "drop" peel when it first appears
   The React component needs a flat picture of each sticker; ours are live text, so the fold is built in the page
   itself: the front is clipped along the fold line and the clipped part is drawn again, mirrored across the fold,
   with the sticker's own shape (border-radius) and a grey back colour. One shared animation loop, awake only while
   something moves. Reduced motion: the peel snaps (no springs, swing or throw).
   Use:  GzPeel.attach(element, { bound: areaElement, vars: ['--dx','--dy'], z: 6, keep: false, onStart: fn })
         returns { detach(), nudge() }
   ===================================================================== */
(function () {
  'use strict';
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var wrap = function (a) { return Math.atan2(Math.sin(a), Math.cos(a)); };
  var spring = function (s, k, target, freq, damp, dt) {
    var om = 2 * Math.PI * freq, vk = k + 'V';
    s[vk] += (om * om * (target - s[k]) - 2 * damp * om * s[vk]) * dt;
    s[k] += s[vk] * dt;
  };

  /* one loop for every sticker */
  var live = [], raf = 0, last = 0, zTop = 5;
  function tick(now) {
    raf = 0;
    var dt = last ? clamp((now - last) / 1000, 0.001, 1 / 30) : 1 / 60;
    last = now;
    var keep = [];
    live.forEach(function (p) { if (p.step(dt)) keep.push(p); else p.awake = false; });
    live = keep;
    if (live.length) raf = requestAnimationFrame(tick); else last = 0;
  }
  function wake(p) {
    if (!p.awake) { p.awake = true; live.push(p); }
    if (!raf) { last = 0; raf = requestAnimationFrame(tick); }
  }

  /* the big rectangle (with a margin for tails and shadows) cut by the half plane  u·(q - c) >= f  (far side) or <= f (near side) */
  function poly(w, h, ux, uy, f, near) {
    var M = 40, cx = w / 2, cy = h / 2, pts = [[-M, -M], [w + M, -M], [w + M, h + M], [-M, h + M]], out = [];
    function d(p) { var v = (p[0] - cx) * ux + (p[1] - cy) * uy - f; return near ? -v : v; }
    for (var i = 0; i < 4; i++) {
      var a = pts[i], b = pts[(i + 1) % 4], da = d(a), db = d(b);
      if (da >= 0) out.push(a);
      if ((da >= 0) !== (db >= 0)) { var t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    return 'polygon(' + out.map(function (p) { return p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px'; }).join(',') + ')';
  }

  /* the sticker's turn on screen (its own "rotate" plus any rotation inside "transform") */
  function angleOf(el) {
    var cs = getComputedStyle(el), a = 0, r = cs.rotate;
    if (r && r !== 'none') a += parseFloat(r) * Math.PI / 180 || 0;
    var t = cs.transform;
    if (t && t !== 'none') { try { var m = new DOMMatrix(t); a += Math.atan2(m.b, m.a); } catch (e) { /* ignore */ } }
    return a;
  }

  function attach(el, o) {
    o = o || {};
    var back = o.back || '#d4d4d8', vars = o.vars || ['--dx', '--dy'];
    var HOVER = 0.25, ACTIVE = 0.4, FRICTION = 0.5, BOUNCE = 0.35, SWING = 1;
    var s = { peel: 0, peelV: 0, swing: 0, swingV: 0, lift: 0, liftV: 0, dir: -Math.PI / 2, hover: false, lx: 0, ly: 0, press: null, vx: 0, vy: 0, x: 0, y: 0, pvx: 0, pvy: 0, rng: null };
    var shown = false, self = { awake: false };
    /* the sticker's size is measured only in pointer events (when the page layout is already settled), never inside
       the animation loop: reading sizes there, right after other stickers were restyled, forces extra layouts (jank) */
    var size = { w: el.offsetWidth, h: el.offsetHeight };
    function measure() { size.w = el.offsetWidth; size.h = el.offsetHeight; }
    var round = /50%/.test(getComputedStyle(el).borderRadius);

    /* the fold: O (shadow) > W (mirror) > F (back of the sticker); S shades the front near the fold */
    var O = document.createElement('i'), W = document.createElement('i'), F = document.createElement('i'), S = document.createElement('i');
    O.className = 'gp-o'; W.className = 'gp-w'; F.className = 'gp-f'; S.className = 'gp-s';
    [O, W, F, S].forEach(function (n) { n.setAttribute('aria-hidden', 'true'); });
    var svg = el.querySelector(':scope > svg'), flat = !!svg;
    if (svg) { var c = svg.cloneNode(true); c.removeAttribute('class'); c.style.fill = back; F.appendChild(c); F.classList.add('gp-sv'); }
    else F.style.backgroundColor = back;
    W.appendChild(F); O.appendChild(W);
    function ensure() { if (!O.isConnected) { el.appendChild(O); el.appendChild(S); } }
    ensure();
    el.classList.add('gp');

    function getPos() { return [parseFloat(el.style.getPropertyValue(vars[0])) || 0, parseFloat(el.style.getPropertyValue(vars[1])) || 0]; }
    function setPos(x, y) { el.style.setProperty(vars[0], x.toFixed(1) + 'px'); el.style.setProperty(vars[1], y.toFixed(1) + 'px'); }
    function centre() { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r }; }
    function toLocal(px, py) {
      var c = centre(), a = angleOf(el), dx = px - c.x, dy = py - c.y;
      return [dx * Math.cos(a) + dy * Math.sin(a), -dx * Math.sin(a) + dy * Math.cos(a)];
    }
    function area() { var b = typeof o.bound === 'function' ? o.bound() : o.bound; return b ? b.getBoundingClientRect() : null; }

    /* ---------- pointer ---------- */
    /* the peeled corner is clipped away, so the browser stops hitting the sticker there (and would say the pointer left).
       While hovering we therefore also watch the whole page and test the pointer against the sticker's ORIGINAL shape. */
    function inside(px, py) {
      var l = toLocal(px, py), w = size.w, h = size.h;
      return round ? Math.hypot(l[0], l[1]) <= w / 2 + 3 : Math.abs(l[0]) <= w / 2 + 3 && Math.abs(l[1]) <= h / 2 + 3;
    }
    function docMove(e) {
      if (s.press || e.pointerType === 'touch') return;
      if (inside(e.clientX, e.clientY)) { var l = toLocal(e.clientX, e.clientY); s.lx = l[0]; s.ly = l[1]; }
      else { s.hover = false; watch(false); }
      wake(self);
    }
    function docDown(e) {
      if (e.button !== 0 || s.press || !s.hover || el.contains(e.target)) return;
      if (inside(e.clientX, e.clientY)) down(e);
    }
    var watching = false;
    function watch(on) {
      if (on === watching) return; watching = on;
      var f = on ? 'addEventListener' : 'removeEventListener';
      document[f]('pointermove', docMove, true); document[f]('pointerdown', docDown, true);
    }
    function enter(e) { if (e.pointerType === 'touch') return; ensure(); if (!self.awake) measure(); s.hover = true; watch(true); move(e); }
    function move(e) {
      var pr = s.press;
      if (pr) {
        if (pr.id !== e.pointerId) return;
        pr.px = e.clientX; pr.py = e.clientY;
        if (!pr.moving && Math.hypot(e.clientX - pr.ox, e.clientY - pr.oy) > 3) {
          pr.moving = true; el.classList.add('y-drag'); el.style.zIndex = String(Math.max(zTop, o.z || 5) + 1); zTop = Math.max(zTop, o.z || 5) + 1;
          if (o.onStart) o.onStart();
        }
        pr.hist.push([e.clientX, e.clientY, performance.now()]); if (pr.hist.length > 8) pr.hist.shift();
      } else { var l = toLocal(e.clientX, e.clientY); s.lx = l[0]; s.ly = l[1]; }
      wake(self);
    }
    function leave(e) { if (s.press) return; if (e && e.pointerType !== 'touch' && inside(e.clientX, e.clientY)) return; s.hover = false; watch(false); wake(self); }
    function down(e) {
      if (e.button !== 0) return;
      ensure(); if (!self.awake) measure();
      if (window.GzSfx) GzSfx.peel();   /* V137 round 15: peel sound when a sticker is grabbed */
      var c = centre(), l = toLocal(e.clientX, e.clientY), pos = getPos(), b = area(), r = c.r;
      s.press = {
        id: e.pointerId, gx: l[0], gy: l[1], gdx: e.clientX - c.x, gdy: e.clientY - c.y, ox: e.clientX, oy: e.clientY, px: e.clientX, py: e.clientY,
        moving: false, hist: [[e.clientX, e.clientY, performance.now()]], x0: pos[0], y0: pos[1],
        rng: b ? [pos[0] + (b.left - r.left), pos[0] + (b.right - r.right), pos[1] + (b.top - r.top), pos[1] + (b.bottom - r.bottom)] : [-1e5, 1e5, -1e5, 1e5]
      };
      s.x = pos[0]; s.y = pos[1]; s.vx = s.vy = 0; s.pvx = s.pvy = 0;
      try { el.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
      e.preventDefault(); wake(self);
    }
    function up(e) {
      var pr = s.press; if (!pr || pr.id !== e.pointerId) return;
      s.press = null; el.classList.remove('y-drag');
      try { el.releasePointerCapture(e.pointerId); } catch (x) { /* ignore */ }
      if (pr.moving && !reduce) {
        var now = performance.now(), h = pr.hist.filter(function (q) { return now - q[2] < 90; });
        if (h.length > 1) {
          var a = h[0], b = h[h.length - 1], span = Math.max(b[2] - a[2], 16) / 1000;
          s.vx = clamp((b[0] - a[0]) / span, -2600, 2600); s.vy = clamp((b[1] - a[1]) / span, -2600, 2600); s.rng = pr.rng;
        }
      }
      if (e.pointerType !== 'mouse') { s.hover = false; watch(false); }
      wake(self);
    }
    function nodrag(e) { e.preventDefault(); }
    el.addEventListener('pointerenter', enter); el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave);
    el.addEventListener('pointerdown', down); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('dragstart', nodrag);

    /* ---------- drawing ---------- */
    function render(w, h) {
      var sw = s.swing * 180 / Math.PI, ls = 1 + 0.07 * Math.max(0, s.lift);
      el.style.setProperty('--sw', sw.toFixed(2) + 'deg'); el.style.setProperty('--ls', ls.toFixed(3));
      var pl = clamp(s.peel, 0, 1);
      if (pl < 0.004) { if (shown) { el.style.clipPath = ''; O.style.display = 'none'; S.style.display = 'none'; shown = false; } return; }
      var ux = Math.cos(s.dir), uy = Math.sin(s.dir);
      var hw = round ? w / 2 : (Math.abs(ux) * w + Math.abs(uy) * h) / 2;
      var f = hw - pl * 2 * hw;                      /* fold position along the peel direction, from the centre */
      var curl = clamp(Math.min(w, h) * 0.22, 6, 14);
      shown = true; O.style.display = 'block';
      el.style.clipPath = poly(w, h, ux, uy, f, true);
      F.style.clipPath = poly(w, h, ux, uy, f, false);
      W.style.transform = 'matrix(' + (1 - 2 * ux * ux).toFixed(4) + ',' + (-2 * ux * uy).toFixed(4) + ',' + (-2 * ux * uy).toFixed(4) + ',' + (1 - 2 * uy * uy).toFixed(4) + ',' + (2 * f * ux).toFixed(2) + ',' + (2 * f * uy).toFixed(2) + ')';
      if (flat) { S.style.display = 'none'; return; }
      var L = Math.abs(ux) * w + Math.abs(uy) * h, Fp = f + L / 2, deg = (Math.atan2(ux, -uy) * 180 / Math.PI).toFixed(1) + 'deg';
      F.style.backgroundImage = 'linear-gradient(' + deg + ',rgba(0,0,0,.34) ' + Fp.toFixed(1) + 'px,rgba(0,0,0,.06) ' + (Fp + curl * 1.3).toFixed(1) + 'px,rgba(255,255,255,.55) ' + (Fp + curl * 2.4).toFixed(1) + 'px,rgba(255,255,255,0) ' + (Fp + curl * 5).toFixed(1) + 'px,rgba(0,0,0,.1) ' + (Fp + curl * 5 + L).toFixed(1) + 'px)';
      S.style.display = 'block';
      S.style.backgroundImage = 'linear-gradient(' + deg + ',rgba(0,0,0,0) ' + (Fp - curl * 3).toFixed(1) + 'px,rgba(0,0,0,.2) ' + Fp.toFixed(1) + 'px)';
    }

    self.step = function (dt) {
      var w = size.w, h = size.h, pr = s.press, drag = !!(pr && pr.moving);
      if (drag) {
        var rg = pr.rng;
        var tx = clamp(pr.x0 + (pr.px - pr.ox), Math.min(rg[0], rg[1]), Math.max(rg[0], rg[1]));
        var ty = clamp(pr.y0 + (pr.py - pr.oy), Math.min(rg[2], rg[3]), Math.max(rg[2], rg[3]));
        var sm = 1 - Math.exp(-dt / 0.045);
        var vx = s.pvx + ((tx - s.x) / dt - s.pvx) * sm, vy = s.pvy + ((ty - s.y) / dt - s.pvy) * sm;
        var ax = clamp((vx - s.pvx) / dt, -24000, 24000), ay = clamp((vy - s.pvy) / dt, -24000, 24000);
        s.pvx = vx; s.pvy = vy; s.x = tx; s.y = ty; setPos(tx, ty);
        if (!reduce) {
          var inertia = (w * w + h * h) / 12 + pr.gdx * pr.gdx + pr.gdy * pr.gdy, om = 2 * Math.PI * 1.5;
          var torque = (pr.gdx * ay - pr.gdy * ax) / inertia;     /* the body lags behind the point you hold */
          s.swingV += (torque * 1.1 * SWING - om * om * s.swing - 2 * 0.45 * om * s.swingV) * dt;
          s.swing = clamp(s.swing + s.swingV * dt, -1.2, 1.2);
        }
      } else {
        if (reduce) { s.swing = 0; s.swingV = 0; } else spring(s, 'swing', 0, 1.4, 0.32, dt);
        if (s.vx || s.vy) {
          var dec = Math.exp(-dt * (1.5 + 9 * FRICTION)); s.vx *= dec; s.vy *= dec;
          if (Math.hypot(s.vx, s.vy) < 4) s.vx = s.vy = 0;
          s.x += s.vx * dt; s.y += s.vy * dt;
          var g = s.rng;
          if (g) {
            var x0 = Math.min(g[0], g[1]), x1 = Math.max(g[0], g[1]), y0 = Math.min(g[2], g[3]), y1 = Math.max(g[2], g[3]);
            if (s.x < x0) { s.x = x0; if (s.vx < 0) s.vx = -s.vx * BOUNCE; } else if (s.x > x1) { s.x = x1; if (s.vx > 0) s.vx = -s.vx * BOUNCE; }
            if (s.y < y0) { s.y = y0; if (s.vy < 0) s.vy = -s.vy * BOUNCE; } else if (s.y > y1) { s.y = y1; if (s.vy > 0) s.vy = -s.vy * BOUNCE; }
          }
          setPos(s.x, s.y);
        }
      }
      var pt = pr ? ACTIVE : s.hover ? HOVER : 0, fast = pr || s.hover;
      if (reduce) { s.peel = pt; s.peelV = 0; s.lift = drag ? 1 : 0; s.liftV = 0; }
      else { spring(s, 'peel', pt, fast ? 3 : 3.6, fast ? 0.7 : 0.62, dt); spring(s, 'lift', drag ? 1 : 0, 3.2, 0.55, dt); }
      var near = Math.min(w, h) * 0.12, dT = null;
      if (pr && Math.hypot(pr.gx, pr.gy) > near) dT = Math.atan2(pr.gy, pr.gx);
      else if (!pr && s.hover && Math.hypot(s.lx, s.ly) > near) dT = Math.atan2(s.ly, s.lx);
      else if (pr || s.hover) dT = -Math.PI / 2;      /* pointer near the middle: peel the top edge */
      if (dT !== null) s.dir += wrap(dT - s.dir) * (1 - Math.exp(-dt / 0.12));
      el.classList.add('gp-act');
      render(w, h);
      var moving = Math.abs(s.peel - pt) > 0.0008 || Math.abs(s.peelV) > 0.0008 || Math.abs(s.lift - (drag ? 1 : 0)) > 0.001 || Math.abs(s.liftV) > 0.001 ||
        Math.abs(s.swing) > 0.0006 || Math.abs(s.swingV) > 0.0006 || s.vx || s.vy || drag;
      if (!moving) {
        s.peel = pt; s.lift = 0; s.swing = 0; s.swingV = 0;
        render(w, h);
        if (!pr && !s.hover) { el.style.removeProperty('--sw'); el.style.removeProperty('--ls'); }
        el.classList.remove('gp-act');
      }
      return moving;
    };

    self.nudge = function () { if (reduce) return; ensure(); s.peel = 0.3; s.peelV = 0; s.dir = -Math.PI / 4; wake(self); };
    self.detach = function () {
      el.removeEventListener('pointerenter', enter); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave);
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
      el.removeEventListener('dragstart', nodrag);
      if (O.parentNode) O.parentNode.removeChild(O); if (S.parentNode) S.parentNode.removeChild(S);
      el.classList.remove('gp', 'gp-act', 'y-drag');
      el.style.clipPath = ''; el.style.zIndex = ''; el.style.removeProperty('--sw'); el.style.removeProperty('--ls');
      if (!o.keep) { el.style.removeProperty(vars[0]); el.style.removeProperty(vars[1]); }
      watch(false); s.press = null; s.hover = false; self.awake = false;
      live = live.filter(function (p) { return p !== self; });
    };
    return self;
  }

  window.GzPeel = { attach: attach };
})();
