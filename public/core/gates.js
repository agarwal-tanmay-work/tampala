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
// Full check of one proposed claim against the witness's own words. Returns a cleaned claim or a refusal.
const PW = [...SUBJECT].filter(x => x[1] === 'person').map(x => x[0]).join('|');
const SELF = new RegExp(`\\b(?:(?:i am|i'm) an? (?:[a-z-]+ ){0,3}?(?:${PW})\\b|as an? (?:[a-z-]+ ){0,3}?(?:${PW})(?=,))`, 'gi');
export function verifyClaim(c, texts) {
  const no = reason => ({ ok: false, reason, claim: c });
  const { subject, attr, quote } = c || {}; let { value } = c || {};
  if (typeof subject !== 'string' || typeof attr !== 'string' || typeof quote !== 'string') return no('malformed');
  const src = quoteIn(quote, texts);
  if (!src) return no('quote is not in this witness’s own words');
  if (!checkUse(src).ok) return no('accusation');
  if (markersIn(`${subject} ${value}`).length) return no('personal trait: never recorded');
  const qw = words(quote), sw = words(src), all = texts.flatMap(words);
  const subj = subject.toLowerCase().trim(), known = SUBJECTS.includes(subj);
  if (attr === 'before') {
    const other = String(value).toLowerCase(), has = k => sw.some(w => subjectOf(w) === k || singular(w) === k);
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
