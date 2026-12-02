// Deterministic painter. It reads states from the ledger and can only use colour the ledger unlocked.
import rough from '../vendor/rough.js';
export const PAPER = '#f4eedd', INK = '#27231e', GRAPHITE = '#8d867b';
export const HUE = { red: '#d1382c', orange: '#e8832a', yellow: '#f0bd2c', green: '#3f8f4f', blue: '#2f69b3', purple: '#7a4fa3', pink: '#e283a6', black: '#34302c', white: '#fffdf6', brown: '#8a5a36', grey: '#96938c' };
const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 9973 + 1;
// Each primitive draws in a box ~100 wide, feet at (0,0), y up is negative. p(...) applies fill; l(...) is line only.
const P = {
  person(r) { r.c(0, -86, 24); r.path('M-14 -70 Q0 -78 14 -70 L17 -30 L-17 -30 Z', 1); r.l(-8, -30, -10, 0); r.l(8, -30, 10, 0); r.l(-14, -66, -26, -38); r.l(14, -66, 26, -38); },
  cyclist(r) { P.bicycle(r, true); r.path('M-16 -58 L8 -86 L18 -70 L-2 -48 Z', 1); r.c(16, -100, 22); r.l(14, -76, 30, -60); r.l(-6, -50, 2, -20); },
  bicycle(r) { r.c(-30, -20, 38, 0); r.c(30, -20, 38, 0); r.path('M-30 -20 L-8 -50 L22 -50 L0 -20 Z', 1); r.l(22, -50, 30, -20); r.l(22, -50, 18, -62); r.l(18, -62, 30, -62); r.l(-8, -50, -12, -58); r.l(-20, -58, -4, -58); },
  umbrella(r) { r.path('M-44 -66 Q-40 -112 0 -114 Q40 -112 44 -66 Q32 -74 22 -66 Q10 -74 0 -66 Q-10 -74 -22 -66 Q-32 -74 -44 -66 Z', 1); r.l(0, -66, 0, -8); r.path('M0 -8 Q0 2 10 0 Q14 -2 14 -8', 0); },
  dog(r) { r.path('M-34 -38 Q-10 -46 20 -40 L26 -20 L-32 -18 Z', 1); r.path('M18 -44 Q24 -62 42 -54 L50 -44 L40 -36 L22 -36 Z', 1); r.l(28, -56, 24, -44); r.l(-28, -20, -32, 0); r.l(-18, -20, -16, 0); r.l(12, -22, 10, 0); r.l(22, -22, 26, 0); r.path('M-34 -36 Q-48 -46 -46 -58', 0); },
  cat(r) { r.path('M-26 0 Q-30 -44 0 -46 Q26 -44 24 0 Z', 1); r.c(6, -58, 30); r.path('M-6 -68 L-4 -82 L6 -72 M8 -72 L18 -82 L19 -66', 0); r.path('M-26 -4 Q-48 -10 -40 -34', 0); },
  car(r) { r.path('M-60 -16 L-58 -38 L-34 -42 L-20 -64 L24 -64 L40 -42 L60 -36 L62 -16 Z', 1); r.c(-34, -12, 26, 0); r.c(36, -12, 26, 0); r.l(2, -64, 2, -42); r.l(-34, -42, 40, -42); },
  bus(r) { r.rect(-70, -78, 140, 66, 1); for (let i = 0; i < 4; i++) r.rect(-60 + i * 32, -68, 24, 22, 0); r.c(-40, -10, 26, 0); r.c(40, -10, 26, 0); },
  auto(r) { r.path('M-46 -14 L-46 -60 Q-30 -78 10 -74 L34 -44 L44 -14 Z', 1); r.c(-30, -10, 22, 0); r.c(34, -10, 22, 0); r.l(-6, -74, -6, -16); },
  tree(r) { r.path('M-8 0 L-6 -60 L6 -60 L8 0', 0); r.path('M-46 -70 Q-58 -108 -24 -122 Q-4 -150 24 -126 Q58 -112 44 -76 Q20 -52 -8 -60 Q-36 -52 -46 -70 Z', 1); },
  bench(r) { r.rect(-56, -40, 112, 10, 1); r.rect(-56, -66, 112, 10, 1); r.l(-46, -66, -46, 0); r.l(46, -66, 46, 0); r.l(-34, -30, -34, 0); r.l(34, -30, 34, 0); },
  chair(r) { r.rect(-22, -40, 44, 8, 1); r.l(-20, -40, -20, -86); r.l(-20, -86, 20, -86); r.l(20, -86, 20, -40); r.l(-18, -32, -20, 0); r.l(18, -32, 20, 0); },
  table(r) { r.path('M-60 -50 L60 -50 L54 -40 L-54 -40 Z', 1); r.l(-46, -40, -50, 0); r.l(46, -40, 50, 0); },
  lamp(r) { r.l(0, 0, 0, -120); r.path('M-14 -120 L14 -120 L9 -142 L-9 -142 Z', 1); r.l(-12, 0, 12, 0); },
  bag(r) { r.path('M-24 0 L-28 -44 L28 -44 L24 0 Z', 1); r.path('M-12 -44 Q0 -68 12 -44', 0); },
  balloon(r) { r.el(0, -104, 44, 54, 1); r.path('M0 -77 Q8 -52 -4 -30 Q-8 -16 2 0', 0); },
  kite(r) { r.path('M0 -150 L28 -112 L0 -70 L-28 -112 Z', 1); r.l(0, -150, 0, -70); r.l(-28, -112, 28, -112); r.path('M0 -70 Q16 -54 2 -40 Q-12 -26 4 -10', 0); },
  ball(r) { r.c(0, -16, 32); r.path('M-14 -20 Q0 -8 14 -20', 0); },
  cake(r) { r.path('M-40 -44 L-40 -8 Q0 8 40 -8 L40 -44', 1); r.el(0, -44, 80, 22, 1); r.path('M-40 -44 Q-34 -24 -26 -34 Q-18 -20 -8 -31 Q2 -16 12 -31 Q22 -20 28 -34 Q36 -24 40 -44', 0); r.el(0, -4, 112, 16, 0); },
  bird(r) { r.path('M-30 -100 Q-12 -122 0 -100 Q12 -122 30 -100', 0); },
  hat(r) { r.path('M-34 -4 L34 -4 L34 2 L-34 2 Z', 1); r.path('M-18 -4 Q-18 -34 0 -34 Q18 -34 18 -4 Z', 1); },
  flower(r) { r.l(0, 0, 0, -44); for (let i = 0; i < 5; i++) r.c(Math.cos(i * 1.257) * 13, -56 + Math.sin(i * 1.257) * 13, 18); r.c(0, -56, 12, 0); },
  guitar(r) { r.el(0, -20, 44, 38, 1); r.el(0, -46, 32, 28, 1); r.l(0, -56, 0, -112); r.rect(-6, -124, 12, 14, 0); r.c(0, -32, 12, 0); },
  box(r) { r.rect(-30, -48, 60, 48, 1); r.l(-30, -32, 30, -32); r.l(0, -48, 0, -32); },
  cup(r) { r.path('M-16 0 L-20 -34 L20 -34 L16 0 Z', 1); r.path('M18 -28 Q34 -26 18 -10', 0); },
  book(r) { r.path('M0 -8 L-36 -16 L-36 -48 L0 -40 Z', 1); r.path('M0 -8 L36 -16 L36 -48 L0 -40 Z', 1); },
  phone(r) { r.rect(-14, -52, 28, 52, 1); r.rect(-10, -46, 20, 34, 0); },
  banner(r) { r.l(-54, 0, -54, -110); r.l(54, 0, 54, -110); r.rect(-54, -110, 108, 40, 1); },
  door(r) { r.rect(-26, -100, 52, 100, 1); r.c(16, -48, 6, 0); }, window(r) { r.rect(-34, -116, 68, 66, 1); r.l(0, -116, 0, -50); r.l(-34, -83, 34, -83); },
  cart(r) { r.rect(-50, -54, 100, 34, 1); r.path('M-58 -88 L58 -88 L48 -104 L-48 -104 Z', 1); r.l(-46, -88, -46, -54); r.l(46, -88, 46, -54); r.c(-28, -10, 22, 0); r.c(28, -10, 22, 0); },
  stage(r) { r.path('M-70 -24 L70 -24 L80 0 L-80 0 Z', 1); r.l(-66, -24, -66, -110); r.l(66, -24, 66, -110); r.l(-66, -110, 66, -110); },
  candle(r) { r.rect(-8, -50, 16, 50, 1); r.path('M0 -68 Q8 -58 0 -52 Q-8 -58 0 -68', 0); },
  fountain(r) { r.path('M-50 -18 L50 -18 L40 0 L-40 0 Z', 1); r.l(0, -18, 0, -64); r.path('M0 -64 Q-26 -72 -32 -24 M0 -64 Q26 -72 32 -24', 0); },
  mic(r) { r.l(0, 0, 0, -92); r.c(0, -102, 22); r.l(-14, 0, 14, 0); },
  other(r) { r.l(-30, -16, 30, -17); }, // no shape: only the witness's own word, underlined
};
export const drawable = s => s in P && s !== 'other';
// mode: {stroke, fill|null, dash}
export function drawThing(ctx, subject, x, y, scale, mode, seed = 1, word = '') {
  const rc = rough.canvas(ctx.canvas), k = scale;
  const base = { seed, roughness: mode.flat ? 0.35 : mode.dash ? 1.7 : 1.15, bowing: 1.1, stroke: mode.stroke, strokeWidth: (mode.dash ? 1.5 : 2.3) / k, strokeLineDash: mode.dash ? [6 / k, 5 / k] : undefined };
  const o = f => f && mode.fill ? { ...base, fill: mode.fill, fillStyle: mode.flat ? 'solid' : 'zigzag', hachureGap: 3.4, fillWeight: 1.7 / k * 1.3, hachureAngle: -38 } : base;
  const r = {
    c: (cx, cy, d, f = 1) => rc.circle(cx, cy, d, o(f)), el: (cx, cy, w, h, f) => rc.ellipse(cx, cy, w, h, o(f)), l: (a, b, c, d) => rc.line(a, b, c, d, base),
    rect: (a, b, w, h, f) => rc.rectangle(a, b, w, h, o(f)), path: (d, f) => rc.path(d, o(f)),
  };
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); (P[subject] || P.other)(r);
  if (!P[subject] || subject === 'other') { ctx.fillStyle = mode.stroke; ctx.font = '26px Kalam, cursive'; ctx.textAlign = 'center'; ctx.fillText(String(word || subject).slice(0, 11), 0, -30); }
  ctx.restore();
}
export function modeFor(item) {
  if (item.present.state === 'conflict') return { stroke: GRAPHITE, fill: null, dash: true };
  if (item.present.state !== 'painted') return { stroke: GRAPHITE, fill: null, dash: true };
  const hue = !item.plain && item.colour.state === 'painted' ? HUE[item.colour.value.split('+')[0]] : null;
  return { stroke: INK, fill: hue || null, dash: false };
}
export const actionOf = it => !it.plain && it.present.state === 'painted' && it.does.find(d => d.state === 'painted' && d.value === 'yes' && ['run', 'ride', 'fly', 'pass', 'roll', 'walk'].includes(d.action));
const TALL = { dog: 64, bicycle: 66, ball: 34, cat: 84, car: 68, bus: 80, cyclist: 116, kite: 152, balloon: 134, bird: 122, person: 102 };
export const closeUp = (it, W, H) => Math.min(W * 0.3 / (WIDE[it.subject] || 54), H * 0.48 / (TALL[it.subject] || 116));
const WIDE = { bus: 78, car: 68, table: 66, bench: 64, cart: 64, stage: 86, banner: 62, fountain: 58, bicycle: 58, cyclist: 60, auto: 56 };
const halfWidth = it => Math.max(WIDE[it.subject] || 54, actionOf(it) ? 74 : 0);
const SKY = new Set(['kite', 'bird', 'balloon']);
export function layout(scene, W, H) {
  const tall = H > W, g = tall ? H * 0.66 : H * 0.8, bands = { left: [], middle: [], right: [] }, loose = [];
  for (const it of scene) (it.place.state === 'painted' && bands[it.place.value] ? bands[it.place.value] : loose).push(it);
  for (const it of loose) bands[['middle', 'left', 'right'].sort((a, b) => bands[a].length - bands[b].length)[0]].push(it);
  const out = [], M = W * 0.035, bw = (W - 2 * M) / 3;
  ['left', 'middle', 'right'].forEach((b, bi) => bands[b].forEach((it, i) => {
    const n = bands[b].length, per = tall ? 1 : n > 2 ? 2 : 3, cols = Math.min(n, per), rows = Math.ceil(n / per), wide = Math.max(...bands[b].map(halfWidth));
    // every element, its label and its motion lines must fit inside its own slot
    const k = Math.min(H / (tall ? 620 : 330), bw / (cols * 2 * wide), (g - H * 0.08) / (165 * rows)), top = 165 * k + H * 0.08, step = rows > 1 ? Math.min(H * 0.36, (g - top) / (rows - 1)) : 0;
    const x = M + bi * bw + bw * (i % per + 0.5) / cols, y = g - Math.floor(i / per) * step - (SKY.has(it.subject) && rows === 1 ? H * 0.2 : 0);
    out.push({ it, x, y: Math.max(y, top), k, loose: loose.includes(it) });
  }));
  return { items: out, ground: g };
}
export function paper(ctx, W, H, seed = 3) {
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 700; i++) { ctx.fillStyle = `rgba(90,70,40,${rnd() * 0.06})`; ctx.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2, 1 + rnd()); }
}
let cacheP = new Map();
export function paperLayer(W, H) { const k = W + 'x' + H; if (!cacheP.has(k)) { const c = document.createElement('canvas'); c.width = W; c.height = H; paper(c.getContext('2d'), W, H); cacheP.set(k, c); } return cacheP.get(k); }
// Pre-renders every element once, so film frames are cheap. Returns {draw(ctx, t), hits}
export function prepareScene(scene, W, H, { notes: showNotes = true } = {}) {
  const { items, ground } = layout(scene, W, H);
  const layers = items.map(({ it, x, y, k, loose }) => {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const cx = c.getContext('2d');
    const m = modeFor(it), seed = hash(it.subject), n = it.count.state === 'painted' ? Math.min(4, +it.count.value || 1) : 1;
    const act = actionOf(it), hw = halfWidth(it);
    const c0 = document.createElement('canvas'); c0.width = W; c0.height = H; if (!m.dash) drawThing(c0.getContext('2d'), it.plain ? 'other' : it.subject, x, y, k * (n > 1 ? 0.8 : 1), { stroke: GRAPHITE, fill: null, dash: true }, seed + 50, it.word);
    for (let i = 0; i < n; i++) drawThing(cx, it.plain ? 'other' : it.subject, x + (i - (n - 1) / 2) * 34 * k, y, k * (n > 1 ? 0.8 : 1), m, seed + i, it.word);
    if (act) { const rc = rough.canvas(c); for (let i = 0; i < 3; i++) rc.line(x - 57 * k, y - (20 + i * 16) * k, x - (70 - i * 4) * k, y - (20 + i * 16) * k, { seed: seed + i, stroke: INK, strokeWidth: 1.6 }); }
    cx.fillStyle = GRAPHITE; cx.textAlign = 'center'; cx.font = `${Math.max(21, 15 * k)}px Kalam, cursive`;
    const notes = [];
    if (m.dash) notes.push(it.present.state === 'conflict' ? 'disagreed' : 'one memory');
    if (it.colour.state === 'pencil') notes.push(it.colour.value.replace('+', ' and ') + '?'); else if (it.colour.state === 'conflict') notes.push(it.colour.values.map(v => v.value).join(' or ') + '?');
    if (showNotes) notes.forEach((t, i) => cx.fillText(t, x, y + (18 + i * 17) * Math.max(k, 1), hw * 2 * k));
    return { c, c0, it, x, y, k, loose, dash: m.dash, hw };
  });
  const solid = layers.filter(l => !l.dash);
  return {
    solid: solid.map(l => ({ it: l.it, x: l.x, y: l.y - 60 * l.k })),
    hits: layers.map(l => ({ it: l.it, x: l.x - 55 * l.k, y: l.y - 140 * l.k, w: 110 * l.k, h: 150 * l.k })),
    draw(ctx, t = 1) {
      ctx.drawImage(paperLayer(W, H), 0, 0);
      rough.canvas(ctx.canvas).line(W * 0.04, ground + 6, W * 0.96, ground + 4, { seed: 5, stroke: GRAPHITE, strokeWidth: 1.2, roughness: 2 });
      // first everything is pencil; then colour floods in, only where the ledger unlocked it
      const n = layers.length || 1, m = solid.length || 1, clamp = v => Math.min(1, Math.max(0, v));
      const part = (img, x, w) => { if (w > 0) { ctx.save(); ctx.beginPath(); ctx.rect(x, 0, w, H); ctx.clip(); ctx.drawImage(img, 0, 0); ctx.restore(); } };
      layers.forEach((l, i) => {
        const p0 = clamp((t / 0.4 * (n + 0.6) - i) / 1.6), x0 = l.x - (l.hw + 6) * l.k, w = (l.hw + 6) * 2 * l.k;
        if (l.dash) return part(l.c, x0, w * p0);
        const p1 = clamp(((t - 0.45) / 0.5 * (m + 0.4) - solid.indexOf(l)) / 1.4);
        part(l.c, x0, w * p1); part(l.c0, x0 + w * p1, w * (p0 - p1));
      });
    },
  };
}
