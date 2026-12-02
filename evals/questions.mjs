// SIMULATED interviews. Does learning which questions get answered paint more of the scene in the same number of questions?
import { buildLedger } from '../public/core/ledger.js'; import { rankFollowUps } from '../public/core/interview.js'; import { fresh, update } from '../public/core/learn.js';
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
const THINGS = ['umbrella', 'dog', 'bicycle', 'bench', 'tree', 'kite', 'ball', 'car', 'lamp', 'cake'], COL = ['red', 'blue', 'green', 'yellow', 'brown'], PL = ['left', 'middle', 'right'], ACT = ['run', 'fly', 'roll', 'pass', 'fall'];
// hidden from the interviewer: how often people can answer each kind. Two different worlds.
const WORLDS = { 'people recall colour, rarely place': { colour: 0.7, place: 0.15, does: 0.35 }, 'people recall place, rarely colour': { colour: 0.15, place: 0.7, does: 0.35 }, 'all kinds alike': { colour: 0.4, place: 0.4, does: 0.4 } };
const ERR = 0.1, N = 400, CREW = 5, ASK = 3;
function run(policy, RECALL) {
  let learn = fresh(), painted = 0, wrong = 0;
  for (let w = 0; w < N; w++) {
    if (w % 20 === 0) learn = fresh(); // a room learns only from itself
    const truth = Object.fromEntries(THINGS.map(t => [t, { colour: pick(COL), place: pick(PL), does: pick(ACT) }])), crew = [];
    const val = (t, a) => rnd() < ERR ? pick(a === 'colour' ? COL : a === 'place' ? PL : ACT) : truth[t][a];
    const claim = (t, a) => a === 'present' ? { subject: t, attr: 'present', value: 'yes' } : a === 'does' ? { subject: t, attr: 'does:' + val(t, 'does'), value: 'yes' } : { subject: t, attr: a, value: val(t, a) };
    for (let i = 0; i < CREW; i++) {
      const me = { id: 'w' + i, claims: [], turns: [] }; crew.push(me);
      for (const t of THINGS) if (rnd() < 0.6) { me.claims.push({ ...claim(t, 'present'), quote: t, word: t, turn: 0 }); for (const a of ['colour', 'place', 'does']) if (rnd() < RECALL[a] * 0.35) me.claims.push({ ...claim(t, a), quote: t, word: t, turn: 0 }); }
      const asked = [];
      for (let q = 0; q < ASK; q++) {
        const L = buildLedger(crew); let opts = rankFollowUps(me, L, 'scene', asked, policy === 'learned' ? learn : null); if (!opts.length) break;
        if (policy === 'random') opts = [pick(opts)]; else if (policy === 'first said') opts = [opts.reduce((a, b) => me.claims.findIndex(c => c.subject === a.subject) < me.claims.findIndex(c => c.subject === b.subject) ? a : b)];
        const top = opts[0]; asked.push(top.subject); const answered = []; let agreed = 0, disagreed = 0;
        for (const a of top.missing) if (rnd() < RECALL[a]) { const c = { ...claim(top.subject, a), quote: top.subject, word: top.subject, turn: q + 1 }; me.claims.push(c); answered.push(a); const cell = L.find(x => x.subject === top.subject && x.attr === c.attr); if (cell && a !== 'does') cell.values[0].value === c.value ? agreed++ : disagreed++; }
        learn = update(learn, { missing: top.missing, answered, agreed, disagreed });
      }
    }
    for (const c of buildLedger(crew)) if (c.state === 'painted' && c.attr !== 'present') { const t = truth[c.subject], ok = c.attr.startsWith('does:') ? t.does === c.attr.slice(5) : t[c.attr] === c.values[0].value; ok ? painted++ : wrong++; }
  }
  return { painted: painted / N, wrong: wrong / N };
}
console.log(`SIMULATED: ${N} scenes, ${CREW} witnesses, ${ASK} follow-ups each, 10% of answers wrong. Painted details per scene beyond "it was there".`);
for (const [w, R] of Object.entries(WORLDS)) { console.log(w); for (const p of ['random', 'first said', 'counting rule', 'learned']) { seed = 7; const r = run(p, R); console.log(`   ${p.padEnd(14)} right ${r.painted.toFixed(2)}  wrong ${r.wrong.toFixed(2)}`); } }
