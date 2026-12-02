/* =====================================================================
   V137 (round 17) · the "thread" background (soft contour lines that drift with the scroll and bend around the pointer)
   on the SEO pages (How it works, FAQ, Safety & privacy, Blog + articles, Support) and Our Story.
   It is the same effect as the home page (lv.js), built as a small separate file because those pages do not load lv.js.
   One fixed canvas behind the page; redrawn only when the scroll or the pointer moves. Light: violet lines; Dark: warm white.
   ===================================================================== */
(function () {
  'use strict';
  var B = document.body, H = document.documentElement;
  var cv = document.createElement('canvas'), ctx = cv.getContext && cv.getContext('2d');
  if (!ctx) return;
  cv.className = 'th-cv'; cv.setAttribute('aria-hidden', 'true');
  var st = document.createElement('style');
  st.textContent = '.th-cv{position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none}' +
    'html.th-on{background:#fff}html.th-on.dark{background:#09070C}' +
    'html.th-on body{background:transparent!important}' +
    'html.th-on .os3,html.th-on .os3 .osg{background:transparent!important}';
  document.head.appendChild(st);
  B.insertBefore(cv, B.firstChild); H.classList.add('th-on');

  var reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var W = 0, VH = 0, DPR = 1, CEN = [], PAR = .35;
  var mX = -9999, mY = -9999, sX = -9999, sY = -9999, mS = 0, sS = 0, drawQ = false, idleT = 0;
  function rnd(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function dark() { return H.classList.contains('dark') || B.classList.contains('dark'); }
  function curve(g, P, ox, oy) {            /* a closed ring as one smooth curve through the midpoints */
    var L = P.length - 2, mx = (P[L - 2] + P[0]) / 2 + ox, my = (P[L - 1] + P[1]) / 2 + oy;
    g.moveTo(mx, my);
    for (var k = 0; k < L; k += 2) {
      var nx = k + 2 < L ? k + 2 : 0;
      g.quadraticCurveTo(P[k] + ox, P[k + 1] + oy, (P[k] + P[nx]) / 2 + ox, (P[k + 1] + P[nx + 1]) / 2 + oy);
    }
  }
  function size() {
    DPR = Math.min(window.devicePixelRatio || 1, innerWidth < 861 ? 1 : 1.5);
    W = innerWidth; VH = innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(VH * DPR);
    var worldH = H.scrollHeight * PAR + VH + 400, n = Math.ceil(worldH / 520);
    CEN = [];
    for (var i = 0; i < n; i++) {
      var C = { x: W * (i % 2 ? .78 : .2) + (rnd(i) - .5) * W * .25, y: i * 520 + rnd(i + 9) * 160 - 120, p: rnd(i + 3) * 6, q: rnd(i + 5) * 6, rr: 300 + rnd(i + 7) * 120, rings: [] };
      var path = window.Path2D ? new Path2D() : null;
      for (var r = 26; r < C.rr; r += 24) {
        var N = Math.min(240, Math.max(60, r * .7 | 0)), pts = new Float32Array((N + 1) * 2);
        for (var k = 0; k <= N; k++) {
          var t = k / N * 6.2832, w = 1 + .17 * Math.sin(3 * t + C.p + r * .013) + .08 * Math.sin(5 * t + C.q) + .03 * Math.sin(9 * t + r * .05);
          pts[k * 2] = Math.cos(t) * r * w * 1.2; pts[k * 2 + 1] = Math.sin(t) * r * w * .78;
        }
        if (path) curve(path, pts, 0, 0);
        C.rings.push(pts);
      }
      C.path = path; CEN.push(C);
    }
    queueDraw();
  }
  var TMP = new Float32Array(2 * 242);
  function draw() {
    drawQ = false;
    var dk = dark(), BASE = dk ? 'rgba(247,241,243,.075)' : 'rgba(76,60,196,.13)', HOT = dk ? 'rgba(217,212,255,' : 'rgba(76,60,196,';
    sX += (mX - sX) * .14; sY += (mY - sY) * .14; sS += (mS - sS) * .1;
    var off = (window.pageYOffset || H.scrollTop || 0) * PAR, R2 = 220 * 220, pull = .7 * sS, gr = null;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, W, VH); ctx.lineWidth = 1;
    if (sS > .02) {
      gr = ctx.createRadialGradient(sX, sY, 0, sX, sY, 320);
      gr.addColorStop(0, HOT + ((dk ? .09 : .13) + (dk ? .22 : .32) * sS).toFixed(3) + ')'); gr.addColorStop(1, BASE);
    }
    for (var c = 0; c < CEN.length; c++) {
      var C = CEN[c], cy = C.y - off;
      if (cy < -C.rr - 40 || cy > VH + C.rr + 40) continue;
      var near = pull > .005 && Math.abs(sX - C.x) < C.rr * 1.25 + 420 && Math.abs(sY - cy) < C.rr * .8 + 420;
      if (!near && C.path) {
        ctx.setTransform(DPR, 0, 0, DPR, C.x * DPR, cy * DPR); ctx.strokeStyle = BASE; ctx.stroke(C.path); ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        continue;
      }
      ctx.strokeStyle = gr || BASE; ctx.beginPath();
      for (var q = 0; q < C.rings.length; q++) {
        var P = C.rings[q], L = P.length, D = TMP.length >= L ? TMP : (TMP = new Float32Array(L));
        for (var k = 0; k < L; k += 2) {
          var x = C.x + P[k], y = cy + P[k + 1], dx = x - sX, dy = y - sY, d2 = dx * dx + dy * dy;
          if (d2 < R2 * 6) { var f = pull * Math.exp(-d2 / R2); x += dx * f; y += dy * f; }
          D[k] = x; D[k + 1] = y;
        }
        curve(ctx, D.length === L ? D : D.subarray(0, L), 0, 0);
      }
      ctx.stroke();
    }
    if (Math.abs(mX - sX) > .5 || Math.abs(mY - sY) > .5 || Math.abs(mS - sS) > .01) queueDraw();
  }
  function queueDraw() { if (!drawQ) { drawQ = true; requestAnimationFrame(draw); } }
  size();
  addEventListener('resize', size);
  addEventListener('scroll', queueDraw, { passive: true });
  addEventListener('load', function () { setTimeout(size, 300); });            /* the page is taller once fonts and images are in */
  setTimeout(size, 1500);
  new MutationObserver(queueDraw).observe(H, { attributes: true, attributeFilter: ['class'] });   /* Light <-> Dark */
  if (!reduce) {
    addEventListener('pointermove', function (e) {
      if (sX < -999) { sX = e.clientX; sY = e.clientY; }
      mX = e.clientX; mY = e.clientY; mS = 1;
      clearTimeout(idleT); idleT = setTimeout(function () { mS = .35; queueDraw(); }, 1400);
      queueDraw();
    }, { passive: true });
    document.addEventListener('pointerleave', function () { mS = 0; queueDraw(); });
  }
})();
