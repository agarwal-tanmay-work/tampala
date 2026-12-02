// Staged scene with a known answer. The testimonies are SIMULATED: we wrote them, mistakes included.
import { read as read0 } from '../lib/handler.js'; import * as model from '../lib/model.js';
// counts which engine really answered; a rate-limited call falls back to rules and is counted as rules
const used = {}, read = async t => { if (model.enabled && process.env.EVAL_DELAY) await new Promise(r => setTimeout(r, +process.env.EVAL_DELAY)); const r = await read0(t), e = r.engine === 'model' ? 'model ' + model.last() : r.engine; used[e] = (used[e] || 0) + 1; return r; };
import { buildLedger } from '../public/core/ledger.js'; import { grade } from '../public/ui/scene.js';
const W = [
  'There was a person with a yellow umbrella on the left. A red bicycle passed. A brown dog was running. There was a bench in the middle. The bicycle came before the dog.',
  'Someone was holding an orange umbrella. A red bicycle passed. A black dog ran by. There was a tree on the right.',
  'A person with a yellow umbrella. A blue bicycle passed. The dog was brown. There was a cat near the bench.',
  'I saw a green tree on the right. A dog was running, I think it was white. A purple kite flew. There was a red bicycle.',
  'A person was standing on the left. There was a blue ball. A pink kite on the right. The dog came after the bicycle. There was a balloon.',
  'A yellow umbrella on the left. A red bicycle. A purple kite on the right. The kite came before the dog. There was a bench on the left.',
];
const C = []; for (const [i, t] of W.entries()) C.push({ id: 'w' + i, text: t, claims: (await read(t)).kept });
const crews = []; for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) for (let c = b + 1; c < 6; c++) crews.push([C[a], C[b], C[c]]);
const total = { tampala: [0, 0, 0], everyone: [0, 0, 0], model: [0, 0, 0] }; let ran = 0;
const add = (k, g) => [g.right, g.wrong, g.invented].forEach((x, i) => { total[k][i] += x.length; });
const forced = L => L.flatMap(c => c.values.map(v => ({ ...c, state: 'painted', values: [v] })));
for (const crew of crews) {
  const L = buildLedger(crew); add('tampala', grade(L)); add('everyone', grade(forced(L)));
  if (!model.enabled) continue; // the same model asked directly, with no harness
  if (process.env.EVAL_DELAY) await new Promise(r => setTimeout(r, +process.env.EVAL_DELAY));
  const j = await model.ask('Reconstruct the scene for a video from these memories. Return JSON {"claims":[{"subject","attr","value"}]} where attr is present (yes/no), colour, place (left/middle/right), count, does:<verb>, or before (value = the later subject). List every detail needed to draw the full scene.', crew.map((w, i) => `Witness ${i + 1}: ${w.text}`).join('\n'));
  if (!Array.isArray(j?.claims)) continue;
  ran++;
  const cl = j.claims.filter(c => c && typeof c.subject === 'string' && typeof c.attr === 'string').map(c => ({ ...c, subject: c.subject.toLowerCase(), value: String(c.value).toLowerCase(), quote: '' }));
  add('model', grade(forced(buildLedger([{ id: 'm', claims: cl }]))));
}
console.log(`SIMULATED testimonies (6, with planted mistakes), every crew of 3: ${crews.length} crews. Every read passes the same code checks.`);
const row = (n, t) => console.log(`${n.padEnd(34)} right ${t[0]}  wrong ${t[1]}  invented ${t[2]}  wrong-or-invented ${(100 * (t[1] + t[2]) / Math.max(1, t[0] + t[1] + t[2])).toFixed(1)}%`);
row('Tampala, painted details only', total.tampala); row('Believe every witness', total.everyone);
if (ran) row(`Same model asked directly (${ran})`, total.model); else console.log('Same model asked directly: NOT RUN');
console.log('reads answered by:', JSON.stringify(used));
