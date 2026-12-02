// The take checker: a small learned model over six measurements of the clip. It never sees the picture, so it cannot see who is in it.
export const CLASSES = ['ok', 'dark', 'bright', 'blur', 'shake'];
export const FIX = { dark: 'Too dark. Turn toward the light.', bright: 'Too bright. Point away from the light.', blur: 'Blurry. Tap to focus and hold still.', shake: 'Too shaky. Hold the phone with both hands.' };
export const LIMITS = { dark: 60, bright: 215, blur: 18, shake: 38 };
export const features = m => [m.hi / 255, m.lo / 255, (m.hi - m.lo) / 255, Math.log1p(m.sharpness), Math.log1p(m.motion), Math.log1p(m.sharpness / ((m.hi - m.lo) ** 2 + 25) * 1000)];
export function probs(w, z) { const s = w.map(r => r.reduce((n, v, j) => n + v * z[j], 0)), mx = Math.max(...s), e = s.map(v => Math.exp(v - mx)), t = e.reduce((a, b) => a + b, 0); return e.map(v => v / t); }
export const usable = m => !!m && [m.hi, m.lo, m.sharpness, m.motion].every(v => Number.isFinite(v) && v >= 0);
// A take is refused only when the model is confident. In doubt, the take is kept.
export const SURE = 0.85;
export function learnedReason(m, { mu, sd, w }) { const z = features(m).map((v, j) => (v - mu[j]) / sd[j]).concat(1), p = probs(w, z), k = p.indexOf(Math.max(...p)); return k && p[k] >= SURE ? CLASSES[k] : 'ok'; }
export const thresholdReason = m => m.hi < LIMITS.dark ? 'dark' : m.lo > LIMITS.bright ? 'bright' : m.motion > LIMITS.shake ? 'shake' : m.sharpness < LIMITS.blur ? 'blur' : 'ok';
