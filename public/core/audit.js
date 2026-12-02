// The blind viewer. It sees only the finished picture, never the ledger or the testimony, and says what is in it.
// Code then compares: anything it sees that no witness gave us is something the PAINTER invented, and gets repaired.
import { subjectOf, colourOf, words } from './lexicon.js';
const NEAR = { cyclist: ['bicycle', 'person'], bicycle: ['cyclist'], umbrella: [], cup: ['mug'], box: ['bag'], bag: ['box'], stage: ['banner'] };
const ALIAS = { sphere: 'ball', circle: 'ball', orb: 'ball' };
// the drawn ground line and paper are part of the page, not claims
const PAGE = /\b(line|ground|floor|paper|background|horizon|shadow|text|label|motion|sketch)\b/i;
export function compare(seen, scene, W = 100, H = 100) {
  const here = new Map(scene.filter(s => !s.plain).map(s => [s.subject, s])), out = { matched: [], invented: [], colour: [], unknown: [] };
  for (const s of Array.isArray(seen) ? seen.slice(0, 20) : []) {
    const name = String(s?.thing || '').toLowerCase(); if (!name || PAGE.test(name)) continue;
    const subj = words(name).map(w => ALIAS[w] || subjectOf(w)).find(Boolean), big = Math.max(Number(s.x), Number(s.y)) > 100 ? 10 : 1, x = Number(s.x) / big, y = Number(s.y) / big, at = Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
    if (!subj) { out.unknown.push(name); continue; }
    const it = here.get(subj) || (NEAR[subj] || []).map(k => here.get(k)).find(Boolean);
    if (!it && scene.some(p => p.plain && p.subject === subj)) continue; // it read the word on the tag
    if (!it) { out.invented.push({ thing: name, at }); continue; }
    out.matched.push(it.subject);
    const c = words(String(s.colour || '')).map(colourOf).find(Boolean);
    if (c && !['black', 'white', 'grey'].includes(c) && it.colour.state !== 'painted') out.colour.push({ thing: it.subject, saw: c });
  }
  out.matched = [...new Set(out.matched)]; out.missing = [...here.keys()].filter(k => !out.matched.includes(k)); out.ok = !out.invented.length && !out.colour.length;
  return out;
}
// Repair: whatever was misread becomes just the witness's own word, underlined, so no shape can suggest anything else.
export function repair(scene, report, places) { // places: [{subject, x, y}] in percent
  const fix = new Set(report.colour.map(c => c.thing));
  for (const inv of report.invented) {
    const pool = places.filter(p => !fix.has(p.subject) && !report.matched.includes(p.subject)), all = pool.length ? pool : places;
    const near = inv.at ? [...all].sort((a, b) => Math.hypot(a.x - inv.at.x, a.y - inv.at.y) - Math.hypot(b.x - inv.at.x, b.y - inv.at.y))[0] : pool[0];
    if (near) fix.add(near.subject);
  }
  return { scene: scene.map(s => fix.has(s.subject) ? { ...s, plain: true } : s), fixed: [...fix] };
}
// look(scene) -> list seen, or null when no viewer is available
export async function auditLoop(scene, { look, places, rounds = 2, log = () => {} }) {
  let cur = scene; const history = [];
  for (let r = 1; r <= rounds; r++) {
    const seen = await look(cur); if (!seen) { log('AUDIT not run: no viewer available'); return { scene: cur, checked: false, history }; }
    const rep = compare(seen, cur); history.push(rep);
    log(`AUDIT ${r}: a viewer who knows nothing saw ${rep.matched.length} of ${cur.filter(s => !s.plain).length} things${rep.ok ? ', and nothing extra' : ''}`);
    if (rep.ok) return { scene: cur, checked: true, clean: true, history };
    for (const i of rep.invented) log(`  it saw “${i.thing}”, which nobody said`); for (const c of rep.colour) log(`  it saw ${c.saw} on ${c.thing}, which nobody agreed`);
    if (r === rounds) break;
    const fix = repair(cur, rep, places(cur)); if (!fix.fixed.length) break;
    cur = fix.scene; log(`  REPAIR: replaced the drawing of ${fix.fixed.join(', ')} with the witness's word`);
  }
  return { scene: cur, checked: true, clean: false, history };
}
