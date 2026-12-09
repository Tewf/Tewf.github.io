// Frank-Wolfe over a polygon: pairwise steps, and the one comparison that
// replaced the library's scan (merged as FrankWolfe.jl pull request #649).
// Every number on screen is computed here, live: the polygon comes from a
// fixed seed, the visitor drags the target, and each step calls the
// linear-minimisation oracle once, then records how the membership question
// "is the returned vertex already active?" was settled: by the certificate
// (dot(g,v) < dot(g,s)), or by the tie that found the atom in the set.
// Plain canvas 2D, no dependencies. Reduced motion gets the finished run,
// drawn once.
import { INSTRUMENT } from '../palettes.js';

// The English and French documents share this file: the strings the script
// writes into the page come from one table, picked at start from <html lang>.
const FR = document.documentElement.lang === 'fr';
const S = FR ? {
  absent: '< absent, certifié',
  member: '= égal à s, actif',
} : {
  absent: '< absent, certified',
  member: '= ties s, active',
};

const VERTS = 72;      // corners of the polygon; mirrored in data-vertices
const EPS = 1e-9;      // dual gap that ends the run
const MAXSTEPS = 900;  // step limit that ends it otherwise
const STEPMS = 40;     // one optimisation step every these milliseconds
const WORLD = 1.45;    // world half-width the view always shows
const TRAIL = 260;     // iterate positions kept on screen

// xorshift32 from a fixed seed: the same polygon and the same first target
// for every visitor, so the piece can be replayed and screenshotted.
let rs = 0x9e3779b9;
function rnd() {
  rs ^= rs << 13; rs >>>= 0;
  rs ^= rs >>> 17; rs ^= rs << 5; rs >>>= 0;
  return rs / 4294967296;
}

// A convex polygon as a perturbed circle, r(θ) = 1 + Σ c_k cos(kθ + φ_k),
// damped until r + r'' > 0 everywhere: that inequality makes the curve
// convex, and any increasing sample of a convex curve is a convex polygon.
const harm = [2, 3, 4, 5].map((k) => ({ k, c: [0.14, 0.05, 0.025, 0.012][k - 2], p: rnd() * 2 * Math.PI }));
for (;;) {
  let convex = true;
  for (let i = 0; i < 2048; i++) {
    const th = (i / 2048) * 2 * Math.PI;
    let r = 1, dd = 0;
    for (const { k, c, p } of harm) { const u = c * Math.cos(k * th + p); r += u; dd -= k * k * u; }
    if (r + dd <= 0.02) { convex = false; break; }
  }
  if (convex) break;
  for (const h of harm) h.c *= 0.85;
}
const radius = (th) => { let r = 1; for (const { k, c, p } of harm) r += c * Math.cos(k * th + p); return r; };

const pts = [];
for (let i = 0; i < VERTS; i++) {
  const th = ((2 * Math.PI * i) / VERTS) + (rnd() - 0.5) * (Math.PI / VERTS);
  const r = 0.94 * radius(th);
  pts.push([r * Math.cos(th), r * Math.sin(th)]);
}
const START = Math.floor(VERTS * 0.11);   // the corner every run starts from

export function mountFrankWolfe(stage) {
  const canvas = stage.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const out = {};
  stage.querySelectorAll('[data-out]').forEach((el) => { out[el.dataset.out] = el; });
  stage.dataset.vertices = String(VERTS);

  const t = [0.34, -0.21];   // the target, inside the polygon: the optimum then needs several active corners
  const x = [0, 0];                                           // the iterate
  let activeIdx = [], activeW = [];
  let calls = 0, certified = 0, hits = 0, steps = 0, done = false;
  let last = null;                                            // what the latest call decided
  let path = [];

  function restart() {
    x[0] = pts[START][0]; x[1] = pts[START][1];
    activeIdx = [START]; activeW = [1];
    calls = certified = hits = steps = 0;
    done = false; last = null;
    path = [x[0], x[1]];
    sync();
  }

  // One iteration of pairwise Frank-Wolfe. The membership question is asked
  // exactly as FrankWolfe.jl asks it, and answered exactly as the merged
  // change answers it: dot(g,v) < dot(g,s) certifies v absent, a tie is
  // settled by one comparison with s, and only a tie with a distinct atom
  // falls back to reading the set.
  function step() {
    const gx = 2 * (x[0] - t[0]), gy = 2 * (x[1] - t[1]);
    let si = 0, sv = Infinity, ai = 0, av = -Infinity;
    for (let i = 0; i < activeIdx.length; i++) {
      const p = pts[activeIdx[i]];
      const v = gx * p[0] + gy * p[1];
      if (v < sv) { sv = v; si = i; }
      if (v > av) { av = v; ai = i; }
    }
    let vi = 0, vv = Infinity;                    // the LMO: one scan of the polygon
    for (let j = 0; j < VERTS; j++) {
      const p = pts[j];
      const v = gx * p[0] + gy * p[1];
      if (v < vv) { vv = v; vi = j; }
    }
    calls++;
    let at = -1, absent;
    if (vv < sv) { certified++; absent = true; }
    else if (vi === activeIdx[si]) { hits++; absent = false; at = si; }
    else { at = activeIdx.indexOf(vi);            // the rare tie with a distinct atom
      if (at >= 0) { hits++; absent = false; } else { certified++; absent = true; } }
    const gap = gx * x[0] + gy * x[1] - vv;
    last = { vi, sVert: activeIdx[si], vv, sv, gap, absent };
    if (gap <= EPS || steps >= MAXSTEPS) { done = true; return; }
    // pairwise step: exact line search from the away atom toward v
    const pa = pts[activeIdx[ai]], pv = pts[vi];
    const dx = pv[0] - pa[0], dy = pv[1] - pa[1];
    const dd = dx * dx + dy * dy;
    let gamma = dd > 0 ? (dx * (t[0] - x[0]) + dy * (t[1] - x[1])) / dd : 0;
    gamma = Math.max(0, Math.min(gamma, activeW[ai]));
    activeW[ai] -= gamma;
    if (at >= 0) activeW[at] += gamma;
    else { activeIdx.push(vi); activeW.push(gamma); }
    x[0] += gamma * dx; x[1] += gamma * dy;
    for (let i = activeIdx.length - 1; i >= 0; i--) {   // drop emptied entries, keep one
      if (activeW[i] <= 1e-12 && activeIdx.length > 1) { activeIdx.splice(i, 1); activeW.splice(i, 1); }
    }
    steps++;
    path.push(x[0], x[1]);
    if (path.length > 2 * TRAIL) path.splice(0, path.length - 2 * TRAIL);
  }

  function sync() {
    const d = stage.dataset;
    d.calls = calls; d.certified = certified; d.hits = hits;
    d.active = activeIdx.length; d.done = done ? 'true' : 'false';
    d.target = t[0].toFixed(3) + ',' + t[1].toFixed(3);
    if (!out.calls) return;
    out.calls.textContent = String(calls);
    out.certified.textContent = String(certified);
    out.hits.textContent = String(hits);
    out.active.textContent = String(activeIdx.length);
    out.verdict.textContent = last ? (last.absent ? S.absent : S.member) : '-';
    out.step.textContent = steps + ' / ' + MAXSTEPS;
    out.gap.textContent = (last ? Math.max(last.gap, 0) : 0).toExponential(1);
  }

  // ---------- drawing ----------
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.max(2, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(2, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }

  // Where the polygon sits: right of the title on a wide screen, lower on a
  // tall one, so the heading never covers the run. Shared by the drawing
  // (device pixels) and the pointer (CSS pixels).
  function view(W, H) {
    const wide = W > H * 1.25;
    const sc = (wide ? Math.min(W * 0.46, H * 0.74) : Math.min(W, H * 0.46)) / (2 * WORLD);
    return { sc, cx: wide ? W * 0.58 : W / 2, cy: wide ? H * 0.46 : H * 0.47 };
  }

  function render() {
    resize();
    const W = canvas.width, H = canvas.height;
    const { sc, cx, cy } = view(W, H);
    const px = (p) => cx + p[0] * sc, py = (p) => cy - p[1] * sc;
    const mono = (size) => `${Math.round(size * (Math.min(devicePixelRatio || 1, 2)))}px "JetBrains Mono Variable", ui-monospace, monospace`;

    ctx.clearRect(0, 0, W, H);

    // the feasible set
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(px(p), py(p)) : ctx.moveTo(px(p), py(p))));
    ctx.closePath();
    ctx.fillStyle = 'rgba(11, 18, 32, 0.62)';
    ctx.fill();
    ctx.strokeStyle = INSTRUMENT.grid; ctx.lineWidth = 1; ctx.stroke();

    // every corner
    ctx.fillStyle = INSTRUMENT.muted;
    for (const p of pts) { ctx.beginPath(); ctx.arc(px(p), py(p), 1.5, 0, 7); ctx.fill(); }

    // the iterate's path
    const n = path.length / 2;
    ctx.lineWidth = 1.2;
    for (let i = 1; i < n; i++) {
      ctx.strokeStyle = `rgba(189, 235, 255, ${(((i / n) ** 2.2) * 0.85).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(cx + path[2 * i - 2] * sc, cy - path[2 * i - 1] * sc);
      ctx.lineTo(cx + path[2 * i] * sc, cy - path[2 * i + 1] * sc);
      ctx.stroke();
    }

    // the active set: corners lit by the weight they carry
    for (let i = 0; i < activeIdx.length; i++) {
      const p = pts[activeIdx[i]], w = activeW[i];
      ctx.beginPath();
      ctx.arc(px(p), py(p), 2 + 10 * Math.sqrt(w), 0, 7);
      ctx.fillStyle = `rgba(255, 196, 107, ${(0.25 + 0.6 * Math.min(1, w)).toFixed(3)})`;
      if (w > 0.02) { ctx.shadowColor = INSTRUMENT.c; ctx.shadowBlur = 16 * Math.min(1, w * 3); }
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // the target
    const txp = cx + t[0] * sc, typ = cy - t[1] * sc;
    ctx.strokeStyle = INSTRUMENT.c; ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.arc(txp, typ, 11, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(txp - 6, typ); ctx.lineTo(txp + 6, typ);
    ctx.moveTo(txp, typ - 6); ctx.lineTo(txp, typ + 6);
    ctx.stroke();

    // the comparison, drawn: best active atom s, oracle vertex v, and the
    // sign that settled the call between them
    if (last) {
      const pS = pts[last.sVert], pV = pts[last.vi];
      ctx.strokeStyle = last.absent ? 'rgba(189, 235, 255, 0.55)' : 'rgba(255, 196, 107, 0.55)';
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 4]);
      ctx.beginPath(); ctx.moveTo(px(pS), py(pS)); ctx.lineTo(px(pV), py(pV)); ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = mono(12);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = last.absent ? INSTRUMENT.n : INSTRUMENT.c;
      ctx.fillText(last.absent ? '<' : '=', (px(pS) + px(pV)) / 2, (py(pS) + py(pV)) / 2 - 9);
      for (const [p, col, label] of [[pS, INSTRUMENT.b, 's'], [pV, INSTRUMENT.a, 'v']]) {
        ctx.strokeStyle = col; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(px(p), py(p), 7, 0, 7); ctx.stroke();
        ctx.fillStyle = col; ctx.font = mono(12);
        ctx.fillText(label, px(p) + (px(p) > cx ? -14 : 14), py(p) + (py(p) > cy ? -14 : 14));
      }
    }

    // the iterate
    ctx.beginPath(); ctx.arc(cx + x[0] * sc, cy - x[1] * sc, 3.5, 0, 7);
    ctx.fillStyle = INSTRUMENT.n; ctx.shadowColor = INSTRUMENT.n; ctx.shadowBlur = 12;
    ctx.fill(); ctx.shadowBlur = 0;
  }

  // ---------- the visitor moves the target ----------
  function worldFromEvent(e) {
    const r = canvas.getBoundingClientRect();
    const { sc, cx, cy } = view(r.width, r.height);
    return [(e.clientX - r.left - cx) / sc, (cy - (e.clientY - r.top)) / sc];
  }
  let dragging = false;
  function setTarget(e) {
    const [wx, wy] = worldFromEvent(e);
    const nx = Math.max(-WORLD, Math.min(WORLD, wx)), ny = Math.max(-WORLD, Math.min(WORLD, wy));
    if (Math.abs(nx - t[0]) < 1e-4 && Math.abs(ny - t[1]) < 1e-4) return;
    t[0] = nx; t[1] = ny;
    restart();
  }
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    dragging = true;
    try { stage.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ }
    setTarget(e);
    e.preventDefault();
  });
  stage.addEventListener('pointermove', (e) => { if (dragging) setTarget(e); });
  const drop = () => { dragging = false; };
  stage.addEventListener('pointerup', drop);
  stage.addEventListener('pointercancel', drop);

  const KEY = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowDown: [0, -1], ArrowUp: [0, 1] };
  stage.addEventListener('keydown', (e) => {
    const d = KEY[e.key];
    if (!d) return;
    e.preventDefault();
    const s = e.shiftKey ? 0.15 : 0.05;
    t[0] = Math.max(-WORLD, Math.min(WORLD, t[0] + d[0] * s));
    t[1] = Math.max(-WORLD, Math.min(WORLD, t[1] + d[1] * s));
    restart();
  });

  // ---------- run ----------
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    || new URLSearchParams(location.search).has('still');
  restart();
  if (reduce) { // the whole optimisation at once, one finished frame
    while (!done) step();
    sync(); render();
    new ResizeObserver(() => render()).observe(canvas);
    return;
  }
  let lastTime = 0, acc = 0;
  function frame(time) {
    const dt = lastTime ? Math.min(time - lastTime, 100) : 16.7;
    lastTime = time; acc += dt;
    while (acc >= STEPMS) { acc -= STEPMS; if (!done) { step(); sync(); } }
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
