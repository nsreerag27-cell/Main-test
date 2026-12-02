/* =====================================================================
   V137 · GENZ sound effects (made live in the browser with Web Audio: no sound files, nothing to license or download)
   - peel():      sticker tape peeling off (when a sticker is grabbed)
   - knock(s,k):  a wooden block hitting another block (k='block') or the floor / a wall (k='floor'); s = 0..1 strength
   - glass():     the chai glass hitting the table (a clink with a dull knock under it)
   - spill():     the chai splashing out and spreading
   - pour(sec):   chai being poured back into the glass (the tone rises as the glass fills)
   - paper(v):    a sheet of paper flapping through the air (sticky notes)
   V137 round 16: glass(), pour() and paper() were rebuilt after studying the user's own sample recordings
   (a tea tumbler dropped on a table, chai poured into a glass, paper flapping). Sounds for Our Story (heart lands,
   hourglass sand, a line being drawn) and calm tones for Normal mode (tap, success, fail) were added.
   GenZ sounds play only in GenZ mode. Browsers allow sound only after the visitor has clicked, tapped or pressed a key on the
   page, so the sound engine starts on that first touch; before it, nothing plays (and nothing fails).
   ===================================================================== */
(function () {
  'use strict';
  var AC = window.AudioContext || window.webkitAudioContext;
  var ctx = null, out = null, noise = null, B = document.body;
  function genz() { return B.classList.contains('genz'); }

  function start() {
    if (!AC) return;
    if (!ctx) {
      try { ctx = new AC(); } catch (e) { return; }
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.15;
      out = ctx.createGain(); out.gain.value = 0.75;
      out.connect(comp); comp.connect(ctx.destination);
      var n = ctx.sampleRate * 2, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      noise = buf;
    }
    if (ctx.state === 'suspended') { try { var pr = ctx.resume(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {} }
  }
  /* V137 round 16: try to start the sound engine at once and again on every sign of life (scroll, wheel, mouse, key,
     touch). Browsers only let it run after the visitor has clicked, tapped or pressed a key on the site (and some
     remember an earlier visit's click), so a try is harmless where it is refused, and works the moment it is allowed. */
  var UNLOCK = ['pointerdown', 'pointerup', 'click', 'keydown', 'touchstart', 'touchend', 'wheel', 'scroll', 'pointermove', 'mousemove'];
  function unlocked() { if (ctx && ctx.state === 'running') UNLOCK.forEach(function (t) { removeEventListener(t, start, true); }); }
  UNLOCK.forEach(function (t) { addEventListener(t, start, { capture: true, passive: true }); });
  start(); if (ctx) ctx.onstatechange = unlocked;
  var gesture = false;                                                           /* has the visitor clicked / tapped / pressed a key yet? */
  ['pointerdown', 'keydown', 'touchstart'].forEach(function (t) { addEventListener(t, function () { gesture = true; }, { capture: true, passive: true }); });
  function active() { return gesture || !!(navigator.userActivation && navigator.userActivation.hasBeenActive); }
  /* a sound asked for in the very moment of the first click still plays: the engine is woken and the sound waits the few milliseconds it needs */
  function ready() { if (!ctx || document.hidden) return false; if (ctx.state === 'running') return true; if (active()) { start(); return true; } return false; }
  function ok() { return ready() && genz(); }                                   /* GenZ sounds */
  function okN() { return ready() && !genz(); }                                 /* Normal-mode tones (also the other pages) */
  function okS() { return ready() && !genz() && !!document.getElementById('osg'); }   /* Our Story only */

  /* small helpers */
  function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
  function noiseSrc(t, dur) { var s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05); return s; }
  function filt(type, f, q) { var b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q != null) b.Q.value = q; return b; }
  function chain(nodes) { for (var i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]); return nodes[nodes.length - 1]; }
  function gain(v) { var g = ctx.createGain(); g.gain.value = v; return g; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* ---- sticker peel: a short tape rip (filtered noise sweeping down, with crackle) ---- */
  function peel() {
    if (!ok()) return;
    var t = ctx.currentTime, dur = rnd(0.22, 0.3);
    var s = noiseSrc(t, dur), bp = filt('bandpass', 3200, 1.1), hp = filt('highpass', 700), g = gain(0);
    bp.frequency.setValueAtTime(rnd(3000, 3600), t); bp.frequency.exponentialRampToValueAtTime(rnd(900, 1200), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    for (var k = 0, tt = t; tt < t + dur; k++, tt += 0.007) {      /* crackle: the glue letting go in tiny steps */
      var f = Math.sin(Math.PI * (tt - t) / dur);
      g.gain.setValueAtTime(Math.max(0.0001, f * (0.25 + Math.random() * 0.75) * 0.55), tt);
    }
    g.gain.setValueAtTime(0.0001, t + dur);
    chain([s, hp, bp, g, out]);
  }

  /* ---- wooden block knock ---- */
  var lastKnock = 0, recent = 0;
  function knock(strength, kind, size) {
    if (!ok()) return;
    var t = ctx.currentTime;
    if (t - lastKnock > 0.1) recent = 0;
    if (++recent > 7) return;                                       /* a pile-up: at most 7 knocks per 0.1 s */
    lastKnock = t;
    var s = Math.max(0.05, Math.min(1, strength)), floor = kind === 'floor', z = size || 1;
    var f0 = (floor ? rnd(150, 190) : rnd(430, 560)) / Math.sqrt(z), vol = 0.12 + 0.6 * Math.pow(s, 1.3);
    /* the body of the knock: a quick pitch-dropping tone */
    var o = ctx.createOscillator(), g = gain(0);
    o.type = 'triangle'; o.frequency.setValueAtTime(f0 * 1.25, t); o.frequency.exponentialRampToValueAtTime(f0, t + 0.03);
    env(g, t, 0.002, vol * (floor ? 0.9 : 0.6), floor ? 0.17 : 0.09);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.3);
    /* a wooden overtone */
    var o2 = ctx.createOscillator(), g2 = gain(0);
    o2.type = 'sine'; o2.frequency.value = f0 * 2.76;
    env(g2, t, 0.001, vol * 0.22, floor ? 0.06 : 0.05);
    o2.connect(g2); g2.connect(out); o2.start(t); o2.stop(t + 0.15);
    /* the click of contact */
    var n = noiseSrc(t, 0.03), bp = filt('bandpass', floor ? 900 : 2400, 1.4), g3 = gain(0);
    env(g3, t, 0.001, vol * 0.5, 0.02);
    chain([n, bp, g3, out]);
  }

  /* ---- tea glass dropped on a table (from the user's sample: a dull thud, then a short metallic-ceramic ring
          around 1.3 kHz with partials near 0.8 / 1.8 / 2.7 / 4.6 kHz, and a smaller bounce about 0.35 s later) ---- */
  function ring(t, v, f0) {
    var P = [[0.61, 0.32, 0.35], [1, 0.5, 0.42], [1.012, 0.22, 0.38], [1.4, 0.3, 0.3], [2.09, 0.14, 0.2], [3.64, 0.07, 0.12]];
    P.forEach(function (q) {
      var o = ctx.createOscillator(), g = gain(0);
      o.type = 'sine'; o.frequency.value = f0 * q[0] * rnd(0.992, 1.008);
      env(g, t, 0.001, v * q[1], q[2]);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + q[2] + 0.6);
    });
  }
  function thud(t, v) {
    var o = ctx.createOscillator(), g = gain(0);
    o.type = 'triangle'; o.frequency.setValueAtTime(260, t); o.frequency.exponentialRampToValueAtTime(95, t + 0.07);
    env(g, t, 0.002, v, 0.14); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.3);
    var n = noiseSrc(t, 0.05), lp = filt('lowpass', 1100), g2 = gain(0);
    env(g2, t, 0.001, v * 0.45, 0.035); chain([n, lp, g2, out]);
  }
  function glass() {
    if (!ok()) return;
    var t = ctx.currentTime;
    thud(t, 0.62);
    ring(t + 0.012, 0.62, 1270);
    ring(t + rnd(0.33, 0.38), 0.34, 1780);            /* the bounce */
    thud(t + 0.34, 0.2);
    thud(t + 0.58, 0.1); thud(t + 0.68, 0.06);        /* it rocks to a stop */
  }

  /* ---- chai spill: a splash, then the chai running and a few drips ---- */
  function spill() {
    if (!ok()) return;
    var t = ctx.currentTime, dur = 1.6;
    var s = noiseSrc(t, dur), lp = filt('lowpass', 3500, 0.7), g = gain(0);
    lp.frequency.setValueAtTime(4200, t); lp.frequency.exponentialRampToValueAtTime(500, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.42, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    chain([s, lp, g, out]);
    for (var i = 0; i < 9; i++) bubble(t + rnd(0.05, 1.3), rnd(500, 1100), rnd(0.05, 0.14));   /* drips and bubbles */
  }
  function bubble(t, f, v) {
    var o = ctx.createOscillator(), g = gain(0);
    o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * rnd(1.6, 2.4), t + 0.05);
    env(g, t, 0.003, v, 0.06); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.12);
  }

  /* ---- pouring back (from the user's sample: a wide, bubbly stream, most energy 300 Hz - 2 kHz, a hiss of
          higher splash at the start, about 1.3 s of steady flow, then a few drips) ---- */
  function pour(sec) {
    if (!ok()) return;
    var t = ctx.currentTime, dur = sec || 1.3;
    var s = noiseSrc(t, dur + 0.7), hp = filt('highpass', 300), bp = filt('bandpass', 800, 0.7), lp = filt('lowpass', 3200), g = gain(0);
    bp.frequency.setValueAtTime(650, t); bp.frequency.linearRampToValueAtTime(1150, t + dur);      /* the glass fills */
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.08);
    for (var tt = t + 0.14; tt < t + dur; tt += 0.055) g.gain.linearRampToValueAtTime(rnd(0.17, 0.34), tt);   /* the stream never stays quite even */
    g.gain.linearRampToValueAtTime(0.12, t + dur + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.6);
    chain([s, hp, bp, lp, g, out]);
    var h = noiseSrc(t, 0.5), hb = filt('bandpass', 3800, 0.5), hg = gain(0);        /* the first splash */
    hg.gain.setValueAtTime(0.0001, t); hg.gain.exponentialRampToValueAtTime(0.1, t + 0.04); hg.gain.exponentialRampToValueAtTime(0.012, t + 0.45);
    chain([h, hb, hg, out]);
    for (var i = 0; i < 26; i++) { var k = Math.random(); bubble(t + 0.05 + k * (dur + 0.1), rnd(500, 1900), rnd(0.04, 0.11)); }
    for (var j = 0; j < 4; j++) bubble(t + dur + 0.12 + j * rnd(0.12, 0.22), rnd(900, 2000), rnd(0.03, 0.07));   /* last drips */
  }

  /* ---- paper (from the user's sample: broad crinkly noise, brightness 1.7 - 3.5 kHz falling as it settles, a soft
          low whump from the sheet moving air, each flap 0.15 - 0.4 s) ---- */
  function flap(t, vol) {
    var dur = rnd(0.28, 0.42);
    var s = noiseSrc(t, dur + 0.1), hp = filt('highpass', 400), bp = filt('bandpass', 2400, 0.55), lp = filt('lowpass', 6500), g = gain(0);
    bp.frequency.setValueAtTime(rnd(2400, 3000), t); bp.frequency.exponentialRampToValueAtTime(rnd(1200, 1600), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    for (var tt = t + 0.002; tt < t + dur; tt += rnd(0.004, 0.016)) {          /* the crinkle: irregular, never a steady buzz */
      var x = (tt - t) / dur, e = x < 0.06 ? x / 0.06 : Math.exp(-3 * (x - 0.06));
      g.gain.setValueAtTime(Math.max(0.0001, vol * e * (Math.random() < 0.35 ? 0.15 : rnd(0.5, 1))), tt);
    }
    g.gain.setValueAtTime(0.0001, t + dur);
    chain([s, hp, bp, lp, g, out]);
    var o = ctx.createOscillator(), og = gain(0);                              /* the whump of moved air */
    o.type = 'triangle'; o.frequency.setValueAtTime(75, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.1);
    env(og, t, 0.01, vol * 0.5, 0.09); o.connect(og); og.connect(out); o.start(t); o.stop(t + 0.2);
    var n = noiseSrc(t, 0.05), hp2 = filt('highpass', 2500), g2 = gain(0);     /* the crisp snap at the start */
    env(g2, t, 0.002, vol * 0.3, 0.035); chain([n, hp2, g2, out]);
  }
  function paper(v) {
    if (!ok()) return;
    var t = ctx.currentTime, vol = 0.34 * (v || 1);
    flap(t, vol); flap(t + rnd(0.16, 0.22), vol * 0.6); flap(t + rnd(0.38, 0.5), vol * 0.38);   /* a note in the air: three flaps, each softer */
  }

  /* ================= V137 round 16 · NORMAL MODE: calm tones ================= */
  function bell(t, f, v, dec) {                          /* a soft, round bell: a sine with a quiet octave above */
    var o = ctx.createOscillator(), g = gain(0), o2 = ctx.createOscillator(), g2 = gain(0);
    o.type = 'sine'; o.frequency.value = f; env(g, t, 0.006, v, dec); o.connect(g); g.connect(out); o.start(t); o.stop(t + dec + 0.1);
    o2.type = 'sine'; o2.frequency.value = f * 2; env(g2, t, 0.006, v * 0.25, dec * 0.6); o2.connect(g2); g2.connect(out); o2.start(t); o2.stop(t + dec);
  }
  var lastTap = -1;
  function tap() {                                       /* a button: one tiny, warm, rounded tick */
    if (!okN()) return;
    var t = ctx.currentTime; if (t - lastTap < 0.08) return; lastTap = t;
    bell(t, 660, 0.09, 0.12);
  }
  function gtap() {                                      /* GenZ waitlist button: a bouncy two-note "boop" with a sparkle on top */
    if (!ok()) return;
    var t = ctx.currentTime, o = ctx.createOscillator(), g = gain(0), o2 = ctx.createOscillator(), g2 = gain(0);
    o.type = 'sine'; o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(840, t + 0.09);
    env(g, t, 0.004, 0.2, 0.2); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.3);
    o2.type = 'triangle'; o2.frequency.setValueAtTime(1260, t + 0.07); o2.frequency.exponentialRampToValueAtTime(1890, t + 0.16);
    env(g2, t + 0.07, 0.004, 0.07, 0.14); o2.connect(g2); g2.connect(out); o2.start(t + 0.07); o2.stop(t + 0.3);
  }
  function success() {                                   /* joined / rant sent: a gentle rising three-note chime */
    if (!ready()) return;
    var t = ctx.currentTime;
    bell(t, 523.25, 0.16, 0.55); bell(t + 0.11, 659.25, 0.16, 0.55); bell(t + 0.22, 783.99, 0.17, 0.7); bell(t + 0.36, 1046.5, 0.11, 0.9);
  }
  function fail() {                                      /* closed the form / an error: two soft, low, falling notes (never harsh) */
    if (!ready()) return;
    var t = ctx.currentTime;
    [[329.63, 0], [261.63, 0.16]].forEach(function (n) {
      var o = ctx.createOscillator(), lp = filt('lowpass', 900), g = gain(0);
      o.type = 'triangle'; o.frequency.value = n[0]; env(g, t + n[1], 0.012, 0.15, 0.32);
      chain([o, lp, g, out]); o.start(t + n[1]); o.stop(t + n[1] + 0.5);
    });
  }

  /* ================= V137 round 16 · OUR STORY ================= */
  var SCALE = [392, 440, 523.25, 587.33, 659.25, 783.99];
  function land(i) {                                     /* the heart lands on a letter: a soft round pop, stepping up a gentle scale */
    if (!okS()) return;
    var t = ctx.currentTime, f = SCALE[(i | 0) % SCALE.length] * (((i | 0) % 12) > 5 ? 0.5 : 1);
    var o = ctx.createOscillator(), g = gain(0);
    o.type = 'sine'; o.frequency.setValueAtTime(f * 1.6, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.05);
    env(g, t, 0.003, 0.2, 0.22); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.35);
    var n = noiseSrc(t, 0.03), bp = filt('bandpass', 2200, 1), g2 = gain(0);
    env(g2, t, 0.001, 0.07, 0.02); chain([n, bp, g2, out]);
  }
  /* sand: a steady soft hiss plus tiny grains, running only while the hourglass drains */
  var sandNode = null, grainBuf = null;
  function sand(level) {
    if (!ctx) return;
    if (level > 0.01 && okS()) {
      if (!sandNode) {
        if (!grainBuf) {
          var n = ctx.sampleRate * 2; grainBuf = ctx.createBuffer(1, n, ctx.sampleRate); var d = grainBuf.getChannelData(0);
          for (var i = 0; i < n; i++) d[i] = Math.random() < 0.02 ? (Math.random() * 2 - 1) : 0;
        }
        var s1 = ctx.createBufferSource(); s1.buffer = noise; s1.loop = true;
        var hp = filt('highpass', 2200), lp = filt('lowpass', 7000), g1 = gain(0.35);
        var s2 = ctx.createBufferSource(); s2.buffer = grainBuf; s2.loop = true;
        var bp = filt('bandpass', 4200, 0.7), g2 = gain(2.2), m = gain(0);
        s1.connect(hp); hp.connect(lp); lp.connect(g1); g1.connect(m); s2.connect(bp); bp.connect(g2); g2.connect(m); m.connect(out);
        s1.start(0, Math.random()); s2.start(0, Math.random());
        sandNode = { s1: s1, s2: s2, m: m };
      }
      sandNode.m.gain.setTargetAtTime(Math.min(1, level) * 0.075, ctx.currentTime, 0.12);
    } else if (sandNode) {
      var sn = sandNode; sandNode = null;
      sn.m.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
      setTimeout(function () { try { sn.s1.stop(); sn.s2.stop(); } catch (e) {} }, 500);
    }
  }
  /* a line being drawn: a dry scratch whose loudness follows how fast the line grows and whose pitch rises with it */
  var lineNode = null, lineP = 0, lineT = 0, lineWatch = 0;
  function line(p) {
    if (!ctx) return;
    var now = performance.now(), dt = Math.max(8, now - lineT); lineT = now;
    var sp = Math.abs(p - lineP) / (dt / 1000); lineP = p;
    var lv = Math.min(1, sp * 1.6);
    if (lv > 0.03 && okS()) {
      if (!lineNode) {
        var s = ctx.createBufferSource(); s.buffer = noise; s.loop = true;
        var hp = filt('highpass', 1400), bp = filt('bandpass', 2600, 1.3), g = gain(0), lfo = ctx.createOscillator(), lg = gain(0.5), mod = gain(0.5);
        lfo.frequency.value = 23; lfo.connect(lg); lg.connect(mod.gain);            /* the scratchy flutter */
        s.connect(hp); hp.connect(bp); bp.connect(mod); mod.connect(g); g.connect(out);
        s.start(0, Math.random()); lfo.start();
        lineNode = { s: s, lfo: lfo, bp: bp, g: g };
      }
      lineNode.bp.frequency.setTargetAtTime(1800 + 2400 * p, ctx.currentTime, 0.05);
      lineNode.g.gain.setTargetAtTime(lv * 0.12, ctx.currentTime, 0.04);
      if (!lineWatch) lineWatch = setInterval(function () { if (performance.now() - lineT > 140) lineOff(); }, 80);
    } else lineOff();
  }
  function lineOff() {
    if (lineWatch) { clearInterval(lineWatch); lineWatch = 0; }
    if (!lineNode) return;
    var n = lineNode; lineNode = null;
    n.g.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
    setTimeout(function () { try { n.s.stop(); n.lfo.stop(); } catch (e) {} }, 300);
  }

  /* ================= wiring for the Normal-mode tones ================= */
  addEventListener('click', function (e) {
    var el = e.target && e.target.closest && e.target.closest('button,[role=button],.btn,[data-join],summary');
    if (!el || el.disabled) return;
    if (genz()) { if (el.matches('[data-join],#dlg .btn')) gtap(); return; }   /* GenZ: only the waitlist buttons pop */
    if (el.closest('#f') && el.type === 'submit') return;
    tap();
  }, true);
  addEventListener('close', function (e) {                /* the waitlist form was closed without joining */
    if (e.target && e.target.id === 'dlg') { var ok_ = document.getElementById('ok'); if (ok_ && ok_.hidden) fail(); }
  }, true);
  document.addEventListener('thoughts:submit', function () { if (!genz()) success(); });   /* (GenZ has its own chai sounds for a sent rant) */
  document.addEventListener('visibilitychange', function () { if (document.hidden) { sand(0); lineOff(); } });


  /* ================= V137 round 16 · glass and paper: new variants =================
     The user said the first two glass / paper sounds were not right and asked for a mug flipping over and a paper flying.
     Several versions are kept for comparing; the chosen one is in `pick`. */
  /* a ceramic mug flipping over: a short airy tumble, then the rim lands with a hollow clonk and rocks to a stop */
  function clonk(t, v, f) {
    [[1, 0.5, 0.09], [2.12, 0.34, 0.06], [3.47, 0.2, 0.04], [5.1, 0.1, 0.028]].forEach(function (q) {
      var o = ctx.createOscillator(), g = gain(0);
      o.type = 'sine'; o.frequency.value = f * q[0] * rnd(0.99, 1.01); env(g, t, 0.001, v * q[1], q[2]);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + q[2] + 0.1);
    });
    var n = noiseSrc(t, 0.03), hp = filt('highpass', 2500), g2 = gain(0);
    env(g2, t, 0.001, v * 0.4, 0.012); chain([n, hp, g2, out]);
  }
  function mugBody(t, v) {
    var o = ctx.createOscillator(), g = gain(0);
    o.type = 'sine'; o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(105, t + 0.06);
    env(g, t, 0.002, v, 0.11); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.2);
  }
  function tumble(t, dur) {
    var s = noiseSrc(t, dur), bp = filt('bandpass', 700, 0.8), g = gain(0);
    bp.frequency.setValueAtTime(500, t); bp.frequency.exponentialRampToValueAtTime(1500, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.1, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    chain([s, bp, g, out]);
  }
  function mugFlip() {
    if (!ok()) return;
    var t = ctx.currentTime, hit = t + 0.12;
    tumble(t, 0.12);
    mugBody(hit, 0.7); clonk(hit, 0.6, 1050);
    var gap = 0.095, tt = hit, v = 0.5;                 /* it rocks on its rim: the taps come faster and softer */
    for (var i = 0; i < 6; i++) { tt += gap; gap *= 0.8; v *= 0.68; clonk(tt, v, 1050 * rnd(0.97, 1.04)); mugBody(tt, v * 0.5); }
  }
  /* the same, then it rolls a little on the table */
  function mugRoll() {
    if (!ok()) return;
    mugFlip();
    var t = ctx.currentTime + 0.75, dur = 0.7, s = noiseSrc(t, dur), lp = filt('lowpass', 900), g = gain(0), lfo = ctx.createOscillator(), lg = gain(0.5), m = gain(0.5);
    lfo.frequency.setValueAtTime(14, t); lfo.frequency.exponentialRampToValueAtTime(4, t + dur); lfo.connect(lg); lg.connect(m.gain); lfo.start(t); lfo.stop(t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    chain([s, lp, m, g, out]);
  }
  /* a sheet flying through the air: a smooth swish that rises and falls, with a quick flutter and a faint rustle */
  function swish(t, dur, vol) {
    var s = noiseSrc(t, dur), hp = filt('highpass', 500), bp = filt('bandpass', 1200, 0.9), g = gain(0), tr = gain(0.5), lfo = ctx.createOscillator(), lg = gain(0.3);
    bp.frequency.setValueAtTime(900, t); bp.frequency.exponentialRampToValueAtTime(2800, t + dur * 0.45); bp.frequency.exponentialRampToValueAtTime(1300, t + dur);
    lfo.frequency.value = rnd(13, 17); lfo.connect(lg); lg.connect(tr.gain); lfo.start(t); lfo.stop(t + dur);          /* the flutter */
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    chain([s, hp, bp, tr, g, out]);
  }
  function paperSwish(v) {
    if (!ok()) return;
    var t = ctx.currentTime, vol = 0.3 * (v || 1);
    swish(t, 0.55, vol);
    var r = noiseSrc(t, 0.5), hp = filt('highpass', 4500), g = gain(0);        /* the faint rustle of the edges */
    g.gain.setValueAtTime(0.0001, t);
    for (var tt = t + 0.05; tt < t + 0.5; tt += rnd(0.012, 0.04)) g.gain.setValueAtTime(vol * 0.18 * rnd(0.2, 1) * Math.sin(Math.PI * (tt - t) / 0.55), tt);
    g.gain.setValueAtTime(0.0001, t + 0.55); chain([r, hp, g, out]);
  }
  /* a page turned and let go: a swish, then a soft settle */
  function paperPage(v) {
    if (!ok()) return;
    var t = ctx.currentTime, vol = 0.3 * (v || 1);
    swish(t, 0.4, vol);
    flap(t + 0.36, vol * 0.5);
  }
  /* ---- round 19: more mug and paper sounds to compare ---- */
  function ringP(t, v, f0, P) {                          /* a bell-like ring from [ratio, level, decay] partials */
    P.forEach(function (q) {
      var o = ctx.createOscillator(), g = gain(0);
      o.type = 'sine'; o.frequency.value = f0 * q[0] * rnd(0.995, 1.005); env(g, t, 0.001, v * q[1], q[2]);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + q[2] + 0.1);
    });
  }
  function puff(t, dur, f, q, vol, hpf) {                /* one short burst of filtered air / paper */
    var s = noiseSrc(t, dur), bp = filt('bandpass', f, q), g = gain(0), h = filt('highpass', hpf || 300);
    env(g, t, Math.min(0.008, dur / 3), vol, dur); chain([s, h, bp, g, out]);
  }
  function mugHeavy() {                                   /* thick stoneware mug: low and dull, slow rocking */
    if (!ok()) return;
    var t = ctx.currentTime, hit = t + 0.14;
    tumble(t, 0.14);
    mugBody(hit, 0.85); clonk(hit, 0.45, 640);
    var gap = 0.14, tt = hit, v = 0.45;
    for (var i = 0; i < 4; i++) { tt += gap; gap *= 0.8; v *= 0.62; clonk(tt, v, 640 * rnd(0.97, 1.03)); mugBody(tt, v * 0.6); }
  }
  function steelTumbler() {                               /* the steel chai tumbler: a bright clang that rings, then three small bounces */
    if (!ok()) return;
    var t = ctx.currentTime, hit = t + 0.1;
    tumble(t, 0.1);
    thud(hit, 0.35);
    ringP(hit, 0.5, 1500, [[1, 0.5, 0.55], [2.76, 0.34, 0.4], [5.4, 0.2, 0.28], [8.9, 0.1, 0.18]]);
    [[0.2, 0.3], [0.35, 0.18], [0.46, 0.09]].forEach(function (b) { thud(hit + b[0], b[1] * 0.6); ringP(hit + b[0], b[1], 1500 * rnd(0.98, 1.03), [[1, 0.5, 0.25], [2.76, 0.3, 0.16]]); });
  }
  function mugSpin() {                                    /* lands, then the rim spins down like a coin: taps faster and faster, then a buzz */
    if (!ok()) return;
    var t = ctx.currentTime, hit = t + 0.12;
    tumble(t, 0.12);
    mugBody(hit, 0.7); clonk(hit, 0.6, 1050);
    var gap = 0.16, tt = hit + 0.12, v = 0.3;
    while (gap > 0.014) { clonk(tt, v, 1050 * rnd(0.985, 1.02)); tt += gap; gap *= 0.84; v = Math.min(0.42, v * 1.04); }
    var s = noiseSrc(tt, 0.12), bp = filt('bandpass', 1900, 3), g = gain(0);
    env(g, tt, 0.01, 0.16, 0.1); chain([s, bp, g, out]);
  }
  function teaCup() {                                     /* a small china cup: higher, lighter, a tinkle */
    if (!ok()) return;
    var t = ctx.currentTime, hit = t + 0.1;
    tumble(t, 0.1);
    mugBody(hit, 0.35); clonk(hit, 0.5, 2300);
    var gap = 0.08, tt = hit, v = 0.4;
    for (var i = 0; i < 5; i++) { tt += gap; gap *= 0.78; v *= 0.66; clonk(tt, v, 2300 * rnd(0.97, 1.04)); }
  }
  function kulhad() {                                     /* a clay kulhad: a dull tok, no ring, then a dry little crumble */
    if (!ok()) return;
    var t = ctx.currentTime, hit = t + 0.1;
    tumble(t, 0.1);
    var o = ctx.createOscillator(), g = gain(0);
    o.type = 'sine'; o.frequency.setValueAtTime(240, t + 0.1); o.frequency.exponentialRampToValueAtTime(110, t + 0.18);
    env(g, hit, 0.002, 0.8, 0.1); o.connect(g); g.connect(out); o.start(hit); o.stop(hit + 0.25);
    puff(hit, 0.05, 1400, 1.2, 0.32, 600);
    puff(hit + 0.17, 0.04, 1100, 1.2, 0.2, 500); puff(hit + 0.24, 0.03, 1500, 1.2, 0.12, 500);
  }
  function paperFlap(v) {                                 /* a sheet fluttering down: flaps that come faster and fade */
    if (!ok()) return;
    var t = ctx.currentTime, vol = 0.3 * (v || 1), gap = 0.12, tt = t, a = 1;
    for (var i = 0; i < 6; i++) { puff(tt, 0.07, rnd(1500, 2400), 0.9, vol * a, 500); tt += gap; gap *= 0.8; a *= 0.78; }
  }
  function paperTurn(v) {                                 /* a page turned: slow lift with a dry rub, a crisp flick, a soft settle */
    if (!ok()) return;
    var t = ctx.currentTime, vol = 0.3 * (v || 1);
    var s = noiseSrc(t, 0.3), bp = filt('bandpass', 2200, 0.7), hp = filt('highpass', 900), g = gain(0);
    bp.frequency.setValueAtTime(2000, t); bp.frequency.exponentialRampToValueAtTime(4200, t + 0.28);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * 0.6, t + 0.26); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    chain([s, hp, bp, g, out]);
    puff(t + 0.28, 0.035, 5200, 0.8, vol * 0.9, 2500);
    puff(t + 0.4, 0.09, 1300, 0.8, vol * 0.4, 400);
  }
  function paperThrow(v) {                                /* thrown: a quick whoosh, then it lands flat on the table */
    if (!ok()) return;
    var t = ctx.currentTime, vol = 0.3 * (v || 1);
    swish(t, 0.26, vol * 1.1);
    puff(t + 0.3, 0.06, 900, 0.7, vol * 0.8, 200);
    var o = ctx.createOscillator(), g = gain(0);
    o.type = 'sine'; o.frequency.setValueAtTime(130, t + 0.3); o.frequency.exponentialRampToValueAtTime(70, t + 0.38);
    env(g, t + 0.3, 0.003, vol * 0.7, 0.09); o.connect(g); g.connect(out); o.start(t + 0.3); o.stop(t + 0.5);
  }
  function paperRiffle(v) {                               /* thumbing through pages: a quick run of flicks */
    if (!ok()) return;
    var t = ctx.currentTime, vol = 0.3 * (v || 1), tt = t;
    for (var i = 0; i < 11; i++) { puff(tt, 0.022, rnd(3200, 5200), 0.9, vol * rnd(0.4, 0.9) * (1 - i * 0.05), 1800); tt += rnd(0.022, 0.04); }
  }
  function paperSlide(v) {                                /* a sheet sliding over a table: a soft, low rub */
    if (!ok()) return;
    var t = ctx.currentTime, vol = 0.3 * (v || 1), d = 0.4;
    var s = noiseSrc(t, d), lp = filt('lowpass', 1800), hp = filt('highpass', 400), g = gain(0), am = gain(0.6), lfo = ctx.createOscillator(), lg = gain(0.3);
    lfo.frequency.value = rnd(22, 30); lfo.connect(lg); lg.connect(am.gain); lfo.start(t); lfo.stop(t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * 0.7, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    chain([s, hp, lp, am, g, out]);
  }
  /* ---- round 19: spill and pour variants ---- */
  function glug(t, f, v) {                                /* one "glug": a low bubble that rises then breaks */
    var o = ctx.createOscillator(), g = gain(0);
    o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.07);
    env(g, t, 0.006, v, 0.1); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.2);
    puff(t, 0.05, f * 3, 1, v * 0.25, 300);
  }
  function plink(t, v) {                                  /* a drip landing in liquid or on the floor */
    var f = rnd(900, 1700), o = ctx.createOscillator(), g = gain(0);
    o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.9, t + 0.045);
    env(g, t, 0.002, v, 0.07); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.15);
  }
  function runN(t, dur, f1, f2, vol, q) {                 /* running liquid: a band of noise with the stream's unevenness */
    var s = noiseSrc(t, dur + 0.2), hp = filt('highpass', 250), bp = filt('bandpass', f1, q || 0.7), g = gain(0);
    bp.frequency.setValueAtTime(f1, t); bp.frequency.linearRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.06);
    for (var tt = t + 0.1; tt < t + dur; tt += 0.05) g.gain.linearRampToValueAtTime(vol * rnd(0.55, 1), tt);
    g.gain.linearRampToValueAtTime(vol * 0.3, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.2);
    chain([s, hp, bp, g, out]);
  }
  function spillGlug() {                                  /* tipped over: glug, glug, glug, slowing, then a few drips */
    if (!ok()) return;
    var t = ctx.currentTime, gap = 0.11, tt = t, v = 0.3;
    puff(t, 0.12, 1400, 0.6, 0.3, 300);
    for (var i = 0; i < 8; i++) { glug(tt, rnd(190, 260), v); tt += gap; gap *= 1.17; v *= 0.9; }
    runN(t + 0.05, tt - t, 900, 600, 0.1);
    for (var j = 0; j < 4; j++) plink(tt + 0.1 + j * rnd(0.15, 0.3), 0.07);
  }
  function spillPuddle() {                                /* a wet splat, then the puddle creeping out and a drip off the edge */
    if (!ok()) return;
    var t = ctx.currentTime;
    puff(t, 0.18, 1200, 0.5, 0.45, 250);
    var o = ctx.createOscillator(), g = gain(0);
    o.type = 'sine'; o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.12);
    env(g, t, 0.003, 0.5, 0.14); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.3);
    runN(t + 0.1, 1.0, 1500, 500, 0.1, 0.5);
    for (var j = 0; j < 5; j++) plink(t + 0.5 + j * rnd(0.18, 0.34), rnd(0.05, 0.1));
  }
  function spillSlosh() {                                 /* a big slosh: two waves, then settling drips */
    if (!ok()) return;
    var t = ctx.currentTime;
    [[0, 0.5, 0.45], [0.38, 0.4, 0.3]].forEach(function (w) {
      var s = noiseSrc(t + w[0], w[1] + 0.1), lp = filt('lowpass', 2200), g = gain(0);
      lp.frequency.setValueAtTime(900, t + w[0]); lp.frequency.exponentialRampToValueAtTime(3000, t + w[0] + w[1] * 0.4); lp.frequency.exponentialRampToValueAtTime(600, t + w[0] + w[1]);
      g.gain.setValueAtTime(0.0001, t + w[0]); g.gain.exponentialRampToValueAtTime(w[2], t + w[0] + w[1] * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + w[0] + w[1]);
      chain([s, lp, g, out]);
    });
    for (var i = 0; i < 7; i++) bubble(t + rnd(0.1, 1.2), rnd(400, 900), rnd(0.05, 0.12));
    for (var j = 0; j < 3; j++) plink(t + 1.0 + j * rnd(0.2, 0.35), 0.06);
  }
  function spillTable() {                                 /* spilled on a table: a wet slap, a short run, then slow drips onto the floor */
    if (!ok()) return;
    var t = ctx.currentTime;
    puff(t, 0.07, 1800, 0.8, 0.45, 400);
    runN(t + 0.04, 0.55, 1300, 900, 0.14, 0.6);
    var tt = t + 0.7, gap = 0.2;
    for (var j = 0; j < 6; j++) { plink(tt, 0.1 - j * 0.01); tt += gap; gap *= 1.25; }
  }
  function pourTea() {                                    /* chai into a cup: a narrow stream whose note climbs as the cup fills */
    if (!ok()) return;
    var t = ctx.currentTime, dur = 1.5;
    runN(t, dur, 500, 1700, 0.22, 2.2);
    var s = noiseSrc(t, dur), hp = filt('highpass', 2500), g = gain(0);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.1); g.gain.linearRampToValueAtTime(0.03, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.2);
    chain([s, hp, g, out]);
    for (var i = 0; i < 14; i++) bubble(t + 0.05 + i * dur / 14 + rnd(0, 0.05), 500 + 80 * i, rnd(0.04, 0.09));
    for (var j = 0; j < 3; j++) plink(t + dur + 0.12 + j * rnd(0.15, 0.25), 0.05);
  }
  function pourGlug() {                                   /* from a bottle: glug glug glug, then a thin finish */
    if (!ok()) return;
    var t = ctx.currentTime, tt = t, gap = 0.13, v = 0.28;
    runN(t, 1.2, 700, 1100, 0.08);
    for (var i = 0; i < 8; i++) { glug(tt, rnd(260, 340) + i * 12, v); tt += gap; gap *= 0.97; }
    for (var j = 0; j < 3; j++) plink(tt + 0.1 + j * rnd(0.15, 0.25), 0.05);
  }
  function pourTrickle() {                                /* a thin, gentle trickle: soft and bright */
    if (!ok()) return;
    var t = ctx.currentTime, dur = 1.5;
    runN(t, dur, 2200, 2800, 0.07, 1.2);
    for (var i = 0; i < 30; i++) bubble(t + rnd(0, dur), rnd(1100, 2400), rnd(0.02, 0.05));
    for (var j = 0; j < 3; j++) plink(t + dur + 0.1 + j * rnd(0.18, 0.3), 0.04);
  }
  function pourPot() {                                    /* a strong pour into a big pot: low, full and splashy */
    if (!ok()) return;
    var t = ctx.currentTime, dur = 1.4;
    runN(t, dur, 350, 650, 0.34, 0.6);
    puff(t, 0.4, 3000, 0.5, 0.1, 1200);
    for (var i = 0; i < 18; i++) bubble(t + rnd(0, dur), rnd(250, 700), rnd(0.06, 0.13));
  }
  var SPV = { none: function () {}, splash: spill, glug: spillGlug, puddle: spillPuddle, slosh: spillSlosh, table: spillTable };
  var POV = { stream: pour, tea: pourTea, glug: pourGlug, trickle: pourTrickle, pot: pourPot };
  var GLV = { tumbler: glass, mug: mugFlip, mugroll: mugRoll, heavy: mugHeavy, steel: steelTumbler, spin: mugSpin, teacup: teaCup, kulhad: kulhad };
  var PAV = { crinkle: paper, swish: paperSwish, page: paperPage, flap: paperFlap, turn: paperTurn, throwp: paperThrow, riffle: paperRiffle, slide: paperSlide };
  var pick = { glass: 'steel', paper: 'turn', spill: 'none', pour: 'tea' };
  function glassPlay() { (GLV[pick.glass] || mugFlip)(); }
  function paperPlay(v) { (PAV[pick.paper] || paperSwish)(v); }
  function use(kind, name) { pick[kind] = name; }

  window.GzSfx = { peel: peel, knock: knock, glass: glassPlay, spill: function(){(SPV[pick.spill]||spill)()}, pour: function(sec){(POV[pick.pour]||pour)(sec)}, paper: paperPlay, start: start, use: use, variants: { glass: GLV, paper: PAV, spill: SPV, pour: POV }, gtap: gtap,
                   tap: tap, success: success, fail: fail, land: land, sand: sand, line: line };
})();
