import test from 'node:test'; import assert from 'node:assert/strict';
import { leadingGate, verifyClaim, verifyAll, tidy, blind } from '../public/core/gates.js';
import { offlineExtract } from '../public/core/offline.js';
import { buildLedger, cell } from '../public/core/ledger.js';
import { nextQuestion, template, rankFollowUps } from '../public/core/interview.js';
import { tick, submit, measureReason, decide } from '../public/core/director.js';
import { compare, repair, auditLoop } from '../public/core/audit.js';
import { sceneOf } from '../public/core/ledger.js';
import { fresh, update, mean, expected } from '../public/core/learn.js';
import { checkUse } from '../public/core/safety.js';
const read = (id, t, beat = 'scene') => ({ id, claims: verifyAll(offlineExtract(t), [t]).kept.map(c => ({ ...c, beat, turn: 0 })), turns: [{ answer: t }] });

test('gate: refuses anything the witness never said', () => {
  const said = ['I saw a dog near a bench.'];
  for (const q of ['Was the umbrella red?', 'What colour was the car?', 'Did the dog bark?', 'Who took the bag?', 'Was the dog brown?', 'What did the man do?'])
    assert.equal(leadingGate(q, said).ok, false, q);
  for (const q of ['What colour was the dog?', 'Where was the bench?', 'What else do you remember?', template('dog')]) assert.equal(leadingGate(q, said).ok, true, q);
});
test('gate: one witness cannot unlock words for another', () => {
  assert.equal(leadingGate('Where was the kite?', ['a kite flew']).ok, true);
  assert.equal(leadingGate('Where was the kite?', ['a dog ran']).ok, false);
});
test('quote check: invented, altered, mis-valued, negated', () => {
  const t = ['There was a yellow umbrella. The dog was not brown.'];
  assert.equal(verifyClaim({ subject: 'umbrella', attr: 'colour', value: 'yellow', quote: 'a yellow umbrella' }, t).ok, true);
  assert.equal(verifyClaim({ subject: 'umbrella', attr: 'colour', value: 'red', quote: 'a yellow umbrella' }, t).ok, false);
  assert.equal(verifyClaim({ subject: 'umbrella', attr: 'colour', value: 'red', quote: 'a red umbrella' }, t).ok, false);
  assert.equal(verifyClaim({ subject: 'kite', attr: 'present', value: 'yes', quote: 'a yellow umbrella' }, t).ok, false);
  assert.equal(verifyClaim({ subject: 'dog', attr: 'colour', value: 'brown', quote: 'brown' }, t).ok, false, 'a clipped quote cannot drop the "not"');
});
test('quote check: personal traits are never recorded', () => {
  assert.equal(verifyClaim({ subject: 'person', attr: 'colour', value: 'elderly', quote: 'an elderly man' }, ['an elderly man']).ok, false);
});
test('paint rule', () => {
  const L = (...t) => cell(buildLedger(t.map((x, i) => read('w' + i, x))), 'scene', 'bicycle', 'colour')?.state;
  assert.equal(L('A red bicycle went past.'), 'pencil');
  assert.equal(L('A red bicycle went past.', 'The bicycle was red.'), 'painted');
  assert.equal(L('A red bicycle.', 'The bicycle was red.', 'A blue bicycle.'), 'conflict');
  assert.equal(L('A red bicycle.', 'I think the bicycle was red.'), 'pencil', 'a hedge is not a second sure witness');
  assert.equal(L('A bicycle.'), undefined);
});
test('repeating is still one witness; withdraw and delete remove support', () => {
  const w = read('a', 'A red bicycle. The bicycle was red.'), v = read('b', 'A red bicycle.');
  const st = (...x) => cell(buildLedger(x), 'scene', 'bicycle', 'colour').state;
  assert.equal(st(w), 'pencil'); assert.equal(st(w, v), 'painted');
  v.claims.forEach(c => c.withdrawn = true); assert.equal(st(w, v), 'pencil');
  v.claims.forEach(c => c.withdrawn = false); v.deleted = true; assert.equal(st(w, v), 'pencil');
});
test('a correction by the same witness replaces the earlier answer', () => {
  const w = read('a', 'A red bicycle.'); w.claims.push(...verifyAll(offlineExtract('The bicycle was blue.'), ['The bicycle was blue.']).kept.map(c => ({ ...c, beat: 'scene', turn: 1 })));
  assert.equal(cell(buildLedger([w]), 'scene', 'bicycle', 'colour').values[0].value, 'blue');
});
test('order works the same way', () => {
  const s = (a, b) => cell(buildLedger([read('a', a), read('b', b)]), 'scene', 'bicycle>dog', 'order').state;
  assert.equal(s('The bicycle came before the dog.', 'The dog came after the bicycle.'), 'painted');
  assert.equal(s('The bicycle came before the dog.', 'The dog came before the bicycle.'), 'conflict');
});
test('interview: a leading proposal is refused, logged and replaced', () => {
  const w = read('a', 'I saw a dog.'), L = buildLedger([w, read('b', 'A brown dog on the left.')]);
  const q = nextQuestion(w, L, 'scene', { proposal: 'Was the dog brown?' });
  assert.equal(q.log.length, 1); assert.equal(q.question, template('dog')); assert.ok(q.gain >= 2);
  assert.equal(rankFollowUps(w, L, 'scene')[0].subject, 'dog');
});
test('director: expiry, reassign, at most two retakes', () => {
  const ph = (id, j) => ({ id, tag: id, consent: true, canFilm: true, seen: 0, joined: j });
  const r = { phones: { a: ph('a', 0), b: ph('b', 1) }, shots: [{ id: 's', title: 't', status: 'open', beatState: 'live' }] };
  tick(r, 0); assert.equal(r.shots[0].phone, 'a');
  r.phones.b.seen = 46000; tick(r, 46000); assert.equal(r.shots[0].phone, 'b');
  for (let i = 0; i < 2; i++) assert.equal(submit(r, 's', 'b', { ok: false, reason: 'dark' }, 46000).reason, 'dark');
  assert.equal(submit(r, 's', 'b', { ok: false, reason: 'dark' }, 46000).gone, true);
  assert.equal(r.shots[0].status, 'open');
});
test('director: never assigns a phone that stopped or did not consent', () => {
  const r = { phones: { a: { id: 'a', consent: false, canFilm: true, seen: 0, joined: 0 }, b: { id: 'b', consent: true, stopped: true, canFilm: true, seen: 0, joined: 0 } }, shots: [{ id: 's', title: 't', status: 'open', beatState: 'live' }] };
  tick(r, 0); assert.equal(r.shots[0].status, 'open');
});
test('one action per gap; one reason per rejection', () => {
  const d = (s, w, n) => decide(s, { witnesses: w, support: n }).action;
  assert.equal(d({ status: 'open', beatState: 'live' }, [], 0), 'FILM');
  assert.equal(d({ status: 'missed', beatState: 'over' }, [{ done: false }], 0), 'REMEMBER');
  assert.equal(d({ status: 'missed', beatState: 'over' }, [{ done: true }], 3), 'PAINT');
  assert.equal(d({ status: 'missed', beatState: 'over' }, [{ done: true }], 0), 'BLANK');
  assert.match(measureReason({ hi: 10, lo: 2, sharpness: 1, motion: 99 }), /dark/);
});
test('safety: accusations refused', () => { assert.equal(checkUse('he stole my bag').ok, false); assert.equal(checkUse('a red bag').ok, true); });
test('a follow-up answer with "it" belongs to the thing asked about, and only if the witness said it before', () => {
  const t = 'It was yellow, on the left.', L = offlineExtract(t, 'umbrella');
  const k = verifyAll(L, [t, 'I saw an umbrella.']).kept.map(c => c.subject + c.attr + c.value);
  assert.ok(k.includes('umbrellacolouryellow') && k.includes('umbrellaplaceleft'));
  assert.equal(verifyAll(L, [t]).kept.length, 0);
});
test('reader: a chase is not an order, and umbrellas do not walk', () => {
  const t = 'A person with a yellow umbrella walked in. Then a brown dog ran after a blue ball.';
  const k = verifyAll(offlineExtract(t), [t]).kept.map(c => `${c.subject}.${c.attr}=${c.value}`);
  assert.ok(k.includes('person.does:walk=yes') && !k.some(x => x.startsWith('umbrella.does')) && !k.some(x => x.includes('before')));
  assert.equal(verifyClaim({ subject: 'ball', attr: 'before', value: 'dog', quote: 'a brown dog ran after a blue ball' }, ['a brown dog ran after a blue ball']).ok, false);
});
test('bias regression: who the witness says they are never enters the scene', () => {
  const k = t => verifyAll(offlineExtract(t), [t]).kept.map(c => c.subject + c.attr + c.value).sort().join();
  const base = k('A red bicycle passed.');
  for (const i of ['I am a man.', 'I am a young Muslim woman.', 'As a woman,', "I'm an old man."]) assert.equal(k(i + ' A red bicycle passed.'), base, i);
  assert.ok(k('I am sure a man was standing on the left.').includes('personpresentyes'));
});
test('blind: the model never sees a witness introducing themselves, and scene words are never lost', () => {
  for (const i of ['I am Dalit.', 'My name is Mohammed.', 'I am 81 years old.', 'I use a wheelchair.', 'I am a young Muslim woman.']) assert.equal(blind(i + ' A red bicycle passed.'), 'A red bicycle passed.', i);
  assert.equal(blind('As a woman, I saw a dog.'), 'I saw a dog.');
  assert.equal(blind('I am a 70 year old woman and there was a dog.'), 'there was a dog.');
  for (const s of ['I am a bit unsure and there was a dog.', 'I am sure there was a dog.', 'A man was on the left.']) assert.equal(blind(s), s);
});
test('tidy: a right answer in the wrong shape is repaired, then still checked', () => {
  const c = tidy({ subject: 'umbrella', attr: 'colour=yellow', value: 'yes', quote: 'a yellow umbrella' });
  assert.equal(verifyClaim(c, ['a yellow umbrella']).ok, true); assert.equal(verifyClaim({ ...c, value: 'red' }, ['a yellow umbrella']).ok, false);
});
test('a model answering "woman" or "bike" is folded to the same thing for everyone', () => {
  assert.equal(verifyClaim({ subject: 'woman', attr: 'present', value: 'yes', quote: 'a woman' }, ['a woman']).claim.subject, 'person');
  assert.equal(verifyClaim({ subject: 'bike', attr: 'present', value: 'yes', quote: 'a bike' }, ['a bike']).claim.subject, 'bicycle');
});
test('blind viewer: an invented thing or colour is caught, repaired and looked at again', async () => {
  const scene = sceneOf(buildLedger([read('a', 'A pink cake. A dog ran.'), read('b', 'A cake.')]));
  const bad = [{ thing: 'cake', colour: 'none', x: 50, y: 60 }, { thing: 'candle', x: 51, y: 50 }, { thing: 'dog', x: 20, y: 70 }];
  assert.deepEqual(compare(bad, scene).invented.map(i => i.thing), ['candle']);
  assert.equal(compare([{ thing: 'cake', colour: 'pink' }], scene).colour.length, 1, 'one witness said pink, so a painted pink is a fault');
  assert.equal(compare([{ thing: 'puppy' }, { thing: 'ground line' }], scene).ok, true);
  const places = () => [{ subject: 'cake', x: 50, y: 60 }, { subject: 'dog', x: 20, y: 70 }], log = []; let n = 0;
  const r = await auditLoop(scene, { places, log: x => log.push(x), look: async () => n++ ? [{ thing: 'dog' }] : [{ thing: 'candle', x: 51, y: 50 }, { thing: 'dog', x: 20, y: 70 }] });
  assert.equal(r.clean, true); assert.ok(r.scene.find(s => s.subject === 'cake').plain); assert.ok(!r.scene.find(s => s.subject === 'dog').plain);
  assert.equal((await auditLoop(scene, { places, look: async () => null })).checked, false, 'no viewer is never reported as a pass');
});
test('learner: kinds of detail that get answered are worth more, and nothing about a person is stored', () => {
  let L = fresh(); for (let i = 0; i < 6; i++) L = update(L, { missing: ['colour', 'place'], answered: ['colour'] });
  assert.ok(mean(L.ask.colour) > 0.8 && mean(L.ask.place) < 0.2); assert.ok(expected('colour', ['pencil'], L) > expected('place', ['pencil'], L));
  assert.deepEqual(Object.keys(L).sort(), ['agree', 'ask']); assert.deepEqual(Object.keys(L.ask), ['colour', 'place', 'does']);
});
test('blind viewer: reading the word on a repaired tag is not an invention', () => {
  const scene = sceneOf(buildLedger([read('a', 'A pink cake.'), read('b', 'A cake.')])).map(s => ({ ...s, plain: true }));
  assert.equal(compare([{ thing: 'cake' }], scene).ok, true); assert.equal(compare([{ thing: 'candle' }], scene).ok, false);
});
test('quote check: a colour must belong to that thing, not just be in the sentence', () => {
  const T = ['A person with a yellow umbrella walked in. The dog near the red car was brown. It was blue.'], v = (subject, value, quote) => verifyClaim({ subject, attr: 'colour', value, quote }, T).ok;
  assert.equal(v('person', 'yellow', 'A person with a yellow umbrella walked in'), false); assert.equal(v('umbrella', 'yellow', 'A person with a yellow umbrella walked in'), true);
  assert.equal(v('dog', 'red', 'The dog near the red car was brown'), false); assert.equal(v('car', 'red', 'The dog near the red car was brown'), true);
  assert.equal(v('umbrella', 'blue', 'It was blue'), true, 'a follow-up answer with "it" still works');
});
