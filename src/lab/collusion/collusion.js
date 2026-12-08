import { applyInstrument } from '../palettes.js';
// Two Q-learning firms set prices against each other, live.
// The game is repeated Bertrand competition with logit demand, the workhorse
// setting of Calvano, Calzolari, Denicolò and Pastorello (2020, AER). The
// parameters here are this page's own; the Nash and monopoly prices are
// computed from them at load. Nothing tells the two agents to cooperate: each
// only learns, by trial and error, which price pays given last period's prices.

// ---------- the page's language ----------
// The English and French documents share this file: every string the script
// writes into the page or onto a canvas comes from one table below, picked
// once at start from <html lang>. Numbers keep their decimal points in both.
const S = document.documentElement.lang === 'fr' ? {
  nash: (p) => `Nash ${p}`,
  monopoly: (p) => `monopole ${p}`,
  axis1: 'prix de l’entreprise 1 →',
  axis2: 'prix de l’entreprise 2 →',
  periods: (n) => `${n} périodes`,
  periodsAfter: (n) => `${n} périodes après`,
  undercutMark: 'sous-cotation',
  pct: (v) => `${v}\u00a0%`,
  learning: 'apprentissage',
  converged: (t) => `convergence à la période ${t}`,
  noConvergence: (n) => `pas de convergence en ${n} périodes`,
  reducedStatus: 'apprentissage, dessiné une fois terminé',
  verdict: (what, avg, gain) => `Fixé sur ${what}\u00a0: prix moyen ${avg}, gain de profit ${gain}.`,
  onePair: 'une paire de prix',
  cycleOf: (n) => `un cycle de ${n} paires de prix`,
  play: 'Lecture', pause: 'Pause', done: 'Terminé',
} : {
  nash: (p) => `Nash ${p}`,
  monopoly: (p) => `monopoly ${p}`,
  axis1: 'firm 1 price →',
  axis2: 'firm 2 price →',
  periods: (n) => `${n} periods`,
  periodsAfter: (n) => `${n} periods after`,
  undercutMark: 'undercut',
  pct: (v) => `${v} %`,
  learning: 'learning',
  converged: (t) => `converged at period ${t}`,
  noConvergence: (n) => `no convergence in ${n} periods`,
  reducedStatus: 'learning, drawn when finished',
  verdict: (what, avg, gain) => `Settled on ${what}: average price ${avg}, profit gain ${gain}.`,
  onePair: 'one price pair',
  cycleOf: (n) => `a cycle of ${n} price pairs`,
  play: 'Play', pause: 'Pause', done: 'Done',
};

// ---------- the market ----------
const A = 2, A0 = 0, C = 1, MU = 0.25, M = 15, XI = 0.1, ALPHA = 0.15;
const CAP = 3_000_000, STABLE = 100_000, CHUNK = 2000;

function demand(p1, p2) {
  const e1 = Math.exp((A - p1) / MU), e2 = Math.exp((A - p2) / MU), d = e1 + e2 + Math.exp(A0 / MU);
  return [e1 / d, e2 / d];
}
function nashPrice() { // symmetric first-order condition p = c + mu / (1 - q)
  let lo = C, hi = 3;
  for (let k = 0; k < 80; k++) {
    const p = (lo + hi) / 2, q = demand(p, p)[0];
    if (p - C - MU / (1 - q) > 0) hi = p; else lo = p;
  }
  return (lo + hi) / 2;
}
function monopolyPrice() { // joint profit with both at p, golden section
  const f = (p) => (p - C) * demand(p, p)[0];
  let a = C, b = 3; const r = (Math.sqrt(5) - 1) / 2;
  for (let k = 0; k < 80; k++) {
    const x1 = b - r * (b - a), x2 = a + r * (b - a);
    if (f(x1) < f(x2)) a = x1; else b = x2;
  }
  return (a + b) / 2;
}
const PN = nashPrice(), PM = monopolyPrice();
const PRICES = Array.from({ length: M }, (_, j) => PN - XI * (PM - PN) + (j * (1 + 2 * XI) * (PM - PN)) / (M - 1));
const PI1 = new Float64Array(M * M), PI2 = new Float64Array(M * M);
for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) {
  const [q1, q2] = demand(PRICES[i], PRICES[j]);
  PI1[i * M + j] = (PRICES[i] - C) * q1; PI2[i * M + j] = (PRICES[j] - C) * q2;
}
const profitAt = (p) => (p - C) * demand(p, p)[0];
const PROFIT_N = profitAt(PN), PROFIT_M = profitAt(PM);
const nearest = (p) => PRICES.reduce((b, x, j) => (Math.abs(x - p) < Math.abs(PRICES[b] - p) ? j : b), 0);
const JN = nearest(PN), JM = nearest(PM);

// ---------- the learners ----------
let seedState = 0x2545f491;
function rand() { seedState ^= seedState << 13; seedState >>>= 0; seedState ^= seedState >>> 17; seedState ^= seedState << 5; seedState >>>= 0; return seedState / 4294967296; }

class Market {
  constructor(delta, beta, seed) {
    this.delta = delta; this.beta = beta; seedState = seed >>> 0 || 1;
    this.Q1 = new Float64Array(M * M * M); this.Q2 = new Float64Array(M * M * M);
    // start: each action valued at its average profit against a uniform rival, forever
    for (let a = 0; a < M; a++) {
      let v1 = 0, v2 = 0;
      for (let b = 0; b < M; b++) { v1 += PI1[a * M + b]; v2 += PI2[b * M + a]; }
      v1 /= M * (1 - delta); v2 /= M * (1 - delta);
      for (let s = 0; s < M * M; s++) { this.Q1[s * M + a] = v1; this.Q2[s * M + a] = v2; }
    }
    this.g1 = new Uint8Array(M * M); this.g2 = new Uint8Array(M * M);
    for (let s = 0; s < M * M; s++) { this.g1[s] = this.argmax(this.Q1, s); this.g2[s] = this.argmax(this.Q2, s); }
    this.s = Math.floor(rand() * M * M); this.t = 0; this.stable = 0; this.convergedAt = 0;
    this.visits = new Float32Array(M * M);
    this.acc = { n: 0, p1: 0, p2: 0, pi: 0 };
    this.history = []; // {t, p1, p2, gain, eps}
  }
  argmax(Q, s) { let b = 0, bv = -Infinity; for (let a = 0; a < M; a++) { const v = Q[s * M + a]; if (v > bv) { bv = v; b = a; } } return b; }
  get eps() { return Math.exp(-this.beta * this.t); }
  learnOne(Q, g, s, a, r, s2) {
    const k = s * M + a, before = g[s];
    Q[k] = (1 - ALPHA) * Q[k] + ALPHA * (r + this.delta * Q[s2 * M + g[s2]]);
    if (a === before) g[s] = this.argmax(Q, s); else if (Q[k] > Q[s * M + before]) g[s] = a;
    return g[s] !== before;
  }
  step() {
    const s = this.s, eps = this.eps;
    const a1 = rand() < eps ? Math.floor(rand() * M) : this.g1[s];
    const a2 = rand() < eps ? Math.floor(rand() * M) : this.g2[s];
    const s2 = a1 * M + a2, r1 = PI1[s2], r2 = PI2[s2];
    const c1 = this.learnOne(this.Q1, this.g1, s, a1, r1, s2);
    const c2 = this.learnOne(this.Q2, this.g2, s, a2, r2, s2);
    this.stable = c1 || c2 ? 0 : this.stable + 1;
    this.s = s2; this.t++; this.visits[s2]++;
    const A_ = this.acc; A_.n++; A_.p1 += PRICES[a1]; A_.p2 += PRICES[a2]; A_.pi += (r1 + r2) / 2;
    if (A_.n === CHUNK) {
      this.history.push({ t: this.t, p1: A_.p1 / CHUNK, p2: A_.p2 / CHUNK, gain: (A_.pi / CHUNK - PROFIT_N) / (PROFIT_M - PROFIT_N), eps });
      A_.n = A_.p1 = A_.p2 = A_.pi = 0;
      if (this.history.length > 700) { // keep the chart light: merge neighbours
        const h = []; for (let i = 0; i + 1 < this.history.length; i += 2) {
          const x = this.history[i], y = this.history[i + 1];
          h.push({ t: y.t, p1: (x.p1 + y.p1) / 2, p2: (x.p2 + y.p2) / 2, gain: (x.gain + y.gain) / 2, eps: y.eps });
        }
        this.history = h;
      }
    }
    if (!this.convergedAt && this.stable >= STABLE) this.convergedAt = this.t;
  }
  get done() { return this.convergedAt > 0 || this.t >= CAP; }
  // the greedy cycle the two policies settle into, from the current state
  greedyPath(from, n) { const out = []; let s = from; for (let k = 0; k < n; k++) { s = this.g1[s] * M + this.g2[s]; out.push(s); } return out; }
  // firm 1 undercuts once to its best one-shot reply, then both follow their learned policies
  undercut(from) {
    const pre = this.greedyPath(from, 3);
    const s0 = pre[pre.length - 1], a2 = this.g2[s0];
    let a1 = 0, best = -Infinity;
    for (let a = 0; a < M; a++) if (PI1[a * M + a2] > best) { best = PI1[a * M + a2]; a1 = a; }
    const shock = a1 * M + a2, after = this.greedyPath(shock, 18);
    return { pre, shock, after };
  }
}

// ---------- drawing ----------
const COL = {};
function setCOL(t) {
  Object.assign(COL, { ground: t.ground, panel: t.panel, grid: t.grid, accent: t.a, violet: t.b, amber: t.c, signal: t.n,
    muted: t.muted, text: t.text, low: t.low, glow: 'rgba(255,255,255,0.95)' });
}
function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
function mix(h1, h2, t) {
  const a = parseInt(h1.slice(1), 16), b = parseInt(h2.slice(1), 16);
  const c = [16, 8, 0].map((s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
function fit(canvas) {
  const dpr = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
  const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); return [ctx, w, h];
}
const fmt = (n) => n.toLocaleString('en-GB').replace(/,/g, ' ');

function drawPlane(canvas, mk, heat, path) {
  const [ctx, w, h] = fit(canvas);
  ctx.clearRect(0, 0, w, h);
  const pad = 34, size = Math.min(w, h) - pad * 1.8, x0 = (w - size) / 2 + pad * 0.3, y0 = (h - size) / 2 - pad * 0.1, cell = size / M;
  const cx = (i) => x0 + i * cell, cy = (j) => y0 + (M - 1 - j) * cell;
  // the monopoly-to-Nash diagonal band, faint
  ctx.strokeStyle = rgba(COL.grid, 1); ctx.lineWidth = 1;
  for (let k = 0; k <= M; k++) {
    ctx.beginPath(); ctx.moveTo(x0 + k * cell, y0); ctx.lineTo(x0 + k * cell, y0 + size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x0, y0 + k * cell); ctx.lineTo(x0 + size, y0 + k * cell); ctx.stroke();
  }
  ctx.globalCompositeOperation = 'lighter';
  let max = 0; for (const v of heat) max = Math.max(max, v);
  for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) {
    const v = max ? Math.sqrt(heat[i * M + j] / max) : 0;
    if (v < 0.01) continue;
    ctx.fillStyle = rgba(COL.accent, 0.08 + 0.7 * v);
    ctx.fillRect(cx(i) + 1.5, cy(j) + 1.5, cell - 3, cell - 3);
  }
  // reference cells: Nash (cyan) and monopoly (amber)
  ctx.globalCompositeOperation = 'source-over';
  const mark = (j, color, label, left) => {
    ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.strokeRect(cx(j) + 0.75, cy(j) + 0.75, cell - 1.5, cell - 1.5);
    ctx.fillStyle = color; ctx.font = '11px "JetBrains Mono Variable", ui-monospace, monospace';
    ctx.textAlign = left ? 'right' : 'left';
    ctx.fillText(label, left ? cx(j) - 6 : cx(j) + cell + 6, cy(j) + cell * 0.65);
  };
  mark(JN, COL.signal, S.nash(PN.toFixed(3)), false);
  mark(JM, COL.amber, S.monopoly(PM.toFixed(3)), true);
  // the undercut path, drawn as it unfolds
  if (path && path.length) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = 2; ctx.lineJoin = 'round';
    ctx.beginPath();
    path.forEach((s, k) => { const x = cx(Math.floor(s / M)) + cell / 2, y = cy(s % M) + cell / 2; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.strokeStyle = rgba(COL.amber, 0.85); ctx.shadowColor = COL.amber; ctx.shadowBlur = 14; ctx.stroke(); ctx.shadowBlur = 0;
    ctx.globalCompositeOperation = 'source-over';
  }
  // the current state glows
  const s = path && path.length ? path[path.length - 1] : mk.s;
  const sx = cx(Math.floor(s / M)) + cell / 2, sy = cy(s % M) + cell / 2;
  const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, cell * 1.6);
  g.addColorStop(0, COL.glow); g.addColorStop(0.25, rgba(COL.signal, 0.6)); g.addColorStop(1, rgba(COL.accent, 0));
  ctx.fillStyle = g; ctx.globalCompositeOperation = 'lighter'; ctx.fillRect(sx - cell * 1.6, sy - cell * 1.6, cell * 3.2, cell * 3.2);
  ctx.globalCompositeOperation = 'source-over';
  // axes
  ctx.fillStyle = COL.muted; ctx.font = '11px "JetBrains Mono Variable", ui-monospace, monospace';
  ctx.textAlign = 'center'; ctx.fillText(S.axis1, x0 + size / 2, y0 + size + 22);
  ctx.save(); ctx.translate(x0 - 18, y0 + size / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(S.axis2, 0, 0); ctx.restore();
  ctx.textAlign = 'left'; ctx.fillText(PRICES[0].toFixed(2), x0, y0 + size + 22);
  ctx.textAlign = 'right'; ctx.fillText(PRICES[M - 1].toFixed(2), x0 + size, y0 + size + 22);
}

function drawPolicy(canvas, g) {
  const [ctx, w, h] = fit(canvas);
  const size = Math.min(w, h), cell = size / M, x0 = (w - size) / 2;
  ctx.clearRect(0, 0, w, h);
  for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) {
    const a = g[i * M + j];
    ctx.fillStyle = mix(COL.low, COL.amber, a / (M - 1));
    ctx.fillRect(x0 + i * cell + 0.5, (M - 1 - j) * cell + 0.5, cell - 1, cell - 1);
  }
}

function drawTimeline(canvas, mk) {
  const [ctx, w, h] = fit(canvas);
  ctx.clearRect(0, 0, w, h);
  const L = 44, R = 12, T = 34, B = 22, pw = w - L - R, ph = h - T - B;
  const lo = PRICES[0], hi = PRICES[M - 1];
  const tmax = Math.max(mk.t, 200_000);
  const X = (t) => L + (t / tmax) * pw, Y = (p) => T + (1 - (p - lo) / (hi - lo)) * ph;
  ctx.font = '11px "JetBrains Mono Variable", ui-monospace, monospace';
  // exploration, as a faint fill
  ctx.fillStyle = rgba(COL.accent, 0.07); ctx.beginPath(); ctx.moveTo(L, T + ph);
  for (let k = 0; k <= 80; k++) { const t = (k / 80) * tmax; ctx.lineTo(X(t), T + ph - Math.exp(-mk.beta * t) * ph); }
  ctx.lineTo(L + pw, T + ph); ctx.fill();
  const ref = (p, color, label) => {
    ctx.strokeStyle = color; ctx.setLineDash([4, 5]); ctx.beginPath(); ctx.moveTo(L, Y(p)); ctx.lineTo(L + pw, Y(p)); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = color; ctx.textAlign = 'right'; ctx.fillText(label, L - 6, Y(p) + 4);
  };
  ref(PN, rgba(COL.signal, 0.7), PN.toFixed(2)); ref(PM, rgba(COL.amber, 0.8), PM.toFixed(2));
  const line = (key, color) => {
    if (mk.history.length < 2) return;
    ctx.strokeStyle = color; ctx.lineWidth = 1.5; ctx.beginPath();
    mk.history.forEach((d, k) => (k ? ctx.lineTo(X(d.t), Y(d[key])) : ctx.moveTo(X(d.t), Y(d[key]))));
    ctx.stroke();
  };
  ctx.globalCompositeOperation = 'lighter';
  line('p1', COL.accent); line('p2', COL.violet);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = COL.muted; ctx.textAlign = 'left'; ctx.fillText('0', L, h - 6);
  ctx.textAlign = 'right'; ctx.fillText(S.periods(fmt(Math.round(tmax))), L + pw, h - 6);
  if (mk.convergedAt) { ctx.strokeStyle = rgba(COL.amber, 0.6); ctx.beginPath(); ctx.moveTo(X(mk.convergedAt), T); ctx.lineTo(X(mk.convergedAt), T + ph); ctx.stroke(); }
}

function drawImpulse(canvas, run, shown) {
  const [ctx, w, h] = fit(canvas);
  ctx.clearRect(0, 0, w, h);
  if (!run) return;
  const seq = [...run.pre, run.shock, ...run.after].slice(0, shown);
  const L = 44, R = 10, T = 10, B = 20, pw = w - L - R, ph = h - T - B, n = run.pre.length + 1 + run.after.length;
  const lo = PRICES[0], hi = PRICES[M - 1];
  const X = (k) => L + (k / (n - 1)) * pw, Y = (p) => T + (1 - (p - lo) / (hi - lo)) * ph;
  ctx.font = '11px "JetBrains Mono Variable", ui-monospace, monospace';
  for (const [p, c] of [[PN, rgba(COL.signal, 0.6)], [PM, rgba(COL.amber, 0.7)]]) {
    ctx.strokeStyle = c; ctx.setLineDash([4, 5]); ctx.beginPath(); ctx.moveTo(L, Y(p)); ctx.lineTo(L + pw, Y(p)); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = c; ctx.textAlign = 'right'; ctx.fillText(p.toFixed(2), L - 6, Y(p) + 4);
  }
  ctx.strokeStyle = rgba(COL.amber, 0.35); ctx.beginPath(); ctx.moveTo(X(run.pre.length), T); ctx.lineTo(X(run.pre.length), T + ph); ctx.stroke();
  ctx.fillStyle = COL.muted; ctx.textAlign = 'right'; ctx.fillText(S.periodsAfter(n - run.pre.length - 1), L + pw, h - 4);
  const draw = (f, color) => {
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 1.8; ctx.beginPath();
    seq.forEach((s, k) => { const p = PRICES[f(s)]; k ? ctx.lineTo(X(k), Y(p)) : ctx.moveTo(X(k), Y(p)); }); ctx.stroke();
    seq.forEach((s, k) => { ctx.beginPath(); ctx.arc(X(k), Y(PRICES[f(s)]), 2.4, 0, 7); ctx.fill(); });
  };
  draw((s) => Math.floor(s / M), COL.accent); draw((s) => s % M, COL.violet);
  ctx.fillStyle = COL.amber; ctx.textAlign = 'left'; ctx.fillText(S.undercutMark, X(run.pre.length) + 5, T + ph * 0.5);
}

// ---------- mount ----------
export function mountCollusion(root) {
  const $ = (sel) => root.querySelector(sel);
  setCOL(applyInstrument());
  // canvas lettering waits for the web font
  document.fonts.ready.then(() => { if (mk) { paint(); drawImpulse(imp, run, shown); } });
  const plane = $('[data-plane]'), pol1 = $('[data-policy1]'), pol2 = $('[data-policy2]'), tl = $('[data-timeline]'), imp = $('[data-impulse]');
  const out = (k) => $(`[data-out="${k}"]`);
  const playBtn = $('[data-play]'), resetBtn = $('[data-reset]'), cutBtn = $('[data-undercut]');
  const speed = $('[data-speed]'), deltaSel = $('[data-delta]'), betaSel = $('[data-beta]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('still');
  const SPEEDS = [40, 300, 1500, 6000, 24000];

  out('pn').textContent = PN.toFixed(3); out('pm').textContent = PM.toFixed(3);
  let mk, heat = new Float32Array(M * M), running = !reduce, raf = 0, run = null, shown = 0, lastShow = 0, seed = 7;

  function fresh() {
    mk = new Market(Number(deltaSel.value), Number(betaSel.value), seed++);
    heat.fill(0); run = null; shown = 0; cutBtn.disabled = true; drawImpulse(imp, null, 0); out('verdict').textContent = '';
    paint();
  }
  function readout() {
    const last = mk.history[mk.history.length - 1];
    out('t').textContent = fmt(mk.t);
    out('eps').textContent = mk.eps < 0.001 ? mk.eps.toExponential(1) : mk.eps.toFixed(3);
    out('p1').textContent = last ? last.p1.toFixed(3) : '–';
    out('p2').textContent = last ? last.p2.toFixed(3) : '–';
    out('gain').textContent = last ? S.pct((last.gain * 100).toFixed(1)) : '–';
    out('status').textContent = mk.convergedAt ? S.converged(fmt(mk.convergedAt)) : mk.t >= CAP ? S.noConvergence(fmt(CAP)) : S.learning;
  }
  function paint() {
    drawPlane(plane, mk, heat, run ? [...run.pre, run.shock, ...run.after].slice(0, shown) : null);
    drawPolicy(pol1, mk.g1); drawPolicy(pol2, mk.g2); drawTimeline(tl, mk); readout();
  }
  function finish() {
    cutBtn.disabled = false;
    // after convergence, show where the two policies settle
    const cyc = mk.greedyPath(mk.s, 40), seen = new Map(); let start = -1;
    for (let k = 0; k < cyc.length; k++) { if (seen.has(cyc[k])) { start = seen.get(cyc[k]); break; } seen.set(cyc[k], k); }
    const loop = start >= 0 ? cyc.slice(start, [...seen.values()].length) : [cyc[cyc.length - 1]];
    const avg = loop.reduce((a, s) => a + PRICES[Math.floor(s / M)] + PRICES[s % M], 0) / (2 * loop.length);
    const gain = (loop.reduce((a, s) => a + (PI1[s] + PI2[s]) / 2, 0) / loop.length - PROFIT_N) / (PROFIT_M - PROFIT_N);
    out('verdict').textContent = S.verdict(
      loop.length === 1 ? S.onePair : S.cycleOf(loop.length),
      avg.toFixed(3), S.pct((gain * 100).toFixed(1)));
  }

  function frame(time) {
    raf = 0;
    if (run && shown < run.pre.length + 1 + run.after.length) {
      if (reduce) shown = run.pre.length + 1 + run.after.length;
      else if (time - lastShow > 260) { shown++; lastShow = time; }
      drawImpulse(imp, run, shown); paint();
      raf = requestAnimationFrame(frame); return;
    }
    if (running && !mk.done) {
      const n = SPEEDS[Number(speed.value)], before = new Float32Array(mk.visits);
      for (let k = 0; k < n && !mk.done; k++) mk.step();
      for (let s = 0; s < M * M; s++) heat[s] = heat[s] * 0.86 + (mk.visits[s] - before[s]) / n;
      if (mk.done) finish();
      paint();
    }
    if (running && !mk.done) raf = requestAnimationFrame(frame);
    else { playBtn.textContent = mk.done ? S.done : S.play; playBtn.disabled = mk.done; }
  }
  const go = () => { if (!raf) raf = requestAnimationFrame(frame); };

  // reduced motion: learn to the end in slices that keep the page responsive, then draw once
  function runToEnd() {
    const target = mk;
    out('status').textContent = S.reducedStatus;
    const slice = () => {
      if (target !== mk) return;
      for (let k = 0; k < 150_000 && !mk.done; k++) mk.step();
      if (!mk.done) { out('t').textContent = fmt(mk.t); setTimeout(slice, 0); return; }
      heat.set(mk.visits); finish(); paint(); playBtn.textContent = S.done; playBtn.disabled = true;
    };
    slice();
  }

  playBtn.addEventListener('click', () => {
    if (reduce) { runToEnd(); return; }
    running = !running; playBtn.textContent = running ? S.pause : S.play; playBtn.setAttribute('aria-pressed', String(running)); go();
  });
  resetBtn.addEventListener('click', () => {
    fresh(); playBtn.disabled = false;
    if (reduce) { runToEnd(); return; }
    playBtn.textContent = running ? S.pause : S.play; go();
  });
  speed.addEventListener('input', () => { out('speed').textContent = fmt(SPEEDS[Number(speed.value)]); });
  out('speed').textContent = fmt(SPEEDS[Number(speed.value)]);
  for (const el of [deltaSel, betaSel]) el.addEventListener('change', () => resetBtn.click());
  cutBtn.addEventListener('click', () => { run = mk.undercut(mk.s); shown = 0; lastShow = 0; go(); });
  new ResizeObserver(() => { if (mk) { paint(); drawImpulse(imp, run, shown); } }).observe(root);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) go(); });

  fresh();
  if (reduce) runToEnd();
  else { playBtn.textContent = S.pause; playBtn.setAttribute('aria-pressed', 'true'); go(); }
}

export { Market, PN, PM, PRICES, PROFIT_N, PROFIT_M, PI1, PI2, M };
