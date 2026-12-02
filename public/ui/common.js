import { buildFilm, player, exportFilm } from './film.js';
import { prepareScene } from './paint.js';
export const $ = s => document.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export async function api(path, body) {
  const r = await fetch('/api/' + path, body === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'Could not reach the server.'), { status: r.status }); return j;
}
const ATTR = { present: 'was there', colour: 'colour', place: 'place', count: 'how many', order: 'order' };
export const attrName = a => a.startsWith('does:') ? a.slice(5) : ATTR[a] || a;
export const stateName = { painted: 'agreed', pencil: 'one memory', conflict: 'disagree', blank: 'blank' };
const val = v => ({ yes: 'yes', no: 'no' }[v] || v.replace('+', ' and '));
export function ledgerTable(ledger) {
  return `<div class="scroll"><table><thead><tr><th>Thing</th><th>Detail</th><th>Said</th><th>State</th></tr></thead><tbody>${ledger.map(c => `<tr><td>${esc(c.attr === 'order' ? c.subject.replace('>', ' / ') : c.word || c.subject)}</td><td>${esc(attrName(c.attr))}</td><td>${c.values.map(v => `${esc(val(v.value))} <span class="soft">(${v.by.map(b => esc(b.label || b.id) + (b.hedged ? ', unsure' : '')).join('; ')})</span>`).join('<br>')}</td><td class="st ${c.state}">${stateName[c.state]}</td></tr>`).join('')}</tbody></table></div>`;
}
// Tap anything in the painting to see who supports it.
export function tapScene(canvas, out, scene, names) {
  canvas.width = 1280; canvas.height = 720; const S = prepareScene(scene, 1280, 720), ctx = canvas.getContext('2d'); S.draw(ctx, 1);
  canvas.onclick = e => {
    const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) * 1280 / r.width, y = (e.clientY - r.top) * 720 / r.height;
    const h = [...S.hits].reverse().find(h => x > h.x && x < h.x + h.w && y > h.y && y < h.y + h.h); if (!h) { out.textContent = 'Tap something in the picture.'; return; }
    const it = h.it, f = [['was there', it.present], ['colour', it.colour], ['place', it.place], ...it.does.map(d => [d.action, d])].filter(x => x[1].state !== 'blank');
    out.innerHTML = `<h3>${esc(it.word)}</h3>` + f.map(([n, c]) => `<div><span class="st ${c.state}">${stateName[c.state]}</span> · ${esc(n)}: ${c.values.map(v => `${esc(val(v.value))}, from ${v.by.map(b => `${esc(names?.[b.id] || 'Witness ' + b.id)} <span class="hand">“${esc(b.quote)}”</span>`).join('; ')}`).join(' <b>or</b> ')}</div>`).join('') + (it.colour.state === 'blank' ? '<div class="soft">Nobody gave a colour, so it has none.</div>' : '');
  };
}
// Watch, approve, export. Nothing leaves the page unless a person approves it.
export function filmBox(root, film, clips) {
  root.innerHTML = `<canvas class="film"></canvas><div class="bar"><i></i></div>
  <div class="row"><button class="go" data-a="play">Play the film</button><button data-a="shape">Switch to 9:16</button></div>
  <label class="check"><input type="checkbox" data-a="ok"><span>I have watched it. It is fair to the people in it, and I approve saving it as a reconstruction.</span></label>
  <div class="row"><button data-a="save" disabled>Save the video</button><span class="small soft" data-a="msg"></span></div>`;
  const q = a => root.querySelector(`[data-a="${a}"]`), canvas = root.querySelector('canvas'), bar = root.querySelector('i'); let tall = false, p, built, watched = false, busy = false;
  const time = t => bar.style.transform = `scaleX(${t})`;
  async function make() { p?.stop(); built = await buildFilm(film, { W: tall ? 720 : 1280, H: tall ? 1280 : 720, clips }); canvas.classList.toggle('tall', tall); p = player(canvas, built, { onTime: time, onEnd: () => { watched = true; q('play').textContent = 'Play again'; gate(); } }); p.still(0, 1); time(0); }
  const gate = () => { q('save').disabled = busy || !(q('ok').checked && watched); q('msg').textContent = q('ok').checked && !watched ? 'Please watch it to the end first.' : ''; };
  q('play').onclick = () => { p.stop(); p.play(true); };
  q('shape').onclick = async () => { tall = !tall; q('shape').textContent = tall ? 'Switch to 16:9' : 'Switch to 9:16'; await make(); };
  q('ok').onchange = gate;
  q('save').onclick = async () => {
    busy = true; p.stop(); root.querySelectorAll('button').forEach(b => b.disabled = true); q('msg').textContent = `Recording ${Math.round(built.dur)} seconds. Keep this tab in front.`;
    try { const { blob, ext } = await exportFilm(canvas, built, time); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `tampala-reconstruction-${tall ? '9x16' : '16x9'}.${ext}`; a.click(); root.dataset.saved = `${ext}:${blob.size}`; q('msg').textContent = `Saved as ${ext.toUpperCase()}, ${(blob.size / 1e6).toFixed(1)} MB.`; }
    catch (e) { q('msg').textContent = e.message; } busy = false; root.querySelectorAll('button').forEach(b => b.disabled = false);
  };
  return make();
}
// Everything the film rests on, as a file: each detail, its state, who said it and their exact words.
export function saveProof(title, ledger, extra = {}) {
  const sheet = { title, made: new Date().toISOString(), note: 'A reconstruction, not evidence. "Agreed" means separate people said the same thing, not that it is true.', rule: 'painted = 2 or more sure witnesses and nobody against; pencil = one; conflict = they disagree', ...extra,
    details: ledger.map(c => ({ thing: c.word || c.subject, detail: attrName(c.attr), state: stateName[c.state], said: c.values.map(v => ({ value: v.value, by: v.by.map(b => ({ witness: b.label || b.id, words: b.quote, unsure: b.hedged })) })) })) };
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(sheet, null, 2)], { type: 'application/json' })); a.download = 'tampala-proof-sheet.json'; a.click(); return sheet;
}
