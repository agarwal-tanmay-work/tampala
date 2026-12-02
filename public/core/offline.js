// Rule-based reader, used when no model is configured or the daily cap is reached. Always labelled in the UI.
import { clauses, words, subjectOf, colourOf, actionOf, numberOf, placeOf, negated, DONT_KNOW, sentences } from './lexicon.js';
const LIVING = new Set(['person', 'cyclist', 'dog', 'cat', 'bird']), LIVING_ONLY = new Set(['run', 'walk', 'sit', 'stand', 'jump', 'dance', 'sing', 'wave', 'bark', 'carry', 'give', 'throw', 'blow', 'cut', 'laugh', 'clap', 'sleep', 'play']);
const CHASE = /\b(run|runs|ran|running|go|goes|going|chase|chases|chasing|look|looks|looking|looked)\s*$/i;
export function offlineExtract(text, about = null) { // about: the thing a follow-up question was about
  if (DONT_KNOW.test(text)) return [];
  const out = []; let last = about ? { s: about, w: about } : null;
  const add = (subject, attr, value, quote) => out.push({ subject, attr, value: String(value), quote });
  for (const cl of clauses(text)) {
    const ws = words(cl), neg = negated(cl);
    const subs = []; ws.forEach((w, i) => { const s = subjectOf(w); if (s) subs.push({ s, i, w }); });
    if (!subs.length && last && (about || /^(and |then |and then )?(it|they|he|she)\b/i.test(cl))) subs.push({ s: last.s, i: 0, w: last.w });
    if (!subs.length) continue;
    for (const { s, i } of subs) {
      if (neg && new RegExp(`\\b(no|without|any)\\s+(a |an |any )?${ws[i]}`, 'i').test(cl)) add(s, 'present', 'no', cl);
      else if (!neg) add(s, 'present', 'yes', cl);
    }
    last = subs[0];
    if (neg) continue;
    ws.forEach((w, i) => {
      const c = colourOf(w), n = numberOf(w), a = actionOf(w);
      if (c) {
        const after = subs.find(x => x.i > i && x.i - i <= 3), before = [...subs].reverse().find(x => x.i < i);
        const t = after || before || subs[0]; add(t.s, 'colour', c, cl);
      }
      if (n) { const t = subs.find(x => x.i > i && x.i - i <= 2); if (t) add(t.s, 'count', n, cl); }
      if (a) { const pre = [...subs].reverse().filter(x => x.i < i), t = (LIVING_ONLY.has(a) && (pre.find(x => LIVING.has(x.s)) || subs.find(x => LIVING.has(x.s)))) || pre[0] || subs[0]; add(t.s, 'does:' + a, 'yes', cl); }
    });
    const p = placeOf(cl); if (p) add(subs[0].s, 'place', p, cl);
  }
  // two colours for one thing in one clause by one witness are one answer
  const merged = [];
  for (const c of out) { const m = c.attr === 'colour' && merged.find(x => x.attr === 'colour' && x.subject === c.subject && x.quote === c.quote); if (m) { if (!m.value.split('+').includes(c.value)) m.value += '+' + c.value; } else merged.push(c); }
  return [...merged, ...order(text)];
}
function order(text) {
  const out = [];
  for (const s of sentences(text)) {
    const m = s.match(/^(.*?)\b(before|after)\b(.*)$/i); if (!m || CHASE.test(m[1])) continue; // "ran after a ball" is a chase, not an order
    const a = words(m[1]).map(subjectOf).filter(Boolean)[0], b = words(m[3]).map(subjectOf).filter(Boolean)[0];
    if (a && b && a !== b) out.push(m[2].toLowerCase() === 'before' ? { subject: a, attr: 'before', value: b, quote: s } : { subject: b, attr: 'before', value: a, quote: s });
  }
  return out;
}
