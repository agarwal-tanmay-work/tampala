// NOT USED IN THE PRODUCT. On real photos it was worse than the hand-set rule (see README), so it was not shipped.
// Trains a take checker: softmax regression, 5 classes, 6 measurements. Data is synthetic frames made here; no people, no personal data.
// node ml/train-takes.mjs  -> writes ml/take-weights.js and prints held-out results
import fs from 'node:fs';
import { measure } from '../public/ui/camera.js';
import { CLASSES, features, probs, learnedReason, thresholdReason } from './takes.js';
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, U = (a, b) => a + rnd() * (b - a);
const W = 160, H = 90;
// three scene makers. The third (stripes and gradients) is never used in training.
function noise(cell) { const gw = Math.ceil(W / cell) + 2, gh = Math.ceil((H + 40) / cell) + 2, g = Array.from({ length: gw * gh }, rnd); return (x, y) => { const fx = x / cell, fy = y / cell, i = Math.max(0, Math.min(gw - 2, Math.floor(fx))), j = Math.max(0, Math.min(gh - 2, Math.floor(fy))), u = fx - i, v = fy - j, a = g[j * gw + i], b = g[j * gw + i + 1], c = g[(j + 1) * gw + i], d = g[(j + 1) * gw + i + 1]; return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v; }; }
const MAKERS = {
  texture() { const a = noise(U(3, 8)), b = noise(U(14, 40)); return (x, y) => 0.25 + 0.5 * (0.45 * a(x, y) + 0.55 * b(x, y)); },
  shapes() { const r = Array.from({ length: 14 }, () => [U(0, W), U(0, H), U(8, 46), U(8, 40), U(0.1, 0.9)]), bg = U(0.3, 0.6), n = noise(5); return (x, y) => { let v = bg; for (const [cx, cy, w, h, c] of r) if (Math.abs(x - cx) < w / 2 && Math.abs(y - cy) < h / 2) v = c; return v * 0.92 + n(x, y) * 0.08; }; },
  stripes() { const p = U(7, 22), t = U(0, 3.14), k = U(0.12, 0.4), n = noise(4); return (x, y) => 0.45 + k * Math.sign(Math.sin((x * Math.cos(t) + y * Math.sin(t)) / p * 6.28)) * 0.6 + 0.2 * (x / W - 0.5) + n(x, y) * 0.06; },
};
function blur(f, r) { const out = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, n = 0; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const X = Math.min(W - 1, Math.max(0, x + dx)), Y = Math.min(H - 1, Math.max(0, y + dy)); s += f[Y * W + X]; n++; } out[y * W + x] = s / n; } return out; }
export function clip(maker, cls) {
  const s = MAKERS[maker](), gain = cls === 'dark' ? U(0.04, 0.17) : U(0.75, 1.1), lift = cls === 'bright' ? U(0.88, 1.0) : 0, r = cls === 'blur' ? Math.round(U(4, 7)) : 0, hand = cls === 'shake' ? U(9, 24) : U(0, 2.2), frames = [];
  let px = 0, py = 0;
  for (let k = 0; k < 4; k++) {
    px += U(-hand, hand); py += U(-hand, hand) * 0.6; if (cls === 'shake') px += Math.sign(U(-1, 1)) * hand;
    let f = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) f[y * W + x] = s(((x + px) % W + W) % W, Math.max(0, Math.min(H + 30, y + py)));
    if (r) f = blur(f, r);
    const data = new Uint8ClampedArray(W * H * 4); for (let i = 0; i < f.length; i++) { const v = (lift + f[i] * gain * (1 - lift)) * 255 + U(-2, 2); data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = v; data[i * 4 + 3] = 255; } frames.push({ data, width: W, height: H });
  }
  return measure(frames);
}
const make = (makers, n) => Array.from({ length: n }, (_, i) => { const c = i % CLASSES.length; return { m: clip(makers[Math.floor(i / CLASSES.length) % makers.length], CLASSES[c]), y: c }; });
const train = make(['texture', 'shapes'], 1500), held = make(['texture', 'shapes'], 400), shifted = make(['stripes'], 400);
const X = train.map(d => features(d.m)), D = X[0].length, K = CLASSES.length, mu = Array(D).fill(0), sd = Array(D).fill(0);
for (const x of X) x.forEach((v, j) => { mu[j] += v / X.length; }); for (const x of X) x.forEach((v, j) => { sd[j] += (v - mu[j]) ** 2 / X.length; }); sd.forEach((v, j) => { sd[j] = Math.sqrt(v) || 1; });
const w = Array.from({ length: K }, () => Array(D + 1).fill(0));
for (let ep = 0; ep < 900; ep++) { const G = w.map(r => r.map(() => 0)); for (const [i, x] of X.entries()) { const z = x.map((v, j) => (v - mu[j]) / sd[j]).concat(1), p = probs(w, z); for (let k = 0; k < K; k++) for (let j = 0; j <= D; j++) G[k][j] += (p[k] - (k === train[i].y)) * z[j] / X.length; } for (let k = 0; k < K; k++) for (let j = 0; j <= D; j++) w[k][j] -= 0.6 * (G[k][j] + 0.0008 * w[k][j]); }
const R = v => +v.toFixed(4); fs.writeFileSync(new URL('./take-weights.js', import.meta.url), `// Written by ml/train-takes.mjs. Do not edit.\nexport default ${JSON.stringify({ mu: mu.map(R), sd: sd.map(R), w: w.map(r => r.map(R)) })};\n`);
const model = { mu, sd, w };
const score = (set, f) => { let right = 0, okKept = 0, okN = 0, badCaught = 0, badN = 0; for (const d of set) { const g = f(d.m), t = CLASSES[d.y]; if (g === t) right++; if (t === 'ok') { okN++; if (g === 'ok') okKept++; } else { badN++; if (g !== 'ok') badCaught++; } } return `right reason ${(100 * right / set.length).toFixed(1)}%, good takes kept ${okKept}/${okN}, bad takes caught ${badCaught}/${badN}`; };
console.log(`trained on ${train.length} synthetic clips`);
for (const [n, s] of [['held out, same kinds of scene', held], ['held out, a kind never trained on', shifted]]) { console.log(n + ` (${s.length})`); console.log('   hand-set thresholds:', score(s, thresholdReason)); console.log('   learned:            ', score(s, m => learnedReason(m, model))); }
