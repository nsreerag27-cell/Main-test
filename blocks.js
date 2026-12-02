/* =====================================================================
   V137 · GENZ "So we merged the group chats." · word blocks with gravity
   Six blocks (SO / WE / MERGED / THE / GROUP / CHATS.) fall into the section one after another and stack on the
   floor so they read top to bottom. Grab any block (mouse or finger), lift it, swing it, throw it: it falls back,
   bumps the others, and can be rearranged. Inspired by the user's reference recording (letter blocks that drop
   and get thrown around).
   Physics: Matter.js (MIT, cdnjs), loaded only when GenZ is on and this section is near the screen.
   The loop runs only while something moves and the section is on screen; it sleeps otherwise (no idle cost).
   Reduced motion: the blocks are already stacked (no drop); dragging still works.
   No JS / library missing: the blocks simply show as a stacked column (CSS).
   ===================================================================== */
(function () {
  'use strict';
  var sec = document.getElementById('ymerge'), box = sec && sec.querySelector('.y-blocks');
  if (!sec || !box) return;
  var B = document.body;
  var LIB = 'https://cdnjs.cloudflare.com/ajax/libs/matter-js/0.19.0/matter.min.js';
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var els = Array.prototype.slice.call(box.querySelectorAll('.y-blk'));
  var M = null, engine = null, bodies = [], walls = [], grab = null, raf = 0, last = 0, acc = 0;
  var W = 0, H = 0, fs = 0, near = false, seen = false, dropped = false, built = false, loading = false;
  var STEP = 1000 / 60;

  function genz() { return B.classList.contains('genz'); }

  function load(cb) {
    if (window.Matter) { cb(); return; }
    if (loading) return; loading = true;
    var s = document.createElement('script'); s.src = LIB; s.async = true;
    s.onload = function () { loading = false; if (window.Matter) cb(); };
    s.onerror = function () { loading = false; };   /* the CSS column stays */
    document.head.appendChild(s);
  }

  /* block size from the section size: the tower (6 blocks) must fit the height, CHATS. must fit the width */
  function sizeUp() {
    W = sec.clientWidth; H = sec.clientHeight;
    fs = Math.round(Math.max(28, Math.min(96, (H - 130) / (6 * 1.36), W * 0.9 / 5.6)));
    box.style.fontSize = fs + 'px';
  }

  function build(atRest) {
    M = window.Matter;
    if (engine) teardown();
    sizeUp();
    engine = M.Engine.create({ enableSleeping: true, positionIterations: 10, velocityIterations: 8 });
    engine.gravity.y = 1.1;
    box.classList.add('ph');
    var T = 600;   /* thick walls: a fast throw can't pass through */
    walls = [
      M.Bodies.rectangle(W / 2, H + T / 2, W + T * 2, T, { isStatic: true, friction: 0.9 }),          /* floor */
      M.Bodies.rectangle(-T / 2, H / 2 - 1500, T, H + 3000, { isStatic: true, friction: 0.2 }),         /* left */
      M.Bodies.rectangle(W + T / 2, H / 2 - 1500, T, H + 3000, { isStatic: true, friction: 0.2 }),      /* right */
      M.Bodies.rectangle(W / 2, -T / 2 - 260, W + T * 2, T, { isStatic: true })                         /* a lid above the top edge */
    ];
    M.Composite.add(engine.world, walls);
    /* V137 round 15: a wooden knock for every contact, as loud as the hit (block on block, or on the floor / a wall) */
    M.Events.on(engine, 'collisionStart', function (ev) {
      if (!window.GzSfx) return;
      ev.pairs.forEach(function (p) {
        var a = p.bodyA, b = p.bodyB, n = p.collision.normal;
        var v = Math.abs((a.velocity.x - b.velocity.x) * n.x + (a.velocity.y - b.velocity.y) * n.y);
        if (v < 1.3) return;
        var blk = a.__el ? a : b, now = engine.timing.timestamp;
        if (blk.__snd && now - blk.__snd < 70) return;
        blk.__snd = now;
        var wall = a.isStatic || b.isStatic;
        GzSfx.knock(Math.min(1, (v - 1) / 13), wall ? 'floor' : 'block', blk.__w / 160);
      });
    });
    /* bottom block first: CHATS. lands first, SO last, so the tower reads top to bottom */
    var y = H;
    bodies = [];
    for (var i = els.length - 1; i >= 0; i--) {
      var el = els[i], w = el.offsetWidth, h = el.offsetHeight;
      y -= h;
      var b = M.Bodies.rectangle(W / 2, y + h / 2, w, h, {
        chamfer: { radius: Math.round(h * 0.2) }, friction: 0.7, frictionStatic: 1.2, frictionAir: 0.012,
        restitution: 0.05, density: 0.0016, slop: 0.02, sleepThreshold: 40
      });
      b.__el = el; b.__w = w; b.__h = h; b.__rest = { x: W / 2, y: y + h / 2 }; el.__b = b;
      bodies[i] = b;
    }
    if (atRest) {
      bodies.forEach(function (b) { M.Composite.add(engine.world, b); });
      dropped = true;
      els.forEach(function (el) { el.classList.add('on'); });
    } else {
      dropped = false;
      els.forEach(function (el) { el.classList.remove('on'); });
    }
    built = true;
    render(true);
  }

  function teardown() {
    stop();
    if (engine) { M.Composite.clear(engine.world, false); M.Engine.clear(engine); }
    engine = null; bodies = []; walls = []; grab = null; built = false; dropped = false; queue = [];
    box.classList.remove('ph');
    els.forEach(function (el) { el.style.transform = ''; el.classList.remove('on', 'held'); el.__b = null; el.__t = null; });
  }

  /* the drop: CHATS. first, SO last. The next block is released on PHYSICS time (not a timer), and only once the
     one before has fallen clear, so they always land in reading order even on a slow device. */
  var queue = [], simT = 0, nextAt = 0;
  function drop() {
    if (!engine || dropped) return;
    dropped = true;
    queue = bodies.slice().reverse(); simT = 0; nextAt = 0;
    wake();
  }
  function release1() {
    if (!queue.length || simT < nextAt) return;
    var prev = bodies[bodies.indexOf(queue[0]) + 1];   /* the block that fell before this one (below it in the tower) */
    if (prev && engine.world.bodies.indexOf(prev) > -1 && prev.position.y < prev.__h * 1.5) return;
    var b = queue.shift(), k = els.length - 1 - queue.length, j = ((k * 37) % 7) / 7 - 0.5;
    M.Body.setPosition(b, { x: W / 2 + j * 8, y: -b.__h / 2 - 30 });
    M.Body.setAngle(b, j * 0.08);
    M.Body.setVelocity(b, { x: 0, y: 3 });
    M.Composite.add(engine.world, b);
    b.__el.classList.add('on');
    nextAt = simT + 230;
  }

  function render(force) {
    for (var i = 0; i < bodies.length; i++) {
      var b = bodies[i]; if (!b) continue;
      if (!force && b.isSleeping && b.__t) continue;
      var t = 'translate3d(' + (b.position.x - b.__w / 2).toFixed(1) + 'px,' + (b.position.y - b.__h / 2).toFixed(1) + 'px,0) rotate(' + b.angle.toFixed(4) + 'rad)';
      if (t !== b.__t) { b.__t = t; b.__el.style.transform = t; }
    }
  }

  function tick(now) {
    raf = 0;
    if (!engine || !near || document.hidden) { last = 0; return; }
    var dt = last ? Math.min(50, now - last) : STEP; last = now;
    acc += dt; var n = 0;
    while (acc >= STEP && n < 3) { release1(); M.Engine.update(engine, STEP); simT += STEP; acc -= STEP; n++; }
    if (n === 3) acc = 0;
    /* keep throws sane: cap the speed (px per step) */
    bodies.forEach(function (b) {
      var v = b.velocity, sp = Math.hypot(v.x, v.y);
      if (sp > 38) M.Body.setVelocity(b, { x: v.x * 38 / sp, y: v.y * 38 / sp });
      if (Math.abs(b.angularVelocity) > 0.5) M.Body.setAngularVelocity(b, Math.sign(b.angularVelocity) * 0.5);
    });
    render(false);
    var busy = grab || bodies.some(function (b) { return b && !b.isSleeping && engine.world.bodies.indexOf(b) > -1; }) || pendingDrop();
    if (busy) raf = requestAnimationFrame(tick); else last = 0;
  }
  function pendingDrop() { return queue.length > 0; }
  function wake() { if (!raf && near && engine) { last = 0; raf = requestAnimationFrame(tick); } }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; }

  /* ---------- grab, drag, throw ---------- */
  function local(e) { var r = sec.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  box.addEventListener('pointerdown', function (e) {
    var el = e.target.closest && e.target.closest('.y-blk');
    if (!el || !el.__b || !engine || grab || e.button > 0) return;
    var b = el.__b; if (engine.world.bodies.indexOf(b) < 0) return;
    var p = local(e);
    M.Sleeping.set(b, false);
    var c = M.Constraint.create({ pointA: p, bodyB: b, pointB: { x: p.x - b.position.x, y: p.y - b.position.y }, stiffness: 0.18, damping: 0.08, length: 0 });
    M.Composite.add(engine.world, c);
    grab = { id: e.pointerId, c: c, b: b, el: el };
    el.classList.add('held');
    try { el.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
    e.preventDefault();
    wake();
  });
  box.addEventListener('pointermove', function (e) {
    if (!grab || grab.id !== e.pointerId) return;
    grab.c.pointA = local(e);
    M.Sleeping.set(grab.b, false);
    wake();
  });
  function release(e) {
    if (!grab || grab.id !== e.pointerId) return;
    M.Composite.remove(engine.world, grab.c);
    grab.el.classList.remove('held');
    try { grab.el.releasePointerCapture(e.pointerId); } catch (x) { /* ignore */ }
    /* wake the neighbours so the pile settles around the released block */
    bodies.forEach(function (b) { M.Sleeping.set(b, false); });
    grab = null; wake();
  }
  box.addEventListener('pointerup', release);
  box.addEventListener('pointercancel', release);
  box.addEventListener('dragstart', function (e) { e.preventDefault(); });

  /* ---------- when to run ---------- */
  var ioNear = new IntersectionObserver(function (es) {
    near = es[es.length - 1].isIntersecting;
    if (near && genz()) start(); else stop();
  }, { rootMargin: '600px 0px' });
  var ioSeen = new IntersectionObserver(function (es) {
    var e = es[es.length - 1];
    if (e.isIntersecting && genz()) { seen = true; if (engine && !dropped) drop(); }
  }, { threshold: 0.45 });
  function start() {
    if (!genz()) return;
    load(function () {
      if (!genz()) return;
      if (!built) build(reduce || (seen && dropped));
      if (seen && !dropped) drop();
      render(true); wake();
    });
  }
  function sync() {
    if (genz()) { ioNear.observe(sec); ioSeen.observe(sec); }
    else { ioNear.unobserve(sec); ioSeen.unobserve(sec); near = false; seen = false; if (built) teardown(); }
  }
  new MutationObserver(sync).observe(B, { attributes: true, attributeFilter: ['class'] });
  sync();

  /* a new screen size: rebuild the tower at rest (no second drop) */
  var rt = 0, lw = innerWidth, lh = innerHeight;
  addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      if (!built || (Math.abs(innerWidth - lw) < 4 && Math.abs(innerHeight - lh) < 120)) return;
      lw = innerWidth; lh = innerHeight;
      var was = dropped; build(true); if (!was) { dropped = false; build(false); }
      wake();
    }, 200);
  });

  window.__blocks = { get engine() { return engine; }, get bodies() { return bodies; }, drop: drop };
})();
