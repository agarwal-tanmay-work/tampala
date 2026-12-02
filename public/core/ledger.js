// The coverage ledger. Colour is unlocked here, by counting separate witnesses. Nothing else can paint.
export function latest(claims) { // a later answer by the same witness replaces the earlier one
  const m = new Map();
  for (const c of claims) if (!c.withdrawn) {
    const k = `${c.beat || 'scene'}|${c.subject}|${c.attr}${c.attr === 'before' ? '|' + c.value : ''}`, p = m.get(k);
    if (!p || (c.turn ?? 0) >= (p.turn ?? 0)) m.set(k, c);
  }
  return [...m.values()];
}
// THE PAINT RULE: two separate sure witnesses and nobody against = painted. Disagreement shows both. One = pencil. None = blank.
export function cellState(values) {
  if (!values.length) return 'blank';
  if (values.length > 1) return 'conflict';
  return values[0].firm >= 2 ? 'painted' : 'pencil';
}
export function buildLedger(witnesses) {
  const cells = new Map();
  for (const w of witnesses) {
    if (w.deleted) continue;
    for (const c of latest(w.claims || [])) {
      let { subject, attr, value } = c; const beat = c.beat || 'scene';
      if (attr === 'before') { const pair = [subject, value].sort(); attr = 'order'; value = `${subject} first`; subject = pair.join('>'); }
      const key = `${beat}|${subject}|${attr}`;
      if (!cells.has(key)) cells.set(key, { key, beat, subject, attr, values: new Map(), word: c.word });
      const v = cells.get(key).values; if (!v.has(value)) v.set(value, []);
      if (!v.get(value).some(x => x.id === w.id)) v.get(value).push({ id: w.id, quote: c.quote, hedged: !!c.hedged });
    }
  }
  const out = [];
  for (const c of cells.values()) {
    const values = [...c.values].map(([value, by]) => ({ value, by, firm: by.filter(b => !b.hedged).length })).sort((a, b) => b.by.length - a.by.length || (a.value < b.value ? -1 : 1));
    out.push({ ...c, values, state: cellState(values) });
  }
  return out.sort((a, b) => a.key < b.key ? -1 : 1);
}
export const cell = (ledger, beat, subject, attr) => ledger.find(c => c.beat === beat && c.subject === subject && c.attr === attr);
// What the painter may draw for one beat. Every field carries its own state.
export function sceneOf(ledger, beat = 'scene') {
  const subs = ledger.filter(c => c.beat === beat && c.attr === 'present' && c.values.some(v => v.value === 'yes')).map(c => c.subject);
  return subs.map(s => {
    const f = a => { const c = cell(ledger, beat, s, a); return c ? { state: c.state, value: c.values[0].value, values: c.values } : { state: 'blank', value: null, values: [] }; };
    return { subject: s, word: cell(ledger, beat, s, 'present').word, present: f('present'), colour: f('colour'), place: f('place'), count: f('count'),
      does: ledger.filter(c => c.beat === beat && c.subject === s && c.attr.startsWith('does:')).map(c => ({ action: c.attr.slice(5), state: c.state, value: c.values[0].value, values: c.values })) };
  });
}
export function tally(ledger) { const t = { painted: 0, pencil: 0, conflict: 0 }; for (const c of ledger) t[c.state]++; return t; }
export const witnessesIn = c => [...new Set(c.values.flatMap(v => v.by.map(b => b.id)))];
