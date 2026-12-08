// Instrument: the colours of the lab pages, in one place.
// a, b: the two series (firm 1, firm 2); c: the optimum / monopoly marker; n: the reference (Nash).
// b was moved from #A28BFF to #8A63FE so it stays apart from a under simulated colour-vision deficiency
// (worst case 0.114 in OKLab instead of 0.015); text and series contrast on the ground are at least 4.5:1.
export const INSTRUMENT = { ground: '#05080F', panel: '#0B1220', grid: '#1C2A44', text: '#E6EEF8', muted: '#7C8CA6',
  a: '#3FA9F5', b: '#8A63FE', c: '#FFC46B', n: '#BDEBFF' };

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export function mix(h1, h2, t) {
  const a = hex(h1), b = hex(h2);
  return '#' + a.map((x, i) => Math.round(x * (1 - t) + b[i] * t).toString(16).padStart(2, '0')).join('');
}

// Sets the CSS variables on <html> and returns the palette with the derived values the canvases need.
export function applyInstrument() {
  const p = INSTRUMENT;
  const t = { ...p, halo: mix(p.ground, p.a, 0.1), body: mix(p.text, p.muted, 0.3), low: mix(p.ground, p.a, 0.3) };
  const s = document.documentElement.style;
  for (const [k, v] of Object.entries({ ground: t.ground, panel: t.panel, grid: t.grid, text: t.text, muted: t.muted,
    accent: t.a, violet: t.b, amber: t.c, signal: t.n, halo: t.halo, body: t.body, low: t.low })) s.setProperty(`--${k}`, v);
  return t;
}
