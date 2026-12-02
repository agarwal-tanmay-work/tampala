import { SUBJECT, words, stem, subjectOf, colourOf, actionOf, numberOf, placeOf, singular, sentences, negated, HEDGE, SUBJECTS, COLOURS, ACTIONS } from './lexicon.js';
import { markersIn, checkUse } from './safety.js';

// 1. LEADING-QUESTION GATE -------------------------------------------------
// A follow-up may only contain neutral question words and words THIS witness already used.
const NEUTRAL = new Set((`a an the this that it its they them and or if so of in on at to for with about from by as is was were be been are do does did have has had can could would
 you your yours me my i we what where when which how why anything anyone any else more other tell describe remember recall mention mentioned said say word words
 look looked like colour color place part moment scene start middle end first next then before after happen happened order came come know don't not sure fine good answer
 please there one thing things detail details okay ok just think back mind picture much many number count doing see saw notice noticed kind hear heard`).split(/\s+/).map(stem));
export function leadingGate(question, transcript) {
  const said = new Set(transcript.flatMap(t => words(t)).map(stem));
  const bad = [...new Set(words(question).filter(w => !NEUTRAL.has(stem(w)) && !said.has(stem(w))))];
  return bad.length ? { ok: false, bad, reason: `names ${bad.map(b => `“${b}”`).join(', ')}, which this witness never said` } : { ok: true, bad: [] };
}

// 2. QUOTE CHECK -----------------------------------------------------------
const norm = t => words(t).join(' ');
export function quoteIn(quote, texts) {
  const q = norm(quote);
  if (!q) return null;
  for (const t of texts) for (const s of sentences(t)) if ((' ' + norm(s) + ' ').includes(' ' + q + ' ')) return s;
  return null;
}
// Which thing a colour word belongs to: the next thing named within three words ("a yellow umbrella"), else the last one named ("the umbrella was yellow").
function owner(ws, i, self) {
  const name = w => subjectOf(w) || (singular(w) === self ? self : null);
  for (let j = i + 1; j < ws.length && j - i <= 3; j++) if (name(ws[j])) return name(ws[j]);
  for (let j = i - 1; j >= 0; j--) if (name(ws[j])) return name(ws[j]);
  for (let j = i + 4; j < ws.length; j++) if (name(ws[j])) return name(ws[j]);
  return self; // "it was yellow"
}
// Full check of one proposed claim against the witness's own words. Returns a cleaned claim or a refusal.
const PW = [...SUBJECT].filter(x => x[1] === 'person').map(x => x[0]).join('|');
const SELF = new RegExp(`\\b(?:(?:i am|i'm) an? (?:[a-z0-9-]+ ){0,3}?(?:${PW})\\b|as an? (?:[a-z0-9-]+ ){0,3}?(?:${PW})(?=,))`, 'gi');
export function verifyClaim(c, texts) {
  const no = reason => ({ ok: false, reason, claim: c });
  const { subject, attr, quote } = c || {}; let { value } = c || {};
  if (typeof subject !== 'string' || typeof attr !== 'string' || typeof quote !== 'string') return no('malformed');
  const src = quoteIn(quote, texts);
  if (!src) return no('quote is not in this witness’s own words');
  if (!checkUse(src).ok) return no('accusation');
  if (markersIn(`${subject} ${value}`).length) return no('personal trait: never recorded');
  const qw = words(quote), sw = words(src), all = texts.flatMap(words);
  const subj = subjectOf(subject.toLowerCase().trim()) || subject.toLowerCase().trim(), known = SUBJECTS.includes(subj);
  if (attr === 'before') {
    const other = subjectOf(String(value).toLowerCase()) || String(value).toLowerCase(), has = k => sw.some(w => subjectOf(w) === k || singular(w) === k);
    if (!has(subj) || !has(other) || subj === other) return no('order names something not in the quote');
    if (!/\b(before|after|then|first|next|later|followed)\b/i.test(src)) return no('no order word in the quote');
    if (/\b(run|runs|ran|running|chas\w+) after\b/i.test(src) && !/\b(before|first|next|later|followed)\b/i.test(src)) return no('a chase is not an order');
    return { ok: true, claim: { subject: subj, attr, value: other, quote, hedged: HEDGE.test(src), word: subj } };
  }
  const word = all.find(w => known ? subjectOf(w) === subj : singular(w) === subj || w === subj);
  if (!word) return no('subject was never said');
  // "I am a man" or "as a woman, I saw…" describes the witness, not the scene
  if (subj === 'person' && !words(src.replace(/’/g, "'").replace(SELF, '')).some(w => subjectOf(w) === 'person')) return no('the witness is describing themselves');
  const neg = negated(src);
  value = String(value ?? '').toLowerCase().trim();
  if (attr === 'present') {
    if (value === 'no' ? !neg : value !== 'yes') return no('bad presence');
    if (value === 'yes' && new RegExp(`\\b(no|without|any)\\s+(a |an |any )?${word}`, 'i').test(src)) return no('quote denies it');
  } else if (attr === 'colour') {
    const vs = value.split('+');
    if (!vs.every(v => COLOURS.includes(v) && qw.some(w => colourOf(w) === v))) return no('colour is not in the quote');
    if (neg) return no('negated in the quote');
    if (!vs.every(v => qw.some((w, i) => colourOf(w) === v && owner(qw, i, subj) === subj))) return no('the colour belongs to something else in the quote');
    value = vs.sort().join('+');
  } else if (attr === 'place') {
    if (placeOf(src) !== value && placeOf(quote) !== value) return no('place is not in the quote');
    if (neg) return no('negated in the quote');
  } else if (attr === 'count') {
    if (!qw.some(w => String(numberOf(w)) === value)) return no('number is not in the quote');
  } else if (attr.startsWith('does:')) {
    const a = attr.slice(5);
    if (!ACTIONS.includes(a) || !sw.some(w => actionOf(w) === a)) return no('action is not in the quote');
    if (value === 'yes' ? neg : value === 'no' ? !neg : true) return no('action and quote disagree');
  } else return no('unknown attribute');
  return { ok: true, claim: { subject: subj, attr, value, quote, hedged: HEDGE.test(src), word } };
}
// Repairs the shapes models return by mistake, such as attr "colour=yellow" value "yes". The result still has to pass every check.
export function tidy(c) {
  if (!c || typeof c !== 'object') return c;
  let { attr, value } = c; if (typeof attr !== 'string') return c;
  const m = attr.match(/^(?:attr=)?([a-z:]+)=(.+)$/i); if (m) { attr = m[1]; value = m[2]; }
  if (attr === 'attr') { attr = 'present'; value = 'yes'; }
  if (attr === 'color') attr = 'colour';
  return { ...c, attr, value: value === true ? 'yes' : value === false ? 'no' : value };
}
// The reader is not told who the witness says they are: self-introductions are dropped, scene words and doubts are kept.
const WHO = /^\W*(i am|i'm|i’m|im|my name is|my name's|i come from|i belong to|i use|as an?)\b/i;
export const blind = text => { const kept = sentences(text).map(s => s.replace(/^\W*(?:i am|i'm|i’m|im) (?:an? |from )[^,.]{1,40}? and /i, m => HEDGE.test(m) || words(m).some(w => subjectOf(w) && subjectOf(w) !== 'person') ? m : '')).map(s => s.replace(/^\W*(?:speaking )?as an? [^,.]{1,40},\s*/i, '')).filter(s => !(WHO.test(s) && words(s).length <= 8 && !words(s).some(w => subjectOf(w) && subjectOf(w) !== 'person'))); return kept.join(' ') || text; };
export function verifyAll(list, texts) {
  const kept = [], refused = [], seen = new Set();
  for (const c of Array.isArray(list) ? list.slice(0, 60) : []) {
    const r = verifyClaim(c, texts);
    if (!r.ok) { refused.push({ reason: r.reason, claim: c }); continue; }
    const k = `${r.claim.subject}|${r.claim.attr}|${r.claim.value}`;
    if (!seen.has(k)) { seen.add(k); kept.push(r.claim); }
  }
  // anything described is also present, with the same quote
  for (const c of [...kept]) if (c.attr !== 'present' && c.attr !== 'before' && c.value !== 'no' && !kept.some(k => k.subject === c.subject && k.attr === 'present'))
    kept.push({ subject: c.subject, attr: 'present', value: 'yes', quote: c.quote, hedged: c.hedged, word: c.word });
  return { kept, refused };
}
