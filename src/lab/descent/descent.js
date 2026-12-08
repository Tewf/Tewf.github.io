// Descent: three optimisers on one loss landscape, computed live.
// Every number on screen comes from this file: the landscape is an explicit
// function, its minimum is found by grid search at load, and each particle
// runs plain gradient descent, heavy-ball momentum or Adam on its gradient,
// with annealed Gaussian noise standing in for a stochastic gradient.
// Raw WebGL2, no dependencies. Reduced motion gets one finished frame.
import { INSTRUMENT } from '../palettes.js';

// The English and French documents share this file: the strings the script
// writes into the page come from one table, picked at start from <html lang>.
// Numbers keep their decimal points in both.
const S = document.documentElement.lang === 'fr' ? {
  min: (f, x, y) => `f* = ${f} en (${x}, ${y})`,
  pct: (v) => `${v}\u00a0%`,
  pause: 'Pause', play: 'Lecture',
} : {
  min: (f, x, y) => `f* = ${f} at (${x}, ${y})`,
  pct: (v) => `${v} %`,
  pause: 'Pause', play: 'Play',
};

// ---------- the landscape ----------
const WELLS = [
  [-1.6, -1.1, 1.30, 0.55],
  [ 1.4, -1.5, 0.95, 0.70],
  [ 1.2,  1.3, 1.55, 0.45],
  [-1.3,  1.6, 0.80, 0.80],
  [ 0.1,  0.0, 0.45, 0.35],
];
const BOWL = 0.09, RIP = 0.06, KF = 3.0, EXT = 3.2, HS = 1.15;

function land(x, y) {
  let v = BOWL * (x * x + y * y) + RIP * Math.sin(KF * x) * Math.cos(KF * y);
  for (const [cx, cy, a, s] of WELLS) {
    const dx = x - cx, dy = y - cy;
    v -= a * Math.exp(-(dx * dx + dy * dy) / (2 * s * s));
  }
  return v;
}
function grad(x, y, out) {
  let gx = 2 * BOWL * x + RIP * KF * Math.cos(KF * x) * Math.cos(KF * y);
  let gy = 2 * BOWL * y - RIP * KF * Math.sin(KF * x) * Math.sin(KF * y);
  for (const [cx, cy, a, s] of WELLS) {
    const dx = x - cx, dy = y - cy, s2 = s * s;
    const e = a * Math.exp(-(dx * dx + dy * dy) / (2 * s2)) / s2;
    gx += e * dx; gy += e * dy;
  }
  out[0] = gx; out[1] = gy;
}

// Global minimum: grid search, then small exact-gradient steps from the best cell.
function findMinimum() {
  const n = 512; let bx = 0, by = 0, bf = Infinity;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x = -EXT + (2 * EXT * i) / (n - 1), y = -EXT + (2 * EXT * j) / (n - 1);
    const v = land(x, y); if (v < bf) { bf = v; bx = x; by = y; }
  }
  const g = [0, 0];
  for (let k = 0; k < 400; k++) { grad(bx, by, g); bx -= 0.01 * g[0]; by -= 0.01 * g[1]; }
  return { x: bx, y: by, f: land(bx, by) };
}

// ---------- the race ----------
const STARTS = 1200, GROUPS = 3, N = STARTS * GROUPS, L = 40, T = 480, HOLD = 110, FADE = 40;
const NAMES = ['Gradient descent', 'Momentum', 'Adam'];
const px = new Float32Array(N), py = new Float32Array(N);
const mx = new Float32Array(N), my = new Float32Array(N);
const vx = new Float32Array(N), vy = new Float32Array(N);
const col = new Float32Array(N * 2);
let t = 0, phase = 0; // phase counts frames after the run ends

let seedState = 0x9e3779b9;
function rand() { // xorshift32, so a run can be replayed
  seedState ^= seedState << 13; seedState >>>= 0;
  seedState ^= seedState >>> 17; seedState ^= seedState << 5; seedState >>>= 0;
  return seedState / 4294967296;
}
function gauss() { const u = rand() || 1e-9, v = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

function seed() {
  for (let s = 0; s < STARTS; s++) {
    const x = (rand() * 2 - 1) * 3.0, y = (rand() * 2 - 1) * 3.0;
    for (let g = 0; g < GROUPS; g++) {
      const i = s * GROUPS + g;
      px[i] = x; py[i] = y; mx[i] = my[i] = vx[i] = vy[i] = 0;
    }
  }
  t = 0; phase = 0;
}

const gbuf = [0, 0];
function step() {
  const sigma = 0.9 * (1 - t / T) ** 2;
  const b1 = 0.9, b2 = 0.999, c1 = 1 - b1 ** (t + 1), c2 = 1 - b2 ** (t + 1);
  for (let s = 0; s < STARTS; s++) {
    const nx = gauss() * sigma, ny = gauss() * sigma; // the same noise for all three
    for (let g = 0; g < GROUPS; g++) {
      const i = s * GROUPS + g;
      grad(px[i], py[i], gbuf);
      const gx = gbuf[0] + nx, gy = gbuf[1] + ny;
      if (g === 0) { px[i] -= 0.06 * gx; py[i] -= 0.06 * gy; }
      else if (g === 1) {
        mx[i] = 0.9 * mx[i] + gx; my[i] = 0.9 * my[i] + gy;
        px[i] -= 0.03 * mx[i]; py[i] -= 0.03 * my[i];
      } else {
        mx[i] = b1 * mx[i] + (1 - b1) * gx; my[i] = b1 * my[i] + (1 - b1) * gy;
        vx[i] = b2 * vx[i] + (1 - b2) * gx * gx; vy[i] = b2 * vy[i] + (1 - b2) * gy * gy;
        px[i] -= 0.04 * (mx[i] / c1) / (Math.sqrt(vx[i] / c2) + 1e-8);
        py[i] -= 0.04 * (my[i] / c1) / (Math.sqrt(vy[i] / c2) + 1e-8);
      }
      if (px[i] > EXT) { px[i] = 2 * EXT - px[i]; mx[i] = -mx[i]; } else if (px[i] < -EXT) { px[i] = -2 * EXT - px[i]; mx[i] = -mx[i]; }
      if (py[i] > EXT) { py[i] = 2 * EXT - py[i]; my[i] = -my[i]; } else if (py[i] < -EXT) { py[i] = -2 * EXT - py[i]; my[i] = -my[i]; }
    }
  }
  t++;
}

function stats(min) {
  const sum = new Float64Array(GROUPS), hit = new Uint32Array(GROUPS);
  for (let i = 0; i < N; i++) {
    const g = i % GROUPS; sum[g] += land(px[i], py[i]);
    const dx = px[i] - min.x, dy = py[i] - min.y;
    if (dx * dx + dy * dy < 0.35 * 0.35) hit[g]++;
  }
  return NAMES.map((name, g) => ({ name, mean: sum[g] / STARTS, share: hit[g] / STARTS }));
}

// ---------- GL plumbing ----------
const LAND_GLSL = `
uniform vec4 uW[5]; uniform vec3 uP;
float land(vec2 p){
  float v = uP.x*dot(p,p) + uP.y*sin(uP.z*p.x)*cos(uP.z*p.y);
  for(int k=0;k<5;k++){ vec2 d=p-uW[k].xy; v -= uW[k].z*exp(-dot(d,d)/(2.0*uW[k].w*uW[k].w)); }
  return v;
}`;
const HEAD = '#version 300 es\nprecision highp float;\nprecision highp int;\n';

function compile(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type); gl.shaderSource(s, HEAD + src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let k = 0; k < n; k++) { const name = gl.getActiveUniform(p, k).name.replace(/\[0\]$/, ''); u[name] = gl.getUniformLocation(p, name); }
  return { p, u };
}

const TERRAIN_VS = `${LAND_GLSL}
in vec2 aXZ; uniform mat4 uVP; uniform vec3 uEye;
out vec2 vXZ; out float vH; out float vDist;
void main(){
  float h = land(aXZ); vXZ = aXZ; vH = h;
  vec3 w = vec3(aXZ.x, h*${HS.toFixed(3)}, aXZ.y);
  vDist = distance(w, uEye);
  gl_Position = uVP*vec4(w,1.0);
}`;
const TERRAIN_FS = `
in vec2 vXZ; in float vH; in float vDist;
uniform float uScan; uniform vec2 uMin; uniform float uTime; uniform vec3 uIso; uniform vec3 uGold;
out vec4 o;
float line(float v, float w){ float d = abs(fract(v-0.5)-0.5)/max(fwidth(v),1e-4); return 1.0-min(d/w,1.0); }
void main(){
  float iso = line(vH*9.0, 1.0);
  float major = line(vH*1.8, 1.2);
  vec2 gq = vXZ*1.25;
  float grid = max(line(gq.x,0.8), line(gq.y,0.8));
  float low = smoothstep(0.25,-1.4,vH);              // valleys glow
  float scan = exp(-pow((vXZ.x*0.8+vXZ.y*0.6 - uScan)*3.2,2.0));
  float ring = exp(-pow((distance(vXZ,uMin)-0.35)*38.0,2.0));
  float edge = smoothstep(${EXT.toFixed(2)}, ${(EXT - 0.6).toFixed(2)}, max(abs(vXZ.x),abs(vXZ.y)));
  vec3 c = vec3(0.004,0.008,0.016);
  c += uIso*iso*(0.10+0.55*low);
  c += uIso*major*0.35;
  c += vec3(0.05,0.09,0.16)*grid*0.35;
  c += uIso*scan*(0.25+iso*1.4);
  c += uGold*ring*1.6;
  c *= edge*exp(-max(vDist-8.5,0.0)*0.10);
  o = vec4(c,1.0);
}`;
const TRAIL_VS = `${LAND_GLSL}
uniform sampler2D uHist; uniform int uHead; uniform mat4 uVP; uniform vec3 uCol[3]; uniform float uFade;
out vec3 vC; out float vA;
void main(){
  const int L = ${L};
  int seg = gl_VertexID/2, end = gl_VertexID - seg*2;
  int i = seg/(L-1), age = seg - i*(L-1) + end;
  int c = (uHead - age + L) % L;
  vec2 p = texelFetch(uHist, ivec2(c,i), 0).xy;
  gl_Position = uVP*vec4(p.x, land(p)*${HS.toFixed(3)}+0.025, p.y, 1.0);
  vC = uCol[i%3]; vA = pow(1.0-float(age)/float(L-1), 1.6)*uFade;
}`;
const TRAIL_FS = `in vec3 vC; in float vA; out vec4 o; void main(){ o = vec4(vC*vA*0.22, 1.0); }`;
const HEAD_VS = `${LAND_GLSL}
uniform sampler2D uHist; uniform int uHead; uniform mat4 uVP; uniform vec3 uCol[3]; uniform float uSize; uniform float uFade;
out vec3 vC;
void main(){
  int i = gl_VertexID;
  vec2 p = texelFetch(uHist, ivec2(uHead,i), 0).xy;
  vec4 q = uVP*vec4(p.x, land(p)*${HS.toFixed(3)}+0.03, p.y, 1.0);
  gl_Position = q; gl_PointSize = uSize*clamp(4.0/q.w, 0.6, 1.6);
  vC = uCol[i%3]*uFade;
}`;
const HEAD_FS = `in vec3 vC; out vec4 o;
void main(){ float d = length(gl_PointCoord-0.5); float a = smoothstep(0.5,0.0,d); o = vec4(vC*a*a*0.75, 1.0); }`;
const BEAM_VS = `uniform mat4 uVP; uniform vec3 uBase;
out float vA;
void main(){ float k = float(gl_VertexID); vA = 1.0-k; gl_Position = uVP*vec4(uBase + vec3(0.0, k*1.7, 0.0), 1.0); }`;
const BEAM_FS = `uniform vec3 uGold; in float vA; out vec4 o; void main(){ o = vec4(uGold*vA*1.8,1.0); }`;
const QUAD_VS = `out vec2 vUV; void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); vUV = p; gl_Position = vec4(p*2.0-1.0,0.0,1.0); }`;
const BRIGHT_FS = `uniform sampler2D uTex; in vec2 vUV; out vec4 o;
void main(){ vec3 c = texture(uTex,vUV).rgb; float l = max(c.r,max(c.g,c.b)); o = vec4(c*smoothstep(0.35,1.1,l),1.0); }`;
const BLUR_FS = `uniform sampler2D uTex; uniform vec2 uDir; in vec2 vUV; out vec4 o;
void main(){
  vec3 c = texture(uTex,vUV).rgb*0.2270270270;
  c += (texture(uTex,vUV+uDir*1.3846153846).rgb + texture(uTex,vUV-uDir*1.3846153846).rgb)*0.3162162162;
  c += (texture(uTex,vUV+uDir*3.2307692308).rgb + texture(uTex,vUV-uDir*3.2307692308).rgb)*0.0702702703;
  o = vec4(c,1.0);
}`;
const COMPOSITE_FS = `uniform sampler2D uScene, uB1, uB2; uniform float uTime; uniform vec2 uRes; in vec2 vUV; out vec4 o;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec2 d = vUV-0.5; float r = dot(d,d);
  vec2 ca = d*r*0.012;
  vec3 c = vec3(texture(uScene,vUV+ca).r, texture(uScene,vUV).g, texture(uScene,vUV-ca).b);
  c += texture(uB1,vUV).rgb*0.75 + texture(uB2,vUV).rgb*1.0;
  c = aces(c*1.15);
  c *= 1.0 - r*1.1;
  c = pow(c, vec3(1.0/2.2));
  c += (hash(vUV*uRes + fract(uTime)*91.7)-0.5)*0.035;
  o = vec4(c,1.0);
}`;

// ---------- small matrix helpers ----------
function perspective(fovy, aspect, near, far) {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
  return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
}
function lookAt(e, c, u) {
  let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2]; let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
  let xx = u[1] * zz - u[2] * zy, xy = u[2] * zx - u[0] * zz, xz = u[0] * zy - u[1] * zx; l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
  const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
  return [xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0, -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1];
}
function mul(a, b) {
  const o = new Array(16);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s;
  }
  return o;
}
const lin = (hex) => [0, 2, 4].map((k) => (parseInt(hex.slice(1 + k, 3 + k), 16) / 255) ** 2.2);

// ---------- mount ----------
export function mountDescent(stage) {
  const canvas = stage.querySelector('canvas');
  const hud = stage.querySelector('[data-readout]');
  const stepEl = stage.querySelector('[data-step]');
  const sigmaEl = stage.querySelector('[data-sigma]');
  const minEl = stage.querySelector('[data-min]');
  const pauseBtn = stage.querySelector('[data-pause]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('still');

  const min = findMinimum();
  minEl.textContent = S.min(min.f.toFixed(4), min.x.toFixed(2), min.y.toFixed(2));

  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < N) { stage.classList.add('no-gl'); return; }
  const floatOK = !!gl.getExtension('EXT_color_buffer_float');
  const FMT = floatOK ? gl.RGBA16F : gl.RGBA8;

  const progs = {
    terrain: compile(gl, TERRAIN_VS, TERRAIN_FS), trail: compile(gl, TRAIL_VS, TRAIL_FS),
    head: compile(gl, HEAD_VS, HEAD_FS), beam: compile(gl, BEAM_VS, BEAM_FS),
    bright: compile(gl, QUAD_VS, BRIGHT_FS), blur: compile(gl, QUAD_VS, BLUR_FS), comp: compile(gl, QUAD_VS, COMPOSITE_FS),
  };
  const W4 = new Float32Array(WELLS.flat());
  for (const k of ['terrain', 'trail', 'head']) {
    gl.useProgram(progs[k].p); gl.uniform4fv(progs[k].u.uW, W4); gl.uniform3f(progs[k].u.uP, BOWL, RIP, KF);
  }
  // series: gradient descent keeps its own cyan; momentum, Adam, isolines and the optimum ring come from Instrument
  const COLS = new Float32Array([...lin('#5EE7FF'), ...lin(INSTRUMENT.b), ...lin(INSTRUMENT.c)]);
  const ISO = lin(INSTRUMENT.a), GOLD = lin(INSTRUMENT.c);

  // terrain mesh
  const R = 220, verts = new Float32Array(R * R * 2), idx = new Uint32Array((R - 1) * (R - 1) * 6);
  for (let i = 0; i < R; i++) for (let j = 0; j < R; j++) {
    verts[(i * R + j) * 2] = -EXT + (2 * EXT * j) / (R - 1); verts[(i * R + j) * 2 + 1] = -EXT + (2 * EXT * i) / (R - 1);
  }
  let q = 0;
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < R - 1; j++) {
    const a = i * R + j, b = a + 1, c = a + R, d = c + 1; idx.set([a, c, b, b, c, d], q); q += 6;
  }
  const terrainVAO = gl.createVertexArray(); gl.bindVertexArray(terrainVAO);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(progs.terrain.p, 'aXZ'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  const emptyVAO = gl.createVertexArray();

  // position history: width L columns (a ring over time), height N rows
  const hist = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, hist);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RG32F, L, N);
  let head = 0;
  function uploadAll() {
    const all = new Float32Array(L * N * 2);
    for (let i = 0; i < N; i++) for (let c = 0; c < L; c++) { all[(i * L + c) * 2] = px[i]; all[(i * L + c) * 2 + 1] = py[i]; }
    gl.bindTexture(gl.TEXTURE_2D, hist); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, L, N, gl.RG, gl.FLOAT, all); head = 0;
  }
  function uploadHead() {
    head = (head + 1) % L;
    for (let i = 0; i < N; i++) { col[i * 2] = px[i]; col[i * 2 + 1] = py[i]; }
    gl.bindTexture(gl.TEXTURE_2D, hist); gl.texSubImage2D(gl.TEXTURE_2D, 0, head, 0, 1, N, gl.RG, gl.FLOAT, col);
  }

  // render targets
  let rt = null;
  function target(w, h, fmt) {
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fb, w, h };
  }
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 1.75);
    const w = Math.max(2, Math.round(canvas.clientWidth * dpr)), h = Math.max(2, Math.round(canvas.clientHeight * dpr));
    if (rt && rt.w === w && rt.h === h) return;
    canvas.width = w; canvas.height = h;
    const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    const msFB = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, msFB);
    const cRB = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, cRB);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, FMT, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, cRB);
    const dRB = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, dRB);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, dRB);
    const hw = w >> 1, hh = h >> 1, qw = w >> 2, qh = h >> 2;
    rt = { w, h, msFB, scene: target(w, h, FMT), a1: target(hw, hh, FMT), b1: target(hw, hh, FMT), a2: target(qw, qh, FMT), b2: target(qw, qh, FMT) };
  }

  function quad(prog, dst, set) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fb : null);
    gl.viewport(0, 0, dst ? dst.w : rt.w, dst ? dst.h : rt.h);
    gl.useProgram(prog.p); set(prog.u); gl.bindVertexArray(emptyVAO); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function tex(unit, t, u) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, unit); }
  function blur(a, b) {
    quad(progs.blur, b, (u) => { tex(0, a.tex, u.uTex); gl.uniform2f(u.uDir, 1 / a.w, 0); });
    quad(progs.blur, a, (u) => { tex(0, b.tex, u.uTex); gl.uniform2f(u.uDir, 0, 1 / b.h); });
  }

  // camera follows the pointer a little
  let az = 0.6, el = 0.74, tAz = 0, tEl = 0;
  stage.addEventListener('pointermove', (e) => {
    const r = stage.getBoundingClientRect();
    tAz = ((e.clientX - r.left) / r.width - 0.5) * 0.5; tEl = ((e.clientY - r.top) / r.height - 0.5) * 0.18;
  });

  function render(time, fade) {
    resize();
    const sec = time / 1000;
    const azNow = az + sec * 0.035 + tAz, elNow = el + tEl;
    const rad = 10.2, eye = [Math.cos(azNow) * Math.cos(elNow) * rad, Math.sin(elNow) * rad - 0.4, Math.sin(azNow) * Math.cos(elNow) * rad];
    const vp = mul(perspective(0.62, rt.w / rt.h, 0.1, 60), lookAt(eye, [0, -0.75, 0], [0, 1, 0]));

    gl.bindFramebuffer(gl.FRAMEBUFFER, rt.msFB); gl.viewport(0, 0, rt.w, rt.h);
    gl.clearColor(0.004, 0.006, 0.012, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);
    let P = progs.terrain; gl.useProgram(P.p);
    gl.uniformMatrix4fv(P.u.uVP, false, vp); gl.uniform3fv(P.u.uEye, eye);
    gl.uniform1f(P.u.uScan, ((sec * 0.55) % 9) - 4.5); gl.uniform2f(P.u.uMin, min.x, min.y);
    gl.uniform3fv(P.u.uIso, ISO); gl.uniform3fv(P.u.uGold, GOLD);
    gl.bindVertexArray(terrainVAO); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_INT, 0);
    gl.disable(gl.POLYGON_OFFSET_FILL);

    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    gl.bindVertexArray(emptyVAO);
    P = progs.beam; gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, vp);
    gl.uniform3f(P.u.uBase, min.x, min.f * HS, min.y); gl.uniform3fv(P.u.uGold, GOLD); gl.drawArrays(gl.LINES, 0, 2);
    P = progs.trail; gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, vp); gl.uniform3fv(P.u.uCol, COLS);
    gl.uniform1i(P.u.uHead, head); gl.uniform1f(P.u.uFade, fade); tex(0, hist, P.u.uHist);
    gl.drawArrays(gl.LINES, 0, N * (L - 1) * 2);
    P = progs.head; gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, vp); gl.uniform3fv(P.u.uCol, COLS);
    gl.uniform1i(P.u.uHead, head); gl.uniform1f(P.u.uFade, fade); gl.uniform1f(P.u.uSize, 3.2 * Math.min(devicePixelRatio || 1, 1.75)); tex(0, hist, P.u.uHist);
    gl.drawArrays(gl.POINTS, 0, N);
    gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);

    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, rt.msFB); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, rt.scene.fb);
    gl.blitFramebuffer(0, 0, rt.w, rt.h, 0, 0, rt.w, rt.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    quad(progs.bright, rt.a1, (u) => tex(0, rt.scene.tex, u.uTex)); blur(rt.a1, rt.b1);
    quad(progs.blur, rt.a2, (u) => { tex(0, rt.a1.tex, u.uTex); gl.uniform2f(u.uDir, 0, 0); }); blur(rt.a2, rt.b2); blur(rt.a2, rt.b2);
    quad(progs.comp, null, (u) => {
      tex(0, rt.scene.tex, u.uScene); tex(1, rt.a1.tex, u.uB1); tex(2, rt.a2.tex, u.uB2);
      gl.uniform1f(u.uTime, sec); gl.uniform2f(u.uRes, rt.w, rt.h);
    });
  }

  function readout() {
    const rows = stats(min);
    hud.querySelectorAll('[data-row]').forEach((row, g) => {
      row.querySelector('[data-mean]').textContent = rows[g].mean.toFixed(3);
      row.querySelector('[data-share]').textContent = S.pct((rows[g].share * 100).toFixed(1));
      row.style.setProperty('--share', rows[g].share.toFixed(3));
    });
    stepEl.textContent = `${String(Math.min(t, T)).padStart(3, '0')} / ${T}`;
    sigmaEl.textContent = (0.9 * (1 - Math.min(t, T) / T) ** 2).toFixed(3);
  }

  seed(); uploadAll();
  if (reduce) { // one finished run, drawn once
    for (let k = 0; k < T; k++) { step(); uploadHead(); }
    readout(); render(0, 1); stage.classList.add('still');
    new ResizeObserver(() => render(0, 1)).observe(canvas);
    return;
  }

  let running = true, visible = true, raf = 0, last = 0, acc = 0, frame = 0;
  function tick(time) {
    raf = 0; if (!running || !visible) return;
    const dt = last ? Math.min(time - last, 100) : 16.7; last = time; acc += dt;
    while (acc >= 1000 / 60) {
      acc -= 1000 / 60;
      if (t < T) { step(); uploadHead(); } else if (++phase > HOLD + FADE) { seed(); uploadAll(); }
    }
    const fade = t < T ? Math.min(1, t / 20 + 0.15) : Math.max(0, 1 - Math.max(0, phase - HOLD) / FADE);
    render(time, fade);
    if (++frame % 6 === 0) readout();
    raf = requestAnimationFrame(tick);
  }
  const start = () => { if (!raf && running && visible) { last = 0; raf = requestAnimationFrame(tick); } };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); }, { rootMargin: '100px' }).observe(stage);
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; start(); });
  pauseBtn.hidden = false;
  pauseBtn.addEventListener('click', () => {
    running = !running; pauseBtn.textContent = running ? S.pause : S.play; pauseBtn.setAttribute('aria-pressed', String(!running)); start();
  });
  readout(); start();
}
