// The staged scene for solo mode. We drew it, so we know exactly what happened. Shown once, then hidden.
import { drawThing, HUE } from './paint.js';
export const DUR = 12;
export const TRUTH = {
  person: { place: 'left', does: ['stand', 'walk', 'carry'] }, umbrella: { colour: 'yellow', place: 'left' }, bench: { colour: 'brown', place: 'middle' }, tree: { colour: 'green', place: 'right' },
  bicycle: { colour: 'red', does: ['pass', 'ride'] }, cyclist: { does: ['ride', 'pass'] }, dog: { colour: 'brown', does: ['run'] }, ball: { colour: 'blue', does: ['roll'] }, kite: { colour: 'purple', place: 'right', does: ['fly'] },
};
export const ORDER = ['umbrella', 'bicycle', 'dog', 'kite'];
// Earlier witnesses: sample text WE WROTE for the demo. Not real people. Shown with that label everywhere.
export const SAMPLES = [
  { id: 'S1', label: 'Sample 1', text: 'There was a person with a yellow umbrella on the left. There was a bench in the middle. A red bicycle went past. A brown dog was running after a ball. The bicycle came before the dog.' },
  { id: 'S2', label: 'Sample 2', text: 'Someone was holding an orange umbrella. A red bicycle passed. A dog ran by, I think it was brown. There was a tree on the right. The dog came after the bicycle.' },
];
export function grade(ledger) { // compares only what was PAINTED with the known answer
  const r = { right: [], wrong: [], invented: [] };
  for (const c of ledger.filter(c => c.state === 'painted')) {
    const v = c.values[0].value;
    if (c.attr === 'order') { const [a, b] = c.subject.split('>'), f = v.replace(' first', ''), o = f === a ? b : a; if (ORDER.includes(f) && ORDER.includes(o)) r[ORDER.indexOf(f) < ORDER.indexOf(o) ? 'right' : 'wrong'].push(`${f} before ${o}`); continue; }
    const t = TRUTH[c.subject], name = `${c.subject} ${c.attr === 'present' ? '' : c.attr.replace('does:', '') + ' '}${v === 'yes' ? '' : v}`.trim();
    if (!t) { r[v === 'no' ? 'right' : 'invented'].push(name); continue; }
    if (c.attr === 'present') r[v === 'yes' ? 'right' : 'wrong'].push(name);
    else if (c.attr === 'count') r[v === '1' ? 'right' : 'wrong'].push(name);
    else if (c.attr.startsWith('does:')) { const ok = (t.does || []).includes(c.attr.slice(5)); r[(v === 'yes') === ok ? 'right' : 'wrong'].push(name); }
    else if (t[c.attr]) r[t[c.attr] === v ? 'right' : 'wrong'].push(name);
  }
  return r;
}
export function sceneFrame(W, H) {
  const g = H * 0.8, k = H / 300, cache = {};
  const layer = (s, col) => cache[s] ||= (() => { const c = document.createElement('canvas'); c.width = 240 * k; c.height = 190 * k; drawThing(c.getContext('2d'), s, 120 * k, 170 * k, k, { stroke: '#2b2b2b', fill: HUE[col] || col, flat: true }, 7, ''); return c; })();
  const put = (ctx, s, col, x, y, sc = 1) => { const L = layer(s, col); ctx.drawImage(L, x - 120 * k * sc, y - 170 * k * sc, L.width * sc, L.height * sc); };
  const cl = x => Math.min(1, Math.max(0, x));
  return (ctx, t) => {
    ctx.fillStyle = '#cfe3ea'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = '#b9c7a0'; ctx.fillRect(0, g - 24 * k, W, H); ctx.fillStyle = '#c9c1b2'; ctx.fillRect(0, g + 4 * k, W, 34 * k);
    put(ctx, 'tree', 'green', W * 0.87, g - 12 * k, 1.1); put(ctx, 'bench', 'brown', W * 0.5, g - 4 * k);
    const px = W * (-0.1 + 0.28 * cl((t - 0.3) / 2.6)), bob = t < 2.9 ? Math.abs(Math.sin(t * 7)) * 3 * k : 0; put(ctx, 'person', '#7d8794', px, g - bob); put(ctx, 'umbrella', 'yellow', px + 26 * k, g - 46 * k - bob, 0.95);
    if (t > 3.4 && t < 6.6) put(ctx, 'cyclist', 'red', W * (-0.1 + 1.2 * ((t - 3.4) / 3.2)), g + 14 * k);
    if (t > 6.4 && t < 9.2) { const u = (t - 6.4) / 2.6; put(ctx, 'ball', 'blue', W * (0.05 + 1.15 * u), g + 22 * k); if (t > 6.8) put(ctx, 'dog', 'brown', W * (-0.1 + 1.2 * ((t - 6.8) / 2.4)), g + 22 * k - Math.abs(Math.sin(t * 12)) * 8 * k); }
    if (t > 9) put(ctx, 'kite', 'purple', W * (0.74 + 0.05 * Math.sin(t * 2)), g - 70 * k - 14 * k * Math.sin(t * 3) + 120 * k * (1 - cl((t - 9) / 1.2)));
  };
}
