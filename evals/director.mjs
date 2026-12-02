// SIMULATED phones. Tests the director's reassign loop against the same shot list handed out once.
import { tick, submit } from '../public/core/director.js';
let seed = 42; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const RUNS = 500, SHOTS = 6, PHONES = 5, WINDOW = 150000, P = { ignore: 0.3, leave: 0.05, bad: 0.3 };
function run(directed) {
  const room = { phones: {}, shots: Array.from({ length: SHOTS }, (_, i) => ({ id: 's' + i, title: 's' + i, status: 'open', beatState: 'upcoming' })) };
  for (let i = 0; i < PHONES; i++) room.phones['p' + i] = { id: 'p' + i, tag: i, consent: true, canFilm: true, seen: 0, joined: i };
  let got = 0;
  for (const [i, s] of room.shots.entries()) {
    const t0 = i * WINDOW; s.beatState = 'live';
    if (!directed) { const p = room.phones['p' + (i % PHONES)]; if (!p.left && rnd() < P.leave) p.left = true; if (!p.left && rnd() >= P.ignore && rnd() >= P.bad) got++; continue; }
    const willDo = {};
    for (let t = t0; t < t0 + WINDOW && s.status !== 'filmed'; t += 5000) {
      for (const p of Object.values(room.phones)) if (!p.left) p.seen = t;
      tick(room, t);
      if (s.status !== 'assigned') continue;
      const p = room.phones[s.phone];
      if (!(p.id in willDo)) { if (rnd() < P.leave) p.left = true; willDo[p.id] = !p.left && rnd() >= P.ignore; }
      if (willDo[p.id] && t - (s.expires - 45000) >= 10000) submit(room, s.id, p.id, { ok: rnd() >= P.bad, reason: 'x' }, t);
    }
    if (s.status === 'filmed') got++;
    s.beatState = 'over'; tick(room, t0 + WINDOW);
  }
  return got;
}
const rate = d => { let n = 0; for (let i = 0; i < RUNS; i++) n += run(d); return (n / (RUNS * SHOTS) * 100).toFixed(1); };
console.log(`SIMULATED: ${RUNS} events, ${SHOTS} shots, ${PHONES} phones. A phone ignores a shot 30%, leaves 5%, and a take is unusable 30% of the time. Each moment lasts 150 s.`);
console.log(`Fixed shot list, one try each: ${rate(false)}% of shots filmed`);
console.log(`Tampala director:              ${rate(true)}% of shots filmed`);
