// Online learning for the interviewer: Beta posteriors per KIND of detail, never per person.
// "How often does asking about a place get an answer?" is learned; who answers well is never recorded.
export const ATTRS = ['colour', 'place', 'does'];
export const fresh = () => ({ ask: Object.fromEntries(ATTRS.map(a => [a, [1, 1]])), agree: [2, 1] });
export const mean = ([a, b]) => a / (a + b);
// After a follow-up: for each kind that was still missing, was it answered? Did it match what others said?
export function update(learn, { missing, answered, agreed = 0, disagreed = 0 }) {
  const L = { ask: Object.fromEntries(ATTRS.map(a => [a, [...learn.ask[a]]])), agree: [...learn.agree] };
  for (const a of missing) if (L.ask[a]) L.ask[a][answered.includes(a) ? 0 : 1]++;
  L.agree[0] += agreed; L.agree[1] += disagreed;
  return L;
}
// What one answer is worth to the film, given the state of that cell now.
export function worth(state, learn) {
  const p = mean(learn.agree);
  return state === 'pencil' ? p + (1 - p) * 0.3 : state === 'blank' ? 0.35 : state === 'conflict' ? 0.1 : 0;
}
export const expected = (attr, states, learn) => mean(learn.ask[attr]) * (states.length ? states.reduce((n, s) => n + worth(s, learn), 0) : worth('blank', learn));
