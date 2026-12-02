import crypto from 'node:crypto';
import * as store from './store.js';
import * as model from './model.js';
import { clean, checkUse, looksLikeInstruction } from '../public/core/safety.js';
import { verifyAll, leadingGate, tidy, blind } from '../public/core/gates.js';
import { offlineExtract } from '../public/core/offline.js';
import { buildLedger, sceneOf, tally } from '../public/core/ledger.js';
import { nextQuestion, openFor } from '../public/core/interview.js';
import { fresh, update, ATTRS } from '../public/core/learn.js';
import { tick, submit, measureReason, decide } from '../public/core/director.js';

const id = n => crypto.randomBytes(n).toString('base64url');
const rid = () => Array.from(crypto.randomBytes(5), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
const now = () => Date.now();
class Stop extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const need = (ok, status, msg) => { if (!ok) throw new Stop(status, msg); };
const roomKey = r => 'room:' + r;
const clipKey = (r, s) => `clip:${r}:${s}`;
async function limit(req, name, max, secs) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0];
  const h = crypto.createHash('sha256').update(ip + new Date().toDateString()).digest('base64url').slice(0, 12);
  need(await store.incr(`rl:${name}:${h}`, secs) <= max, 429, 'Too many requests. Please wait a minute.');
}
// Hard stop only for floods. Past the softer limits the request still works, with the rule reader instead of a model.
const limitAI = async req => {
  await limit(req, 'all', 240, 60);
  try { await limit(req, 'ai', 30, 60); await limit(req, 'aiday2', 300, 86400); } catch (e) { if (!(e instanceof Stop)) throw e; const s = model.ctx.getStore(); if (s) s.noAI = true; }
};
const edit = (r, fn) => store.locked(roomKey(r), async () => { const room = await store.get(roomKey(r)); need(room, 404, 'This room does not exist or was deleted.'); const out = await fn(room); if (!room.gone) await store.set(roomKey(r), room); return out; });
const load = async r => { const room = await store.get(roomKey(r)); need(room, 404, 'This room does not exist or was deleted.'); return room; };
const note = (room, ...xs) => { for (const x of xs) room.log.push({ t: now(), x }); room.log = room.log.slice(-120); };
const me = (room, token) => { const p = Object.values(room.phones).find(p => p.token === token); need(p && !p.deleted, 403, 'This phone has left the room.'); return p; };
const isHost = (room, k) => typeof k === 'string' && k.length === room.host.length && crypto.timingSafeEqual(Buffer.from(k), Buffer.from(room.host));
const people = room => Object.values(room.phones).filter(p => !p.deleted);
const ledgerOf = room => buildLedger(people(room));
const phase = room => room.shots.some(s => !['filmed', 'missed'].includes(s.status)) ? 'film' : room.shots.some(s => s.status === 'missed') ? 'remember' : 'done';

export async function read(text, about = null, prior = []) { // extraction: model proposes, code verifies. Same checks either way.
  const seen = blind(text), floor = offlineExtract(seen, about);
  let engine = 'model', list = await model.extract(seen, about);
  if (!list) { engine = 'rules'; list = floor; }
  else { // the same rule reader for everyone fills whatever the model missed
    list = list.map(tidy); const { kept } = verifyAll(list, [text, ...prior]), have = new Set(kept.map(c => c.subject + '|' + c.attr));
    list = [...list, ...floor.filter(c => !have.has(c.subject + '|' + c.attr) && !(c.attr === 'before' && kept.some(k => k.attr === 'before')))];
  }
  return { ...verifyAll(list, [text, ...prior]), engine };
}
async function phrased(word, said) { // model phrasing must pass the code gate, then a model check
  const log = [], q = await model.phrase(word, said);
  if (!q || q.split(/\s+/).length < 5) return { question: null, log }; // too thin to help: use the template
  const g = leadingGate(q, said);
  if (!g.ok) { log.push(`REFUSED question “${q}”: ${g.reason}`); return { question: null, log }; }
  if (await model.leadingCheck(q, said)) { log.push(`REFUSED question “${q}”: second check called it leading`); return { question: null, log }; }
  return { question: q, log };
}
async function verdict(needText, metrics, frames) {
  const r = measureReason(metrics);
  if (r) return { ok: false, reason: r, engine: 'measured' };
  const fr = (Array.isArray(frames) ? frames : []).filter(f => typeof f === 'string' && f.startsWith('data:image/jpeg;base64,') && f.length < 90000).slice(0, 4);
  const j = fr.length ? await model.judge(needText, fr) : null;
  return j ? { ...j, engine: 'measured + vision' } : { ok: true, reason: null, engine: 'measured only' };
}
function startNext(room, w) { // pick this witness's next part. Beat titles are never shown to a witness.
  const missed = room.shots.map((s, i) => ({ s, i })).filter(x => x.s.status === 'missed');
  const nx = missed.find(x => !(w.partsDone || []).includes(x.s.id));
  if (!nx) { w.q = null; w.done = true; return; }
  w.q = { beat: nx.s.id, kind: 'open', question: openFor(nx.i + 1, room.shots.length), asked: [] };
}
const publicPhone = (room, w) => ({ tag: w.tag, phase: phase(room), done: !!w.done, stopped: !!w.stopped, question: phase(room) === 'remember' && !w.done && !w.stopped ? w.q?.question || null : null, turn: w.turns.length,
  claims: w.claims.map((c, i) => ({ i, subject: c.word || c.subject, attr: c.attr, value: c.value, quote: c.quote, withdrawn: !!c.withdrawn })),
  shot: (s => s ? { id: s.id, title: s.title, left: Math.max(0, s.expires - now()), retakes: s.retakes || 0 } : null)(room.shots.find(s => s.status === 'assigned' && s.phone === w.id)) });
function filmOf(room, r) {
  const L = ledgerOf(room); for (const c of L) for (const v of c.values) for (const b of v.by) b.label = `Witness ${room.phones[b.id].tag}`;
  return { title: room.title, people: people(room).filter(p => p.claims.length).length, names: Object.fromEntries(people(room).map(p => [p.id, `Witness ${p.tag}`])), beats: room.shots.map(s => {
    const support = L.filter(c => c.beat === s.id).length, d = decide(s, { witnesses: people(room).filter(p => !p.stopped).map(p => ({ done: p.done })), support });
    return { id: s.id, title: s.title, status: s.status, state: s.beatState, action: d.action, why: d.why, clip: s.status === 'filmed' ? `/api/rooms/${r}/clip/${s.id}` : null, scene: sceneOf(L, s.id), order: L.filter(c => c.beat === s.id && c.attr === 'order') };
  }), tally: tally(L), ledger: L };
}

const routes = {
  'GET health': async () => ({ model: model.enabled, store: store.kind }),
  'POST extract': async (req, b) => {
    await limitAI(req);
    const text = clean(b.text); need(text, 400, 'Nothing to read.');
    const u = checkUse(text); if (!u.ok) return { refusedUse: u.reason, kept: [], refused: [] };
    return { ...(await read(text, b.about ? clean(b.about, 40) : null, (Array.isArray(b.prior) ? b.prior : []).slice(-8).map(t => clean(t)))), flagged: looksLikeInstruction(text) };
  },
  'POST phrase': async (req, b) => {
    await limitAI(req);
    const said = (Array.isArray(b.said) ? b.said : []).slice(-8).map(t => clean(t)); return phrased(clean(b.word, 40), said);
  },
  'POST judge': async (req, b) => { await limitAI(req); return verdict(clean(b.need, 120), b.metrics, b.frames); },
  'POST look': async (req, b) => {
    await limitAI(req); need(typeof b.frame === 'string' && b.frame.startsWith('data:image/jpeg;base64,') && b.frame.length < 260000, 400, 'Bad picture.');
    return { things: await model.look(b.frame) };
  },
  'POST plan': async (req, b) => {
    await limitAI(req); const title = clean(b.title, 80), u = checkUse(title); need(u.ok, 400, u.reason);
    const s = await model.plan(title); return s?.length ? { shots: s, engine: 'model' } : { shots: ['The place, before it starts', 'The main moment', 'How it ended'], engine: 'rules' };
  },
  'POST rooms': async (req, b) => {
    await limit(req, 'room', 12, 3600);
    const title = clean(b.title, 80) || 'Our moment', beats = (Array.isArray(b.beats) ? b.beats : []).map(x => clean(x, 60)).filter(Boolean).slice(0, 6);
    need(beats.length, 400, 'Add at least one shot.');
    const u = checkUse([title, ...beats].join('. ')); need(u.ok, 400, u.reason);
    const r = rid(), room = { title, host: id(18), made: now(), phones: {}, log: [], n: 0, shots: beats.map((t, i) => ({ id: 's' + (i + 1), title: t, status: 'open', beatState: 'upcoming' })) };
    note(room, `Room opened with ${beats.length} gaps in the ledger`); await store.set(roomKey(r), room); return { id: r, host: room.host };
  },
  'POST rooms/:r/view': async (req, b, r) => edit(r, room => {
    need(isHost(room, b.host), 403, 'Host only.'); note(room, ...tick(room, now()));
    return { ...filmOf(room, r), phase: phase(room), shots: room.shots.map(s => ({ id: s.id, title: s.title, status: s.status, state: s.beatState, phone: room.phones[s.phone]?.tag || null, left: s.status === 'assigned' ? s.expires - now() : 0 })),
      phones: people(room).map(p => ({ tag: p.tag, here: now() - p.seen < 12000, stopped: !!p.stopped, canFilm: p.canFilm, done: !!p.done, answers: p.turns.length })), log: room.log.slice(-60) };
  }),
  'POST rooms/:r/beat': async (req, b, r) => edit(r, room => {
    need(isHost(room, b.host), 403, 'Host only.'); const s = room.shots.find(s => s.id === b.shot); need(s && ['upcoming', 'live', 'over'].includes(b.state), 400, 'Bad beat.');
    if (s.status === 'missed' && b.state === 'live') s.status = 'open';
    s.beatState = b.state; note(room, `Host: “${s.title}” is ${b.state === 'live' ? 'happening now' : b.state}`, ...tick(room, now())); return { ok: true };
  }),
  'POST rooms/:r/join': async (req, b, r) => {
    await limit(req, 'join', 60, 3600); need(b.consent === true, 400, 'You need to agree before joining.');
    return edit(r, room => {
      need(people(room).length < 30, 400, 'This room is full.');
      const tag = String.fromCharCode(65 + (room.n % 26)) + (room.n >= 26 ? Math.floor(room.n / 26) : ''); room.n++;
      const p = { id: id(8), token: id(18), tag, consent: true, canFilm: !!b.canFilm, seen: now(), joined: now(), turns: [], claims: [] };
      room.phones[p.id] = p; note(room, `Phone ${tag} joined with consent`); return { token: p.token, tag, title: room.title };
    });
  },
  'POST rooms/:r/poll': async (req, b, r) => edit(r, room => {
    const w = me(room, b.token); w.seen = now(); if (typeof b.canFilm === 'boolean') w.canFilm = b.canFilm;
    note(room, ...tick(room, now())); if (phase(room) === 'remember' && !w.q && !w.done) startNext(room, w);
    return publicPhone(room, w);
  }),
  'POST rooms/:r/clip': async (req, b, r) => {
    await limitAI(req);
    const room0 = await load(r), w0 = me(room0, b.token), s0 = room0.shots.find(s => s.id === b.shot); need(s0, 400, 'No such shot.');
    need(s0.status === 'assigned' && s0.phone === w0.id, 409, 'This shot went to someone else. Thank you!');
    need(typeof b.clip === 'string' && /^data:video\/(webm|mp4)[^,]*;base64,[A-Za-z0-9+/=]+$/.test(b.clip) && b.clip.length < 3600000, 400, 'That clip could not be read.');
    const v = await verdict(s0.title, b.metrics, b.frames);
    return edit(r, async room => {
      const w = me(room, b.token); w.seen = now();
      const out = submit(room, b.shot, w.id, v, now());
      if (out.ok) { await store.set(clipKey(r, b.shot), b.clip); room.shots.find(s => s.id === b.shot).by = w.id; }
      note(room, `CHECK “${s0.title}” from phone ${w.tag}: ${out.ok ? 'kept' : out.reason} (${v.engine})`, ...tick(room, now())); return { ...out, engine: v.engine };
    });
  },
  'GET rooms/:r/clip/:s': async (req, b, r, s, q) => {
    const room = await load(r); const k = q.get('k');
    const w = people(room).find(p => p.token === k); need(isHost(room, k) || (w && w.done), 403, 'Finish your memory first.');
    const d = await store.get(clipKey(r, s)); need(d, 404, 'No clip.'); const i = d.indexOf(','); return { binary: Buffer.from(d.slice(i + 1), 'base64'), mime: d.slice(5, i).split(';')[0] };
  },
  'POST rooms/:r/answer': async (req, b, r) => {
    await limitAI(req);
    const text = clean(b.answer), room0 = await load(r), w0 = me(room0, b.token); need(w0.q && !w0.done && !w0.stopped, 409, 'No question is open.');
    need(text, 400, 'Say something, or press “I don’t know”.');
    const u = checkUse(text); if (!u.ok) { await edit(r, room => note(room, `REFUSED an answer from witness ${w0.tag}: accusation or evidence use`)); return { refusedUse: u.reason }; }
    const turn = w0.turns.length, beat = w0.q.beat, ex = await read(text, w0.q.subject || null, w0.turns.map(t => t.answer));
    // what would we ask next? (computed outside the lock because it may call the model)
    const trial = { ...w0, turns: [...w0.turns, { answer: text }], claims: [...w0.claims, ...ex.kept.map(c => ({ ...c, beat, turn }))] };
    const asked = w0.q.kind === 'follow' ? [...w0.q.asked, w0.q.subject] : w0.q.asked;
    const L = buildLedger([...people(room0).filter(p => p.id !== w0.id), trial]);
    // learn which kinds of detail get answered in this room. Kinds only; nothing is kept about the person.
    let learn = room0.learn || fresh();
    if (w0.q.kind === 'follow') {
      const missing = w0.q.missing || [], is = (c, a) => a === 'does' ? c.attr.startsWith('does:') : c.attr === a, mine = ex.kept.filter(c => c.subject === w0.q.subject), answered = ATTRS.filter(a => mine.some(c => is(c, a)));
      const before = buildLedger(people(room0).filter(p => p.id !== w0.id)); let agreed = 0, disagreed = 0;
      for (const c of mine) { const x = c.attr === 'colour' || c.attr === 'place' ? before.find(y => y.beat === beat && y.subject === c.subject && y.attr === c.attr) : null; if (x) x.values[0].value === c.value ? agreed++ : disagreed++; }
      learn = update(learn, { missing, answered, agreed, disagreed });
    }
    const pick = nextQuestion(trial, L, beat, { asked, max: 2, learn });
    const ph = pick.done ? { question: null, log: [] } : await phrased(pick.word, trial.turns.map(t => t.answer));
    return edit(r, room => {
      const w = me(room, b.token); need(w.turns.length === turn, 409, 'Already answered.'); w.seen = now();
      if (w0.q.kind === 'follow') room.learn = learn;
      w.turns.push({ beat, q: w.q.question, answer: text }); w.claims = trial.claims.map((c, i) => ({ ...c, withdrawn: w.claims[i]?.withdrawn }));
      note(room, `REMEMBER witness ${w.tag}: ${ex.kept.length} details kept, ${ex.refused.length} refused (${ex.engine})`, ...ex.refused.slice(0, 4).map(x => `  refused ${x.claim?.subject ?? '?'}.${x.claim?.attr ?? '?'}: ${x.reason}`), ...ph.log);
      if (looksLikeInstruction(text)) note(room, `Instruction-like text from witness ${w.tag} was treated as plain words`);
      if (pick.done) { (w.partsDone ||= []).push(beat); startNext(room, w); }
      else { w.q = { beat, kind: 'follow', subject: pick.subject, missing: pick.missing, question: ph.question || pick.question, asked }; note(room, `ASK witness ${w.tag} about their own word “${pick.word}” (expected value ${pick.gain.toFixed(2)}, learned in this room)`); }
      if (w.done) note(room, `Witness ${w.tag} finished`);
      return { ...publicPhone(room, w), kept: ex.kept.length, refused: ex.refused.length, engine: ex.engine };
    });
  },
  'POST rooms/:r/withdraw': async (req, b, r) => edit(r, room => { const w = me(room, b.token), c = w.claims[b.i]; need(c, 400, 'No such detail.'); c.withdrawn = !c.withdrawn; note(room, `Witness ${w.tag} ${c.withdrawn ? 'withdrew' : 'restored'} a detail`); return publicPhone(room, w); }),
  'POST rooms/:r/stop': async (req, b, r) => edit(r, room => { const w = me(room, b.token); w.stopped = true; w.done = true; note(room, `Phone ${w.tag} pressed stop`, ...tick(room, now())); return publicPhone(room, w); }),
  'POST rooms/:r/leave': async (req, b, r) => edit(r, async room => { // delete everything from this phone
    const w = me(room, b.token);
    for (const s of room.shots) if (s.by === w.id) { await store.del(clipKey(r, s.id)); s.by = null; s.status = s.beatState === 'over' ? 'missed' : 'open'; }
    for (const s of room.shots) if (s.phone === w.id && s.status === 'assigned') Object.assign(s, { status: 'open', phone: null });
    delete room.phones[w.id]; note(room, `Phone ${w.tag} deleted everything it gave`, ...tick(room, now())); return { gone: true };
  }),
  'POST rooms/:r/film': async (req, b, r) => { const room = await load(r); const w = people(room).find(p => p.token === b.token); need(isHost(room, b.host) || (w && w.done), 403, 'You can watch once you finish your memory.'); return filmOf(room, r); },
  'POST rooms/:r/delete': async (req, b, r) => edit(r, async room => { need(isHost(room, b.host), 403, 'Host only.'); for (const s of room.shots) await store.del(clipKey(r, s.id)); await store.del(roomKey(r)); room.gone = true; return { gone: true }; }),
};
function body(req) {
  if (req.body !== undefined) return typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  return new Promise((ok, no) => { let s = '', n = 0; req.on('data', d => { n += d.length; if (n > 4.4e6) { no(new Stop(413, 'Too large.')); req.destroy(); } else s += d; }); req.on('end', () => { try { ok(JSON.parse(s || '{}')); } catch { no(new Stop(400, 'Bad JSON.')); } }); req.on('error', no); });
}
export default async function handler(req, res) {
  const send = (status, o) => { res.statusCode = status; res.setHeader('content-type', 'application/json'); res.setHeader('cache-control', 'no-store'); res.end(JSON.stringify(o)); };
  try {
    const u = new URL(req.url, 'http://x'), p = (u.searchParams.get('p') || u.pathname.replace(/^\/api\/?/, '')).split('/').filter(Boolean);
    const key = `${req.method} ` + (p[0] === 'rooms' && p.length > 1 ? ['rooms', ':r', p[2], ...(p[3] ? [':s'] : [])].join('/') : p.join('/'));
    const fn = routes[key]; need(fn, 404, 'Not found.');
    const input = req.method === 'POST' ? await body(req) : {};
    const out = await model.ctx.run({ noAI: false }, () => fn(req, input, p[1], p[3], u.searchParams));
    if (out?.binary) { res.setHeader('content-type', out.mime); res.setHeader('cache-control', 'no-store'); res.setHeader('x-content-type-options', 'nosniff'); return res.end(out.binary); }
    send(200, out);
  } catch (e) { if (!(e instanceof Stop)) console.error(e); send(e.status || 500, { error: e.status ? e.message : 'Something went wrong.' }); }
}
