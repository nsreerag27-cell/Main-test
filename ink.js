/* =====================================================================
   V137 · GENZ Safety · liquid ink that follows the mouse
   A thick black ink trail follows the pointer over the yellow Safety board, tapers and shrinks away.
   Wherever the ink passes, the board flips: black text turns white, the black pills turn white, with a thin
   rainbow edge where the ink meets them (inspired by the user's reference recording).
   How: two small WebGL canvases on top of the board draw the same ink shape (metaballs):
     A (blend "difference")  flips the colours under the ink,
     B (blend "saturation", grey) takes the colour out again, so the result is black and white.
   Desktop mouse only (no effect on touch); off for "reduce motion"; it draws only while ink is on screen.
   ===================================================================== */
(function () {
  'use strict';
  var board = document.querySelector('#gsf .y-sf-board');
  if (!board) return;
  var B = document.body;
  var fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)');
  var red = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  var N = 72;                       /* most ink drops alive at once */
  var pts = [];                     /* {x, y, r, t} in board pixels, t = birth time */
  var cvA = null, cvB = null, A = null, Bk = null, raf = 0, W = 0, H = 0, S = 0.6;
  var px = null, py = null, inside = false, rect = null, ready = false, failed = false;

  function want() { return B.classList.contains('genz') && fine && fine.matches && !(red && red.matches); }

  var VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  /* metaball field; mode 0 = colour flip (with a slightly different edge per colour channel = the rainbow rim),
     mode 1 = plain grey (slightly inside, so the rim stays coloured) */
  var FS = [
    'precision highp float;',
    'uniform vec3 P[' + N + '];uniform int n;uniform float mode;uniform vec2 res;uniform float sc;',
    /* distance to the ink edge in px (negative inside); the drops melt together with a smooth minimum */
    'float f(vec2 q){float a=1e4;for(int i=0;i<' + N + ';i++){if(i>=n)break;float b=length(q-P[i].xy)-P[i].z;float h=clamp(.5+.5*(b-a)/22.,0.,1.);a=mix(b,a,h)-22.*h*(1.-h);}return a;}',
    'void main(){',
    ' vec2 q=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/sc;',
    ' float v=f(q);',
    ' if(mode<.5){',
    '  float r=smoothstep(1.2,-1.2,v-1.6),g=smoothstep(1.2,-1.2,v),b=smoothstep(1.2,-1.2,v+1.6);',
    '  gl_FragColor=vec4(vec3(1.,1.,.31)*vec3(r,g,b),max(r,max(g,b)));',
    ' }else{',
    '  float a=smoothstep(1.2,-1.2,v+2.4);',
    '  gl_FragColor=vec4(vec3(.5)*a,a);',
    ' }',
    '}'
  ].join('\n');

  function makeGL(cv, mode) {
    var gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false, depth: false, stencil: false });
    if (!gl) return null;
    function sh(t, src) { var s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; }
    var v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS);
    if (!v || !f) return null;
    var pr = gl.createProgram(); gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(gl.getUniformLocation(pr, 'mode'), mode);
    gl.clearColor(0, 0, 0, 0);
    return { gl: gl, P: gl.getUniformLocation(pr, 'P'), n: gl.getUniformLocation(pr, 'n'), res: gl.getUniformLocation(pr, 'res'), sc: gl.getUniformLocation(pr, 'sc') };
  }

  function setup() {
    if (ready || failed) return ready;
    cvA = document.createElement('canvas'); cvB = document.createElement('canvas');
    cvA.className = 'y-ink y-ink-a'; cvB.className = 'y-ink y-ink-b';
    cvA.setAttribute('aria-hidden', 'true'); cvB.setAttribute('aria-hidden', 'true');
    A = makeGL(cvA, 0); Bk = makeGL(cvB, 1);
    if (!A || !Bk) { failed = true; cvA = cvB = null; return false; }
    board.appendChild(cvA); board.appendChild(cvB);
    ready = true; size();
    return true;
  }

  function size() {
    if (!ready) return;
    W = board.clientWidth; H = board.clientHeight;
    /* drawn at 60% size and stretched: the ink edge stays smooth and the work per frame is small */
    var w = Math.max(1, Math.round(W * S)), h = Math.max(1, Math.round(H * S));
    [[cvA, A], [cvB, Bk]].forEach(function (c) {
      if (c[0].width !== w || c[0].height !== h) { c[0].width = w; c[0].height = h; }
      c[1].gl.viewport(0, 0, w, h);
      c[1].gl.uniform2f(c[1].res, w, h); c[1].gl.uniform1f(c[1].sc, S);
    });
  }

  /* drop size over a drop's life (ms): swells in, holds, then shrinks away */
  var LIFE = 1150;
  function grow(age) {
    if (age < 90) return 0.55 + 0.45 * (age / 90);
    if (age < 380) return 1;
    var k = (age - 380) / (LIFE - 380); return k >= 1 ? 0 : 1 - k * k * (3 - 2 * k);
  }
  var R0 = 30, seed = 0;
  function add(x, y, now, sp) {
    seed = (seed + 0.618034) % 1;
    var r = R0 * (0.78 + 0.42 * seed) * (1 + Math.min(0.35, sp / 900));
    pts.push({ x: x, y: y, r: r, t: now });
    if (pts.length > N) pts.shift();
  }

  /* V137 round 14: instant response.
     - the WebGL canvases are made while the section is still coming up the screen (not on the first touch);
     - the mouse position is kept in screen coordinates and turned into board coordinates every frame, so a scroll
       under a still mouse doesn't stop the ink, and a mouse that just rests on the board keeps a blob under it;
     - only the part of the canvas around the ink is drawn (scissor box), so fast moves stay smooth. */
  var lastT = 0, buf = new Float32Array(N * 3), cx = null, cy = null, rest = 0;
  function frame(now) {
    raf = 0;
    if (!ready || !want()) { clearAll(); return; }
    rect = board.getBoundingClientRect();
    if (inside && cx != null) {
      px = cx - rect.left; py = cy - rect.top;
      if (px < 0 || py < 0 || px > rect.width || py > rect.height) inside = false;
    }
    /* new drops along the path the pointer travelled since the last frame */
    if (inside && px != null) {
      var last = pts.length ? pts[pts.length - 1] : null;
      var fresh = last && now - last.t < 120;
      var lx = fresh ? last.x : px, ly = fresh ? last.y : py;
      var d = Math.hypot(px - lx, py - ly), dt = Math.max(8, now - (lastT || now - 16));
      if (!fresh || d > 2) {
        var sp = d / dt * 1000, step = Math.max(10, d / 12), k = Math.max(1, Math.ceil(d / step));
        for (var i = 1; i <= k; i++) add(lx + (px - lx) * i / k, ly + (py - ly) * i / k, now - (k - i) * (dt / k), sp);
        rest = now;
      } else if (now - rest > 110) { add(px, py, now - 90, 0); rest = now; }   /* resting mouse: keep a blob under it */
    }
    lastT = now;
    /* age the drops and find the box around them */
    var m = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (var j = 0; j < pts.length; j++) {
      var p = pts[j], g = grow(now - p.t);
      if (g <= 0.02) continue;
      var r = p.r * g;
      buf[m * 3] = p.x; buf[m * 3 + 1] = p.y; buf[m * 3 + 2] = r; m++;
      if (p.x - r < x0) x0 = p.x - r; if (p.y - r < y0) y0 = p.y - r; if (p.x + r > x1) x1 = p.x + r; if (p.y + r > y1) y1 = p.y + r;
    }
    while (pts.length && now - pts[0].t > LIFE) pts.shift();
    draw(m, x0 - 30, y0 - 30, x1 + 30, y1 + 30);
    if (m || inside) raf = requestAnimationFrame(frame);
  }
  var drew = false;
  function draw(m, x0, y0, x1, y1) {
    [A, Bk].forEach(function (c) {
      var gl = c.gl;
      gl.disable(gl.SCISSOR_TEST);
      if (drew || !m) gl.clear(gl.COLOR_BUFFER_BIT);
      if (!m) return;
      var w = c === A ? cvA.width : cvB.width, h = c === A ? cvA.height : cvB.height;
      var sx = Math.max(0, Math.floor(x0 * S)), sy = Math.max(0, Math.floor(y0 * S)), ex = Math.min(w, Math.ceil(x1 * S)), ey = Math.min(h, Math.ceil(y1 * S));
      if (ex <= sx || ey <= sy) return;
      gl.enable(gl.SCISSOR_TEST); gl.scissor(sx, h - ey, ex - sx, ey - sy);
      gl.uniform3fv(c.P, buf); gl.uniform1i(c.n, m);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
    drew = m > 0;
  }
  function clearAll() { pts = []; if (ready) { drew = true; draw(0); } }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  function track(e) {
    if (e.pointerType !== 'mouse' || !want() || !setup()) return;
    cx = e.clientX; cy = e.clientY; inside = true; kick();
  }
  board.addEventListener('pointerenter', track);
  board.addEventListener('pointerover', track);
  board.addEventListener('pointermove', track, { passive: true });
  board.addEventListener('pointerleave', function () { inside = false; cx = cy = px = py = null; });
  /* the page scrolls under a still mouse: keep going from where the mouse is now */
  addEventListener('scroll', function () { if (inside) kick(); }, { passive: true });
  /* make the canvases early, while the section is still below the screen, so the first touch draws at once */
  if (window.IntersectionObserver) new IntersectionObserver(function (es) {
    if (es[0].isIntersecting && want()) setup();
  }, { rootMargin: '600px 0px' }).observe(board);
  if (window.ResizeObserver) new ResizeObserver(function () { size(); }).observe(board);
  new MutationObserver(function () { if (!want()) { inside = false; clearAll(); } }).observe(B, { attributes: true, attributeFilter: ['class'] });
})();
