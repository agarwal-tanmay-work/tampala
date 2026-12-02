// One small key-value store. Memory by default; Redis over REST when its two variables are set.
const URL_ = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const DAY = 86400;
const mem = new Map(); // key -> {v, exp}
const live = k => { const e = mem.get(k); if (!e) return null; if (e.exp && e.exp < Date.now()) { mem.delete(k); return null; } return e; };
async function redis(...cmd) {
  const r = await fetch(URL_, { method: 'POST', headers: { authorization: `Bearer ${TOKEN}`, 'content-type': 'application/json' }, body: JSON.stringify(cmd) });
  const j = await r.json(); if (j.error) throw new Error('store: ' + j.error); return j.result;
}
export const kind = URL_ && TOKEN ? 'redis' : 'memory';
const R = kind === 'redis';
export const get = async k => { if (!R) { const e = live(k); return e ? JSON.parse(e.v) : null; } const v = await redis('GET', k); return v ? JSON.parse(v) : null; };
export const set = async (k, v, ttl = DAY) => { const s = JSON.stringify(v); if (!R) mem.set(k, { v: s, exp: Date.now() + ttl * 1000 }); else await redis('SET', k, s, 'EX', String(ttl)); };
export const del = async k => { if (!R) mem.delete(k); else await redis('DEL', k); };
export async function incr(k, ttl) {
  if (!R) { const e = live(k); const n = e ? JSON.parse(e.v) + 1 : 1; mem.set(k, { v: String(n), exp: e?.exp || Date.now() + ttl * 1000 }); return n; }
  const n = await redis('INCR', k); if (n === 1) await redis('EXPIRE', k, String(ttl)); return n;
}
const chain = new Map();
export async function locked(k, fn) {
  if (!R) { const p = (chain.get(k) || Promise.resolve()).catch(() => {}).then(fn); chain.set(k, p); try { return await p; } finally { if (chain.get(k) === p) chain.delete(k); } }
  const id = Math.random().toString(36).slice(2);
  for (let i = 0; i < 40; i++) {
    if (await redis('SET', 'lock:' + k, id, 'NX', 'PX', '4000')) { try { return await fn(); } finally { if (await redis('GET', 'lock:' + k) === id) await redis('DEL', 'lock:' + k); } }
    await new Promise(r => setTimeout(r, 60 + Math.random() * 60));
  }
  throw new Error('busy, try again');
}
