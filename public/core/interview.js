import { latest } from './ledger.js';
import { leadingGate } from './gates.js';
import { expected } from './learn.js';
export const OPEN = 'Tell me everything you remember, in your own words. Leave out what you are not sure you saw.';
export const openFor = (i, n) => n > 1 ? `Think back to part ${i} of ${n}. Tell me everything you remember, in your own words.` : OPEN;
const ASKABLE = ['colour', 'place', 'does'];
const has = (c, a) => a === 'does' ? c.attr.startsWith('does:') : c.attr === a;
// Score each thing THIS witness mentioned by how many unresolved details an answer could settle.
// With a learner, the score is the expected value of the answer; without one, a plain count.
export function rankFollowUps(witness, ledger, beat, asked = [], learn = null) {
  const mine = latest(witness.claims || []).filter(c => (c.beat || 'scene') === beat);
  const subs = [...new Set(mine.filter(c => c.attr === 'present' && c.value === 'yes').map(c => c.subject))].filter(s => !asked.includes(s));
  return subs.map(s => {
    let gain = 0; const missing = [];
    for (const a of ASKABLE) {
      if (mine.some(c => c.subject === s && has(c, a))) continue;
      const cs = ledger.filter(c => c.beat === beat && c.subject === s && has(c, a));
      missing.push(a);
      if (learn) gain += expected(a, cs.map(c => c.state), learn);
      else gain += cs.length ? cs.reduce((n, c) => n + (c.state === 'pencil' ? 2 : c.state === 'conflict' ? 1 : 0), 0) : 1;
    }
    return { subject: s, word: mine.find(c => c.subject === s)?.word || s, missing, gain };
  }).filter(x => x.gain > 0).sort((a, b) => b.gain - a.gain || (a.subject < b.subject ? -1 : 1));
}
export const template = word => `You mentioned “${word}”. What else do you remember about it? How it looked, where it was, what happened. “I don't know” is a good answer.`;
// Returns the next question. A model's phrasing is used only if it passes the gate; otherwise the template is.
export function nextQuestion(witness, ledger, beat, { asked = [], max = 3, proposal = null, learn = null } = {}) {
  if (asked.length >= max) return { done: true };
  const top = rankFollowUps(witness, ledger, beat, asked, learn)[0];
  if (!top) return { done: true };
  const said = (witness.turns || []).map(t => t.answer), log = [];
  if (proposal) {
    const g = leadingGate(proposal, said);
    if (g.ok) return { subject: top.subject, word: top.word, missing: top.missing, question: proposal, gain: top.gain, log };
    log.push({ refused: proposal, reason: g.reason });
  }
  return { subject: top.subject, word: top.word, missing: top.missing, question: template(top.word), gain: top.gain, log };
}
