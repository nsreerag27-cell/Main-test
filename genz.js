/* =====================================================================
   V127 · GENZ MODE · poster-led redesign (vanilla JS, no libraries)
   Runs only while GenZ is on (body.genz → body.gx); switching back undoes it.
   Motion follows the installed skills: entrances once, transform/opacity only,
   custom ease-out curves, springs for the sticker burst, everything interruptible,
   hover gated to mouse devices, reduced motion respected.
   The rant booth + notes slot is empty on purpose.
   ===================================================================== */
(function () {
  'use strict';
  var B = document.body, H = document.documentElement, GM = document.getElementById('gm');
  if (!GM) return;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var mm = function (q) { return !!(window.matchMedia && matchMedia(q).matches); };
  var reduce = mm('(prefers-reduced-motion: reduce)');
  var fine = mm('(hover: hover) and (pointer: fine)');
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var desk = function () { return innerWidth > 860; };
  var U = function (id, w) { return 'url("https://images.unsplash.com/' + id + '?w=' + (w || 800) + '&q=75&auto=format&fit=crop")'; };
  var on = false;
  function want() { return B.classList.contains('genz'); }
  /* V137 perf: write a style / CSS variable only when its value changes */
  function setS(el, k, v) { var c = el.__ps || (el.__ps = {}); if (c[k] === v) return; c[k] = v; el.style[k] = v; }
  function setV(el, k, v) { var c = el.__ps || (el.__ps = {}); if (c[k] === v) return; c[k] = v; el.style.setProperty(k, v); }

  /* ---------------- GenZ words in shared places ---------------- */
  var SWAP = [['nav .btn.sm', 'Get in early'], ['#mnav .btn[data-join]', 'Get in early'], ['.ft .ft-btn', 'Get in early'], ['.ft h2', 'Find your person.<br>Bring the whole fam.'], ['#fm h3', 'Get in early']];
  var swapT = 0;
  function swapIn() { clearTimeout(swapT); swapT = setTimeout(function () { if (!on) return; SWAP.forEach(function (p) { $$(p[0]).forEach(function (e) { if (e.__gxo == null) { e.__gxo = e.innerHTML; e.innerHTML = p[1]; } }); }); }, 0); }
  function swapOut() { clearTimeout(swapT); SWAP.forEach(function (p) { $$(p[0]).forEach(function (e) { if (e.__gxo != null) { e.innerHTML = e.__gxo; e.__gxo = null; } }); }); }

  /* ---------------- photos: only fetched while GenZ is on and the picture is near ---------------- */
  var phIO = null;
  function photos() {
    if (phIO) return;
    phIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (!e.isIntersecting) return; phIO.unobserve(e.target); var v = e.target.dataset.ph; e.target.style.setProperty('--ph', /[./]/.test(v) ? 'url("' + v + '")' : U(v, e.target.classList.contains('y-b1') || e.target.classList.contains('y-b6') ? 1200 : 800));   /* a file path (your own photo) or an Unsplash id */ });
    }, { rootMargin: '700px 0px' });
    $$('#gm [data-ph]').forEach(function (el) { phIO.observe(el); });
  }

  /* ---------------- hero entrance (once, after the loader) ---------------- */
  $$('#g1 .y-w').forEach(function (w, i) { w.style.setProperty('--i', i); });
  [$('#g1 .y-tag'), $('#g1 .y-lead'), $('#g1 .y-cta'), $('#g1 .y-stats')].forEach(function (x, i) { if (x) x.style.setProperty('--i', i === 0 ? 0 : i + 5); });
  $$('#g1 .y-hero-r .y-st').forEach(function (x, i) { x.style.setProperty('--i', i); });
  function heroIn() { if (on && !B.classList.contains('y-in-done')) { B.classList.add('y-in-done'); } }
  function whenLoaded() { if (H.classList.contains('lo')) setTimeout(heroIn, 60); }
  new MutationObserver(whenLoaded).observe(H, { attributes: true, attributeFilter: ['class'] });

  /* ---------------- hero: tap the background to change its colour (lilac -> pink -> mint) ---------------- */
  var card = $('#yhero');
  if (card) {
    var BGS = ['', 'pink', 'mint'], bgI = 0;
    card.addEventListener('click', function (e) {
      if (!on) return;
      if (e.target.closest('[data-sel], .y-cta, a, button, .y-chat-w')) return;
      bgI = (bgI + 1) % BGS.length;
      if (BGS[bgI]) card.dataset.bg = BGS[bgI]; else delete card.dataset.bg;
      card.classList.add('y-used');
    });
  }

  /* ---------------- V137 · the stickers and pills peel (peel.js) ----------------
     Hover: the nearest corner peels back. Press and drag: it lifts, swings and can be thrown around its area.
     This replaces the camera-focus brackets and the resize handles. */
  var peelH = [], peelM = [];
  function peelOn() {
    if (!window.GzPeel || peelH.length) return;
    $$('#yhero [data-sel]').forEach(function (el) {
      peelH.push(GzPeel.attach(el, { bound: card, vars: ['--dx', '--dy'], z: 6, onStart: function () { card.classList.add('y-used'); } }));
    });
    if (merge) $$('.y-burst .y-st', merge).forEach(function (el) {
      peelM.push(GzPeel.attach(el, { bound: merge, vars: ['--tx', '--ty'], z: 3, keep: true, onStart: function () { el.__moved = 1; } }));
    });
  }
  function peelOff() { peelH.concat(peelM).forEach(function (p) { p.detach(); }); peelH = []; peelM = []; }
  function peelNudge(list, base) { if (reduce) return; list.forEach(function (p, i) { setTimeout(function () { if (on) p.nudge(); }, base + i * 140); }); }
  function resetEdits() { if (card) { delete card.dataset.bg; card.classList.remove('y-used'); } peelOff(); }

  /* ---------------- the merge: stickers burst out once, then they can be dragged ---------------- */
  var merge = $('#ymerge'), burst = merge ? $$('.y-burst .y-st', merge) : [];
  function layBurst() {
    if (!merge) return;
    var w = merge.clientWidth, h = merge.clientHeight, n = burst.length;
    burst.forEach(function (st, i) {
      if (st.__moved) return;
      var a = (i / n) * Math.PI * 2 + .35, rx = w * (desk() ? .36 : .27), ry = h * (desk() ? .34 : .4);
      var jitter = ((i * 37) % 11) / 11 - .5;
      var tx = Math.cos(a) * rx * (1 + jitter * .18), ty = Math.sin(a) * ry * (1 + jitter * .25);
      /* phones: keep the middle band (the headline) clear; stickers sit above and below it */
      if (!desk()) { ty = (i % 2 ? -1 : 1) * h * (.24 + ((i * 7) % 5) * .035); tx = ((((i * .37) % 1) - .5) * w * .62); }
      st.style.setProperty('--tx', tx.toFixed(0) + 'px');
      st.style.setProperty('--ty', ty.toFixed(0) + 'px');
      st.style.setProperty('--r', (((i * 53) % 25) - 12) + 'deg'); st.style.setProperty('--i', i);
    });
  }
  /* ---------------- reveals that happen once: the burst, the safety pills ---------------- */
  var io = null;
  function observe() {
    if (io) io.disconnect();
    io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('y-on'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -25% 0px' });
    if (merge) io.observe(merge);
    var sf = $('#gm .y-sf-l'); if (sf) { $$('li', sf).forEach(function (li, i) { li.style.setProperty('--i', i); }); io.observe(sf); }
  }

  /* ---------------- V135 · regional flavour of the GenZ family chat and a few stickers ----------------
     The visitor's state comes from our own server (GET <api>/geo → {"country":"IN","region":"KL"}), which reads it from
     CloudFront's viewer-location headers: no outside service sees the visitor. Nothing is stored.
     Kerala and outside India → Malayalam touches · Tamil Nadu → Tamil · Karnataka → Kannada ·
     Andhra Pradesh / Telangana → Telugu · anywhere else in India, or no answer → the Hindi version (as before).
     Preview any version with ?region=ml | ta | kn | te | hi. The server lookup only runs when FLAGS.geo is true. */
  var RG = (function () {
    var base = {
      notnow: 'Not now, Mom', msg: 'Message Mom', reply: 'Ask Mom anything\u2026', mom: 'Mom', av1: 'M', av2: 'D',
      group: 'Shaadi, Set, Go!', members: 'Mom, Dad, Sharma Aunty, You',
      ambush: 'No rishta ambush', momprof: 'Mom\u2019s 40 profiles', wedq: 'Shaadi?',
      lead: 'Meet them first. Bring the fam in when you\u2019re both sure. No surprise rishta ambush.',
      sitq: 'Endless swipes, zero intent. Situationship or shaadi? Nobody knows.',
      addr: 'beta', aunty: 'Sharma aunty', hi: 'Namaste beta! Have you eaten?', ok: 'ok ok', tag: 'na',
      line3: 'Sharma aunty\u2019s daughter. IIT. 5\u20194\u201d. sings.', wed: 'Finally! But you pick first. I\u2019ll bless when you\u2019re both sure \uD83D\uDE4F',
      extra: 'Eat first, then we\u2019ll talk.', explore: 'Exploring, shaadi on the horizon.'
    };
    function pack(o) { var p = {}; for (var k in base) p[k] = base[k]; for (var j in o) p[j] = o[j]; return p; }
    var amma = { notnow: 'Not now, Amma', msg: 'Message Amma', reply: 'Ask Amma anything\u2026', mom: 'Amma', av1: 'A', momprof: 'Amma\u2019s 40 profiles' };
    function south(o) { var p = {}; for (var k in amma) p[k] = amma[k]; for (var j in o) p[j] = o[j]; return pack(p); }
    var P = {
      hi: pack({}),
      ml: south({ av2: 'A', group: 'Kalyanam Committee', members: 'Amma, Achan, Bindu Aunty, You', ambush: 'No kalyanam ambush', wedq: 'Kalyanam?',
        lead: 'Meet them first. Bring the fam in when you\u2019re both sure. No surprise kalyanam ambush.', sitq: 'Endless swipes, zero intent. Situationship or kalyanam? Nobody knows.',
        addr: 'kutty', aunty: 'Bindu aunty', hi: 'Hai kutty! Kazhicho?', tag: 'alle', line3: 'Bindu aunty\u2019s daughter. Doctor. 5\u20194\u201d. Mohiniyattam since school.',
        wed: 'Finally! You pick first. Next Onam, two families, one sadya \uD83D\uDE0C', explore: 'Exploring, kalyanam on the horizon.', extra: 'Say yes and there\u2019s Vishu kaineettam for you \uD83D\uDE04' }),
      ta: south({ av2: 'A', group: 'Kalyanam Kacheri', members: 'Amma, Appa, Meenakshi Aunty, You', ambush: 'No kalyanam ambush', wedq: 'Kalyanam?',
        lead: 'Meet them first. Bring the fam in when you\u2019re both sure. No surprise kalyanam ambush.', sitq: 'Endless swipes, zero intent. Situationship or kalyanam? Nobody knows.',
        addr: 'kannu', aunty: 'Meenakshi aunty', hi: 'Vanakkam kannu! Saapteeya?', ok: 'seri seri', tag: 'illaya', line3: 'Meenakshi aunty\u2019s daughter. CA. Bharatanatyam since age five.',
        wed: 'Finally! You pick first. Next Pongal, both families at our place \uD83D\uDE0C', explore: 'Exploring, kalyanam on the horizon.', extra: 'Saapadu first, then we talk.' }),
      kn: south({ av2: 'A', group: 'Maduve Meeting', members: 'Amma, Appa, Shanthi Aunty, You', ambush: 'No maduve ambush', wedq: 'Maduve?',
        lead: 'Meet them first. Bring the fam in when you\u2019re both sure. No surprise maduve ambush.', sitq: 'Endless swipes, zero intent. Situationship or maduve? Nobody knows.',
        addr: 'kanda', aunty: 'Shanthi aunty', hi: 'Namaskara kanda! Oota aytha?', ok: 'sari sari', tag: 'alva', line3: 'Shanthi aunty\u2019s daughter. Bengaluru techie. Sings Bhavageethe.',
        wed: 'Finally! You pick first. Next Ugadi, holige for both families \uD83D\uDE0C', explore: 'Exploring, maduve on the horizon.', extra: 'Oota first, then we talk.' }),
      te: south({ av2: 'N', group: 'Pelli Choopulu HQ', members: 'Amma, Nanna, Padma Aunty, You', ambush: 'No surprise pelli choopulu', wedq: 'Pelli?',
        lead: 'Meet them first. Bring the fam in when you\u2019re both sure. No surprise pelli choopulu.', sitq: 'Endless swipes, zero intent. Situationship or pelli? Nobody knows.',
        addr: 'kanna', aunty: 'Padma aunty', hi: 'Namaskaram kanna! Tinnava?', ok: 'sare sare', tag: 'kada', line3: 'Padma aunty\u2019s daughter. US return. Kuchipudi since age six.',
        wed: 'Finally! You pick first. Next Sankranti, both families at our place \uD83D\uDE0C', explore: 'Exploring, pelli on the horizon.', extra: 'Bhojanam first, then we talk.' })
    };
    var STATE = { KL: 'ml', TN: 'ta', KA: 'kn', AP: 'te', TG: 'te', TS: 'te' };
    var code = 'hi', ready = false, waiters = [];
    function done(c) { if (ready) return; code = P[c] ? c : 'hi'; ready = true; applyDom(); waiters.splice(0).forEach(function (f) { f(); }); }
    function applyDom() {
      var p = P[code];
      $$('#gm [data-rg]').forEach(function (el) { var k = el.getAttribute('data-rg'); if (p[k] != null) el.textContent = p[k]; });
      $$('#gm [data-rg-ph]').forEach(function (el) { var k = el.getAttribute('data-rg-ph'); if (p[k] != null) el.setAttribute('placeholder', p[k]); });
    }
    function pick(v) { v = (v || '').toLowerCase(); var m = { kl: 'ml', tn: 'ta', ka: 'kn', ap: 'te', tg: 'te', ts: 'te', in: 'hi', intl: 'ml' }; return P[v] ? v : (m[v] || null); }
    function start() {
      if (ready || start.went) return; start.went = 1;
      var q = null; try { q = pick(new URLSearchParams(location.search).get('region')); } catch (e) {}
      if (q) return done(q);
      try { var c = sessionStorage.getItem('sv-rg'); if (c && P[c]) return done(c); } catch (e) {}
      /* V137 (round 15): the Kerala (Malayalam) version is the default for now, until /geo is live */
      var F = window.FLAGS || {};
      if (!F.geo || !window.fetch) return done('ml');
      var t = setTimeout(function () { done('ml'); }, 2500);
      fetch((window.SOLVVED_API || 'https://api.soulvved.com') + '/geo', { credentials: 'omit', cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          clearTimeout(t); if (!j) return done('hi');
          var c = String(j.country || '').toUpperCase() !== 'IN' && j.country ? 'ml' : (STATE[String(j.region || '').toUpperCase()] || 'hi');
          try { sessionStorage.setItem('sv-rg', c); } catch (e) {}
          done(c);
        })['catch'](function () { clearTimeout(t); done('hi'); });
    }
    return { start: start, code: function () { return code; }, p: function () { return P[code]; }, when: function (f) { if (ready) f(); else waiters.push(f); } };
  })();

  /* ---------------- hero: a live family group chat. It plays a short scene once, then anyone can reply to Mom.
     Mom's replies are written in advance and matched to what was typed: nothing typed is sent anywhere or stored. ---------------- */
  (function () {
    var log = $('#ychatlog'), form = $('#ychatf'), input = $('#ychati'), qr = $('#ychatqr');
    if (!log || !form) return;
    // the scene and Mom's replies come from the regional pack (see RG above)
    var SCENE, REPLIES, FALLBACK;
    function load() {
      var p = RG.p(), A = p.addr;
      /* V137 (round 14): a casual chat between Mom and you (no Soulvved message); it ends with Mom asking for questions */
      var m = p.mom.toLowerCase();
      SCENE = [
        ['l', p.mom, p.hi],
        ['r', 'You', 'yes ' + m + ' \uD83D\uDE44 in a meeting'],
        ['l', p.mom, p.line3],
        ['r', 'You', m + '. ' + p.mom.toUpperCase() + '. i\u2019ll find my own person'],
        ['l', p.mom, p.ok + '. you pick, I bless. I have my own login on Soulvved now \uD83D\uDE0E'],
        ['r', 'You', 'wait what'],
        ['l', p.mom, 'Any questions, ' + A + '? Ask me anything. About the app, or about life.']
      ];
      REPLIES = [
        [/\b(how|work|works|app|soulvved|process)\b/i, 'You two meet first. When you both say yes, the families connect. And I get my own login, ' + A + '!'],
        [/\b(free|cost|price|money|pay|paid|charge)\b/i, 'Ask the team, ' + A + '. They\u2019re telling early members first.'],
        [/\b(not now|later|busy|time|wait|space)\b/i, 'Ok ok. \u201cI\u2019d like a little more time\u201d is a real button in the app. I read about it.'],
        [/\b(shaadi|marry|marriage|wedding|rishta|kalyanam|maduve|pelli)\b/i, p.wed],
        [/\b(safe|safety|scam|fake|number|call|creep)\b/i, 'First call is planned by both of you and happens in the app, so your number stays private. I checked the FAQ.'],
        [/\b(dm|dms|chat|chats|read|private|privacy)\b/i, 'Your chats are private, ' + A + '. I have my own space to talk to the other family. Promise.'],
        [/\b(love|crush|date|dating|cute)\b/i, 'Love is fine. Love with the same intent is even better \uD83D\uDE0C'],
        [/\b(join|early|sign|signup|waitlist|download)\b/i, 'Tap \u201cGet in early\u201d! I\u2019ll wait here.'],
        [/\b(hi|hello|hey|namaste|hii|heyy|vanakkam|namaskara|namaskaram|hai)\b/i, p.hi],
        [/\b(no|nope|never|stop)\b/i, 'Fine. No pressure. (A little pressure.)']
      ];
      FALLBACK = ['Hmm. Tell me more, ' + A + '.', 'Forwarding this to the family group \uD83D\uDE04', p.extra, 'Ok. Should I ask ' + p.aunty + '? Just kidding.'];
    }
    var fb = 0, busy = false, played = false, timers = [];
    function scrollEnd() { log.scrollTop = log.scrollHeight; }
    function bubble(k, who, text) {
      var p = document.createElement('p'); p.className = 'y-cm ' + k;
      if (who && k !== 'r') { var b = document.createElement('b'); b.textContent = who; p.appendChild(b); }
      p.appendChild(document.createTextNode(text)); log.appendChild(p); scrollEnd(); return p;
    }
    function typing(k) { var p = document.createElement('p'); p.className = 'y-cm t ' + k; p.setAttribute('aria-hidden', 'true'); p.innerHTML = '<i></i><i></i><i></i>'; log.appendChild(p); scrollEnd(); return p; }
    function later(fn, ms) { timers.push(setTimeout(fn, reduce ? 0 : ms)); }
    function play() {
      if (played) return; played = true; load();
      if (reduce) { SCENE.forEach(function (m) { bubble(m[0], m[1], m[2]); }); si = SCENE.length; return; }
      (function next() {
        if (si >= SCENE.length) return;
        var m = SCENE[si]; sT = typing(m[0]);
        later(function () { sT.remove(); sT = null; bubble(m[0], m[1], m[2]); si++; later(next, m[0] === 's' ? 1300 : 750); }, m[0] === 'r' ? 650 : 950);
      })();
    }
    /* V137: someone types before or while the opening scene plays: show the rest of the scene at once, then answer */
    var si = 0, sT = null;
    function flushScene() {
      if (!played) { played = true; load(); }
      if (si >= SCENE.length) return;
      timers.forEach(clearTimeout); timers = [];
      if (sT) { sT.remove(); sT = null; }
      while (si < SCENE.length) { var m = SCENE[si++]; bubble(m[0], m[1], m[2]); }
    }
    /* V137: Mom answers anything typed. The AI brain (our server, FLAGS.chat) first when it's on, else the built-in one */
    var hist = [];
    function answer(text) {
      if (!REPLIES) load();
      if (window.MomChat) return MomChat.reply(text, RG.p());
      var r = null;
      for (var k = 0; k < REPLIES.length; k++) if (REPLIES[k][0].test(text)) { r = REPLIES[k][1]; break; }
      if (!r) { r = FALLBACK[fb % FALLBACK.length]; fb++; }
      return r;
    }
    function send(text) {
      text = (text || '').replace(/\s+/g, ' ').trim().slice(0, 200);
      if (!text || busy) return;
      flushScene();
      busy = true; bubble('r', 'You', text); input.value = '';
      var t0 = Date.now(), t = null;
      later(function () { t = typing('l'); }, 350);
      var ai = window.MomChat ? MomChat.ask(text, hist, RG.code && RG.code()) : Promise.resolve(null);
      ai.then(function (r) {
        var msg = r || answer(text), wait = Math.max(0, 1100 + Math.min(900, text.length * 12) - (Date.now() - t0));
        later(function () {
          if (t) t.remove();
          bubble('l', RG.p().mom, msg);
          hist.push({ role: 'user', text: text }, { role: 'mom', text: msg }); if (hist.length > 16) hist.splice(0, hist.length - 16);
          busy = false;
        }, wait);
      });
    }
    form.addEventListener('submit', function (e) { e.preventDefault(); if (!on) return; send(input.value); });
    if (qr) $$('button', qr).forEach(function (b) { b.addEventListener('click', function () { if (on) send(b.textContent); }); });
    /* the scene starts once the loader has gone and the hero is on screen */
    var heroObs = new IntersectionObserver(function (es) {
      if (es[0].isIntersecting && on && H.classList.contains('lo')) { RG.start(); RG.when(function () { setTimeout(play, 900); }); heroObs.disconnect(); }
    }, { threshold: .3 });
    /* re-arm the observer whenever the loader finishes (re-observing makes it report the current state again) */
    var arm = function () { if (played) return; heroObs.unobserve(log); heroObs.observe(log); };
    new MutationObserver(function () { if (H.classList.contains('lo') && on) arm(); }).observe(H, { attributes: true, attributeFilter: ['class'] });
    new MutationObserver(function () { if (on && H.classList.contains('lo')) arm(); }).observe(B, { attributes: true, attributeFilter: ['class'] });
    arm();
  })();

  /* ---------------- "Spill the tea" taps the chai glass (same as before) ---------------- */
  (function () {
    var b = $('#gspill'); if (!b) return;
    b.addEventListener('click', function () {
      var sec = $('#g5'), hit = sec && $('.chai-hit', sec), ed = sec && $('.chai-ed', sec);
      if (hit && !hit.hidden && hit.getClientRects().length) hit.click();
      else if (ed) ed.focus();
      else if (sec) sec.scrollIntoView({ block: 'center' });
    });
  })();

  /* ---------------- two worlds: the three profile cards take turns at the front ---------------- */
  (function () {
    var box = $('#gm .y-swp'); if (!box) return;
    var cs = $$('i', box), order = [2, 0, 1], vis = false, hov = false;   /* order[slot] = card; slot 0 is the front */
    function lay() { order.forEach(function (ci, slot) { var c = cs[ci]; c.classList.remove('s0', 's1', 's2'); c.classList.add('s' + slot); }); }
    function step() { if (!on || !vis || hov || reduce) return; order = [order[2], order[0], order[1]]; lay(); }
    lay();
    new IntersectionObserver(function (es) { vis = es[0].isIntersecting; }).observe(box);
    box.addEventListener('pointerenter', function () { hov = true; }); box.addEventListener('pointerleave', function () { hov = false; });
    setInterval(step, 2600);
  })();

  /* ---------------- intent tickets (radio group) ---------------- */
  var tix = $$('#git .y-tix');
  function pick(k) { tix.forEach(function (b, i) { b.setAttribute('aria-checked', i === k ? 'true' : 'false'); b.tabIndex = i === k ? 0 : -1; }); }
  tix.forEach(function (b, k) {
    b.addEventListener('click', function () { pick(k); });
    b.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0; if (!d) return; e.preventDefault(); var n = (k + d + tix.length) % tix.length; tix[n].focus(); pick(n); });
  });
  pick(2);

  /* ---------------- how it works: the panels slide sideways while the section is pinned ---------------- */
  var hw = $('#ghw'), tr = hw && $('.y-hw-tr', hw), bar = hw && $('.y-hw-bar', hw);
  /* the phones keep their real proportions and shrink only if the panel is shorter than a phone */
  function fitPhones() {
    var st = $('#ghw .y-step'); if (!st) return;
    var cs = getComputedStyle(st), room = st.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    var z = desk() && B.classList.contains('y-anim') ? clamp(room / 462, .55, 1) : 1;
    if (hw && hw.__z !== z) { hw.__z = z; hw.style.setProperty('--mpz', z.toFixed(3)); }
  }
  function hwFrame(vh) {
    if (!tr) return;
    if (!(desk() && B.classList.contains('y-anim'))) { if (tr.__x != null) { tr.style.transform = ''; tr.__x = null; hw.style.height = ''; hw.__h = 0; } return; }
    var dist = Math.max(0, tr.scrollWidth - innerWidth), hgt = Math.round(vh + dist * 1.1);
    if (hw.__h !== hgt) { hw.__h = hgt; hw.style.height = hgt + 'px'; }
    var r = hw.getBoundingClientRect(); if (r.bottom < 0 || r.top > vh) return;
    var p = clamp(-r.top / Math.max(1, hw.offsetHeight - vh), 0, 1), x = (-p * dist).toFixed(1);
    if (tr.__x !== x) { tr.__x = x; tr.style.transform = 'translate3d(' + x + 'px,0,0)'; if (bar) bar.style.setProperty('--p', p.toFixed(3)); }
  }

  /* ---------------- chapters: side lines ---------------- */
  var chapters = [], gdHTML = null;
  function buildChapters() {
    chapters = $$('#gm section[data-gdot]').filter(function (s) { return !s.hidden; });
    var gd = $('#gd'); if (!gd) return; if (gdHTML == null) gdHTML = gd.innerHTML;
    gd.innerHTML = chapters.map(function (s, i) { return '<a href="#' + s.id + '" aria-label="' + s.dataset.gdot + '"' + (i ? '' : ' class="on"') + '></a>'; }).join('');
  }

  /* ---------------- smooth wheel scroll (lerp .1, like Lenis) ---------------- */
  var sTarget = scrollY, sCur = scrollY, smoothing = false, setY = -1;
  function maxY() { return H.scrollHeight - innerHeight; }
  addEventListener('wheel', function (e) {
    if (!on || reduce || !fine || e.ctrlKey) return;
    if (e.target.closest && e.target.closest('dialog, textarea, [contenteditable], .mnav, #mnav, .y-chat-log, .nts-view, .rthx-w')) return;
    var d = $('#dlg'); if (d && d.open) return;
    e.preventDefault();
    if (!smoothing) sTarget = sCur = scrollY;
    sTarget = clamp(sTarget + e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1), 0, maxY());
    smoothing = true;
  }, { passive: false });
  function jumpTo(y) { smoothing = false; sTarget = sCur = y; scrollTo({ top: y, behavior: 'instant' }); }
  window.__gxTo = function (y) { if (!on) return; if (reduce) { jumpTo(y); return; } if (!smoothing) sCur = scrollY; sTarget = clamp(y, 0, maxY()); smoothing = true; };
  ['keydown', 'pointerdown', 'touchstart'].forEach(function (t) { addEventListener(t, function (e) { if (t === 'keydown' && ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].indexOf(e.key) < 0) return; if (t === 'pointerdown' && e.pointerType === 'mouse' && e.button !== 1) return; smoothing = false; }, { passive: true }); });

  /* ---------------- transition 1 → 2 (umohsg-style): the hero's star grows until the screen is lime,
     then the lime lifts away with a wavy edge and section 2 is underneath.
     transition 2 → 3: section 3 rises over section 2 like a sheet, inset and curved at the top, then flattens. ---------------- */
  var stack = $('#gm .y-stack'), hero = $('#g1'), why = $('#gwy'), twS = $('#gtw'), twIn = twS && $(':scope > .y-in', twS), fx = $('#yfx');
  var fxStar = fx && $('.y-fx-star', fx), fxSheet = fx && $('.y-fx-sheet', fx), fxWave = fx && $('.y-fx-wave', fx), spark = $('#g1 .y-st-spark');
  var vel = 0, prevY = scrollY;
  function sm2(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function transFrame(vh, y) {
    if (!B.classList.contains('y-anim') || !hero || !fx) return;
    var vw = innerWidth, nh = (document.querySelector('nav') || {}).offsetHeight || 70;
    /* phase 1: the star */
    /* when the card is taller than the screen (phones), the star waits until the end of the card is in view */
    var start = B.classList.contains('y-pin1') ? 0 : Math.max(0, card.offsetTop + card.offsetHeight - vh * .85);
    var hr = hero.getBoundingClientRect(), p1 = clamp((-hr.top - start) / (vh * .9), 0, 1), e1 = sm2(p1);
    var stTop = stack.__vh === vh ? stack.getBoundingClientRect().top : null;
    var sr0 = spark ? spark.getBoundingClientRect() : null;
    /* section 2 is tucked behind the last screen of the hero (the stack is pulled up by one screen), so it is
       already in place, stuck at the top, the moment the star has filled the screen. The next screen of scrolling
       lifts the lime like a curtain off a still section 2 (section 3 is pushed one screen further down for this). */
    if (stack.__vh !== vh) { stack.__vh = vh; stack.style.marginTop = (-vh) + 'px'; if (twS) twS.style.marginTop = vh + 'px'; }
    var q2 = clamp(-(stTop == null ? stack.getBoundingClientRect().top : stTop) / vh, 0, 1);
    var live = p1 > 0.002 && q2 < .999;
    if (fx.classList.contains('on') !== live) fx.classList.toggle('on', live);
    if (spark) setS(spark, 'opacity', p1 > 0.002 ? '0' : '');
    setS(card, 'transform', p1 > 0 && p1 < 1 ? 'scale(' + (1 - .05 * e1).toFixed(4) + ')' : '');
    if (!live) { setS(card, 'opacity', ''); setS(hero, 'visibility', ''); return; }
    /* the star is drawn as a vector outline (clip-path) on a full-screen layer at its real size each frame:
       it stays sharp at any size and can never spill past the screen. It glides to the centre of the visible
       area early, grows fully inside the screen first, and only then outgrows it as the lime fills in. */
    var sr = sr0 || { left: vw * .7, top: vh * .4, width: 34, height: 34 };
    var sx = sr.left + sr.width / 2, sy = sr.top + sr.height / 2, tx = vw / 2, ty = nh + (vh - nh) / 2;
    var m = sm2(p1 / .45), cx = sx + (tx - sx) * m, cy = sy + (ty - sy) * m;
    var fit = Math.min(vw, vh - nh) * .46;                                   /* tip radius that still fits the screen */
    /* the radius at which the star covers every corner of THIS screen (its narrowest point is ~0.43 of the tip radius) */
    var far = Math.max(Math.hypot(cx, cy), Math.hypot(vw - cx, cy), Math.hypot(cx, vh - cy), Math.hypot(vw - cx, vh - cy));
    var full = far / .43 * 1.12;
    var R0 = spark ? sr.width / 2 : 17, R = p1 < .5 ? R0 + (fit - R0) * sm2(p1 / .5) : fit + (full - fit) * sm2((p1 - .5) / .5);    /* covers the screen just as p1 reaches 1 */
    fxStar.style.clipPath = starPath(cx, cy, R, p1 * 120);
    /* the lime sheet fades in under the star, then rides up with the wave as section 2 arrives */
    /* the lime background stays hidden until the star itself covers every corner of the screen
       (the star's narrowest point, between two tips, is about 0.43 of its tip radius), then switches on unseen */
    var covered = R * .43 >= far || p1 >= .999, waveH = vh * .16;
    setS(fxSheet, 'opacity', covered ? '1' : '0');
    setS(fxStar, 'opacity', covered ? '0' : '1');
    setS(card, 'opacity', covered ? '0' : '');
    setS(hero, 'visibility', covered ? 'hidden' : '');   /* under the lime the whole hero bows out, so only section 2 is behind the curtain (no dark band) */
    fxSheet.style.transform = 'translate3d(0,' + (-q2 * (vh + waveH)).toFixed(1) + 'px,0)';
    fxWave.style.transform = 'translate3d(' + (-(p1 * .15 + q2 * .35) * 100).toFixed(2) + '%,0,0) scaleY(' + (1 - q2 * .4).toFixed(3) + ')';
  }
  function sheetFrame(vh, y) {
    if (!twS) return;
    if (!B.classList.contains('y-anim')) return;
    var r = twS.getBoundingClientRect();
    if (why.__vh !== vh || why.__w !== innerWidth) { why.__vh = vh; why.__w = innerWidth; why.__oh = why.offsetHeight; }
    setV(why, '--wt', Math.min(0, vh - why.__oh) + 'px');
    var d = y - prevY; prevY = y; if (Math.abs(d) > 300) d = 0; vel += (d - vel) * .2;
    if (r.top > vh || r.top < -vh) { if (twS.__q !== 1) { setV(twS, '--sx', '0px'); setV(twS, '--sr', '0px'); setV(twIn, '--sk', '0deg'); twS.__q = 1; } return; }
    var q = clamp((vh - r.top) / (vh * .9), 0, 1), e = 1 - Math.pow(1 - q, 2);
    twS.__q = q;
    setV(twS, '--sx', ((1 - e) * (desk() ? vw5() : 16)).toFixed(0) + 'px');
    setV(twS, '--sr', ((1 - e) * (desk() ? 170 : 90)).toFixed(0) + 'px');
    var sk = r.top > 0 ? clamp(vel * .05, -2.2, 2.2) * (1 - e * .6) : 0;
    setV(twIn, '--sk', sk.toFixed(1) + 'deg');
  }
  function vw5() { return innerWidth * .05; }
  /* does the hero card fit on screen (then it holds still while the star grows)? decided once per screen size,
     never per frame, so the layout can't flip while scrolling */
  function decidePin() {
    if (!card || !B.classList.contains('y-anim')) return;
    var nh = (document.querySelector('nav') || {}).offsetHeight || 70;
    B.classList.toggle('y-pin1', card.offsetHeight + nh + 4 <= innerHeight + 1);
  }
  /* the hero sparkle's outline (same curves as its SVG, a 24-unit box), scaled to tip radius R, turned by deg */
  var STAR = [[12, 0], [12.8, 6.6], [17.4, 11.2], [24, 12], [17.4, 12.8], [12.8, 17.4], [12, 24], [11.2, 17.4], [6.6, 12.8], [0, 12], [6.6, 11.2], [11.2, 6.6], [12, 0]];
  function starPath(cx, cy, R, deg) {
    var k = R / 12, a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    var pt = function (p) { var x = (p[0] - 12) * k, y = (p[1] - 12) * k; return (cx + x * c - y * s).toFixed(1) + ' ' + (cy + x * s + y * c).toFixed(1); };
    var d = 'M' + pt(STAR[0]);
    for (var i = 1; i < STAR.length; i += 3) d += 'C' + pt(STAR[i]) + ' ' + pt(STAR[i + 1]) + ' ' + pt(STAR[i + 2]);
    return 'path("' + d + 'Z")';
  }
  function transOff() {
    [card, hero, spark, fxSheet, fxStar, twS, twIn, why].forEach(function (x) { if (x) x.__ps = null; });
    if (fx) fx.classList.remove('on'); if (spark) spark.style.opacity = ''; if (card) { card.style.transform = ''; card.style.opacity = ''; } if (hero) hero.style.visibility = '';
    if (stack) { stack.style.marginTop = ''; stack.__vh = 0; } if (twS) twS.style.marginTop = '';
    B.classList.remove('y-pin1');
    if (twS) { twS.style.removeProperty('--sx'); twS.style.removeProperty('--sr'); twS.__q = null; } if (twIn) twIn.style.removeProperty('--sk');
    if (why) why.style.removeProperty('--wt');
  }

  /* ---------------- the frame loop ---------------- */
  var lastY = -1, lastW = 0, darkSecs = [];
  function frame() {
    if (!on) return;
    var y = scrollY, vh = innerHeight;
    if (smoothing) {
      if (setY >= 0 && Math.abs(y - setY) > 3) smoothing = false;
      else { sCur += (sTarget - sCur) * .1; if (Math.abs(sTarget - sCur) < .5) { sCur = sTarget; smoothing = false; } scrollTo({ top: sCur, behavior: 'instant' }); y = scrollY; setY = y; }
    } else setY = -1;
    if (y !== lastY || innerWidth !== lastW) {
      if (innerWidth !== lastW) { layBurst(); fitPhones(); }
      lastY = y; lastW = innerWidth;
      var cur = 0, dark = false;
      chapters.forEach(function (s, i) { var r = s.getBoundingClientRect(); if (r.top <= vh * .5) cur = i; });
      darkSecs.forEach(function (s) { if (!s) return; var r = s.getBoundingClientRect(); if (r.top <= vh * .5 && r.bottom > vh * .5) dark = true; });
      hwFrame(vh); transFrame(vh, y); sheetFrame(vh, y);
      if (B.classList.contains('y-dark') !== dark) B.classList.toggle('y-dark', dark);
      var gd = $('#gd'); if (gd) { var cid = '#' + (chapters[cur] && chapters[cur].id); for (var k = 0; k < gd.children.length; k++) { var x = gd.children[k], w2 = x.getAttribute('href') === cid; if (x.classList.contains('on') !== w2) x.classList.toggle('on', w2); } }
    }
    requestAnimationFrame(frame);
  }
  addEventListener('resize', function () { clearTimeout(frame.rt); frame.rt = setTimeout(function () { if (on) { lastY = -1; lastW = 0; decidePin(); } }, 150); });
  document.addEventListener('gx:rebuild', function () { if (on) { buildChapters(); lastY = -1; } });

  /* ---------------- switch on / off with GenZ ---------------- */
  var failT = 0;
  function enable() {
    on = true; RG.start(); B.classList.add('gx'); B.classList.toggle('y-anim', !reduce);
    darkSecs = [$('#g1'), why, merge, $('#g5'), $('.ft')];
    buildChapters(); swapIn(); photos(); peelOn(); observe(); layBurst(); decidePin(); fitPhones(); setTimeout(function () { decidePin(); fitPhones(); }, 1500);
    whenLoaded(); clearTimeout(failT); failT = setTimeout(heroIn, 7000);
    sTarget = sCur = scrollY; smoothing = false; lastY = -1; lastW = 0; requestAnimationFrame(frame);
  }
  function disable() {
    on = false; smoothing = false;
    ['gx', 'y-anim', 'y-in-done', 'y-dark'].forEach(function (c) { B.classList.remove(c); });
    swapOut(); if (io) io.disconnect(); resetEdits(); transOff();
    $$('#gm .y-on').forEach(function (x) { x.classList.remove('y-on'); });
    var gd = $('#gd'); if (gd && gdHTML != null) gd.innerHTML = gdHTML;
    if (tr) { tr.style.transform = ''; tr.__x = null; } if (hw) { hw.style.height = ''; hw.__h = 0; }
  }
  function sync() { var w = want(); if (w && !on) enable(); else if (!w && on) disable(); }
  new MutationObserver(sync).observe(B, { attributes: true, attributeFilter: ['class'] });
  sync();
})();
