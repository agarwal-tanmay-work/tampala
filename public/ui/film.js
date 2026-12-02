// The film: real clips, painted memories, split screens and blank paper. Plays on a canvas and can be exported.
import { prepareScene, paperLayer, drawThing, modeFor, actionOf, closeUp, HUE, INK, GRAPHITE, PAPER } from './paint.js';
import { makeMusic } from './music.js';
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
export function wrap(ctx, text, x, y, max, lh) {
  let line = '', yy = y; for (const w of String(text).split(' ')) { if (ctx.measureText(line + w).width > max && line) { ctx.fillText(line.trim(), x, yy); line = ''; yy += lh; } line += w + ' '; }
  ctx.fillText(line.trim(), x, yy); return yy + lh;
}
const font = (px, f = 'Bricolage Grotesque, system-ui, sans-serif', w = 600) => `${w} ${Math.round(px)}px ${f}`;
function label(ctx, W, H, text) { const u = Math.min(W, H) / 100; ctx.font = font(u * 2.7); const w = ctx.measureText(text).width + u * 4; ctx.fillStyle = 'rgba(39,35,30,.88)'; ctx.fillRect(u * 3, u * 3, w, u * 5.4); ctx.fillStyle = PAPER; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(text, u * 5, u * 5.8); ctx.textBaseline = 'alphabetic'; }
function caption(ctx, W, H, text) { const u = Math.min(W, H) / 100; ctx.font = font(u * 4.2, 'Kalam, cursive', 400); ctx.textAlign = 'center'; const w = Math.min(W * 0.9, ctx.measureText(text).width + u * 8); ctx.fillStyle = 'rgba(244,238,221,.94)'; ctx.fillRect(W / 2 - w / 2, H - u * 13, w, u * 9); ctx.fillStyle = INK; ctx.fillText(text.length > 70 ? text.slice(0, 68) + '…' : text, W / 2, H - u * 7.2, W * 0.86); }
const isSplit = c => c.state === 'conflict' && ['colour', 'place', 'present', 'order', 'count'].includes(c.attr);
const ease = x => x < 0.5 ? 4 * x * x * x : 1 - (2 - 2 * x) ** 3 / 2, mid = (a, b, p) => a + (b - a) * p;
// The camera starts wide on pencil, moves in on each thing as its colour arrives, then pulls back.
function camera(S, W, H, t) {
  const wide = { x: W / 2, y: H / 2, z: 1 }, n = S.solid.length; if (!n || t < 0.4) return { ...wide, at: null };
  const stops = [wide, ...S.solid.map(l => ({ x: l.x, y: l.y, z: 1.9, it: l.it })), wide], p = Math.min(1, (t - 0.4) / 0.6) * (n + 1), i = Math.min(n, Math.floor(p)), e = ease(Math.min(1, (p - i) / 0.55)), a = stops[i], b = stops[i + 1];
  const z = mid(a.z, b.z, e), hx = W / 2 / z, hy = H / 2 / z; return { x: Math.min(W - hx, Math.max(hx, mid(a.x, b.x, e))), y: Math.min(H - hy, Math.max(hy, mid(a.y, b.y, e))), z, at: e > 0.4 ? b.it : a.it };
}
// An agreed caption states exactly what was agreed. A quote is shown only for a single memory, because one person's words can hold more than two people share.
export function captionsFor(scene) {
  const out = [], agreed = f => `${f.values[0].by.length} witnesses agreed`;
  for (const it of scene) {
    if (it.present.state === 'painted') out.push({ text: it.colour.state === 'painted' ? `“${it.word}”, ${it.colour.value.replace('+', ' and ')}: ${agreed(it.colour)}` : `“${it.word}” was there: ${agreed(it.present)}`, key: it.subject });
    else if (it.present.state === 'pencil') out.push({ text: `“${it.present.values[0].by[0].quote}” · one witness`, key: it.subject });
  }
  return out;
}
export async function buildFilm(film, { W = 1280, H = 720, clips = {}, onlyLabel = '' } = {}) {
  try { await Promise.all([document.fonts.load('400 20px Kalam'), document.fonts.load('600 20px "Bricolage Grotesque"')]); } catch {}
  const u = Math.min(W, H) / 100, segs = [], who = plural(film.people, 'witness').replace('witnesss', 'witnesses');
  const add = (dur, draw, extra = {}) => segs.push({ dur, draw, ...extra });
  add(2.4, (ctx, t) => {
    ctx.drawImage(paperLayer(W, H), 0, 0); ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.globalAlpha = Math.min(1, t * 3);
    ctx.font = font(u * 10, 'Bricolage Grotesque, sans-serif', 800); wrap(ctx, film.title, W / 2, H * 0.42, W * 0.86, u * 11);
    ctx.font = font(u * 4.4, 'Kalam, cursive', 400); ctx.fillStyle = '#5b544a'; ctx.fillText('filmed, remembered, or left blank', W / 2, H * 0.7); ctx.globalAlpha = 1; label(ctx, W, H, onlyLabel || 'TAMPALA · A RECONSTRUCTION, NOT EVIDENCE');
  });
  for (const b of film.beats) {
    const v = clips[b.id];
    if (v) { add(Math.min(6, Math.max(2, isFinite(v.duration) && v.duration || 5)), (ctx) => {
      ctx.fillStyle = '#111'; ctx.fillRect(0, 0, W, H); const vw = v.videoWidth || W, vh = v.videoHeight || H, k = Math.max(W / vw, H / vh);
      if (v.readyState >= 2) ctx.drawImage(v, (W - vw * k) / 2, (H - vh * k) / 2, vw * k, vh * k); label(ctx, W, H, 'REAL CLIP · FILMED BY SOMEONE THERE'); caption(ctx, W, H, b.title);
    }, { video: v }); continue; }
    if (!b.scene.length && b.action !== 'PLAY') { add(3.6, (ctx, t) => {
      ctx.drawImage(paperLayer(W, H), 0, 0); ctx.textAlign = 'center'; ctx.fillStyle = GRAPHITE; ctx.globalAlpha = Math.min(1, t * 2); ctx.font = font(u * 4.6, 'Kalam, cursive', 400);
      wrap(ctx, 'Nobody filmed this part. Nobody remembered it. So it stays blank.', W / 2, H * 0.5, W * 0.8, u * 6.4); ctx.globalAlpha = 1; label(ctx, W, H, `LEFT BLANK · ${b.title.toUpperCase().slice(0, 40)}`);
    }, { silent: true }); continue; }
    const S = prepareScene(b.scene, W, H), caps = captionsFor(b.scene);
    const off = document.createElement('canvas'); off.width = W; off.height = H; const ox = off.getContext('2d');
    add(Math.max(6, 3 + S.solid.length * 1.25), (ctx, t) => {
      const c = camera(S, W, H, t), n = S.solid.length; S.draw(ox, t < 0.4 ? t : n ? 0.45 + 0.55 * Math.min(1, (t - 0.4) / 0.6 * (n + 1) / n) : 1); ctx.drawImage(off, c.x - W / 2 / c.z, c.y - H / 2 / c.z, W / c.z, H / c.z, 0, 0, W, H);
      const cap = c.at ? caps.find(x => x.key === c.at.subject) : t < 0.4 ? { text: 'At first, everything is only pencil.' } : null; label(ctx, W, H, `RECONSTRUCTION · FROM ${who.toUpperCase()}' MEMORY`.replace("WITNESSES'", "WITNESSES’").replace("WITNESS'", "WITNESS’S")); if (cap) caption(ctx, W, H, cap.text); });
    for (const it of b.scene.filter(actionOf).sort((x, y) => actionOf(y).values[0].by.length - actionOf(x).values[0].by.length).slice(0, 2)) add(3, follow(it, W, H, u));
    for (const c of (b.conflicts || []).filter(isSplit).slice(0, 3)) add(4.4, (ctx, t) => split(ctx, W, H, u, c, t));
  }
  add(4.6, (ctx, t) => {
    ctx.drawImage(paperLayer(W, H), 0, 0); ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.globalAlpha = Math.min(1, t * 3);
    const T = film.tally, clipsN = Object.keys(clips).length; ctx.font = font(u * 6.4, 'Bricolage Grotesque, sans-serif', 800); let y = H * 0.3;
    for (const line of [`${plural(clipsN, 'real clip')}`, `${plural(T.painted, 'detail')} agreed`, `${plural(T.pencil, 'detail')} from one memory`, `${plural(T.conflict, 'disagreement')} kept`]) { ctx.fillText(line, W / 2, y); y += u * 9; }
    ctx.font = font(u * 3.4, 'Kalam, cursive', 400); ctx.fillStyle = '#5b544a'; wrap(ctx, '“Agreed” means separate people said the same thing. It does not mean it is true.', W / 2, y + u * 2, W * 0.8, u * 5); ctx.globalAlpha = 1; label(ctx, W, H, 'TAMPALA · A RECONSTRUCTION, NOT EVIDENCE');
  });
  return { segs, W, H, dur: segs.reduce((n, s) => n + s.dur, 0) };
}
const DOING = { run: 'running', ride: 'riding', fly: 'flying', pass: 'passing', roll: 'rolling', walk: 'walking' };
// Close-up that stays on one agreed action. Nobody claimed a direction, and the label says so.
function follow(it, W, H, u) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const k = closeUp(it, W, H), act = actionOf(it), g = H * 0.7, air = act.action === 'fly';
  drawThing(c.getContext('2d'), it.subject, W / 2, g, k, modeFor(it), 31, it.word);
  return (ctx, t) => {
    ctx.drawImage(paperLayer(W, H), 0, 0); ctx.strokeStyle = GRAPHITE; ctx.lineWidth = u * 0.35; const off = (t * W * 1.5) % (W / 4);
    for (let i = -1; i < 6; i++) { const x = i * W / 4 - off; ctx.beginPath(); ctx.moveTo(x, g + u * 2); ctx.lineTo(x + W / 7, g + u * 2.3); ctx.stroke(); }
    ctx.drawImage(c, 0, (air ? Math.sin(t * 9) * u * 3 : -Math.abs(Math.sin(t * 16)) * u * 1.6));
    label(ctx, W, H, `AGREED BY ${act.values[0].by.length} · DIRECTION NOT CLAIMED`); caption(ctx, W, H, `“${it.word}”, ${DOING[act.action]}: ${act.values[0].by.length} witnesses agreed`);
  };
}
function split(ctx, W, H, u, c, t) {
  ctx.drawImage(paperLayer(W, H), 0, 0); const tall = H > W, vs = c.values.slice(0, 2);
  vs.forEach((v, i) => {
    const x = tall ? 0 : i * W / 2, y = tall ? i * H / 2 : 0, w = tall ? W : W / 2, h = tall ? H / 2 : H, cx = x + w / 2, k = Math.min(w, h) / 260;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.globalAlpha = Math.min(1, Math.max(0, t * 4 - i * 0.6));
    if (c.attr === 'order') { const [a, b] = c.subject.split('>'), first = v.value.replace(' first', ''), second = first === a ? b : a; drawThing(ctx, first, x + w * 0.3, y + h * 0.66, k * 0.6, { stroke: INK, fill: null }, 11, first); drawThing(ctx, second, x + w * 0.7, y + h * 0.66, k * 0.6, { stroke: GRAPHITE, fill: null, dash: true }, 12, second); }
    else if (c.attr === 'present' && v.value === 'no') { ctx.fillStyle = GRAPHITE; ctx.textAlign = 'center'; ctx.font = font(u * 5, 'Kalam, cursive', 400); ctx.fillText('not there', cx, y + h * 0.5); }
    else drawThing(ctx, c.subject, c.attr === 'place' ? x + w * ({ left: 0.25, middle: 0.5, right: 0.75 }[v.value] || 0.5) : cx, y + h * 0.68, k, { stroke: INK, fill: c.attr === 'colour' ? HUE[v.value.split('+')[0]] : null }, 21 + i, c.word);
    ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.font = font(u * 4.4, 'Kalam, cursive', 400); ctx.fillText(`“${v.by[0].quote.length > 52 ? v.by[0].quote.slice(0, 50) + '…' : v.by[0].quote}”`, cx, y + h * 0.82, w * 0.88); ctx.font = font(u * 3.2); ctx.fillStyle = '#5b544a'; ctx.fillText(`said by ${v.by.length}`, cx, y + h * 0.89); ctx.restore();
  });
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.setLineDash([10, 8]); ctx.beginPath(); if (tall) { ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); } else { ctx.moveTo(W / 2, u * 10); ctx.lineTo(W / 2, H); } ctx.stroke(); ctx.setLineDash([]);
  label(ctx, W, H, 'WITNESSES DISAGREE · BOTH ARE SHOWN');
}
export function player(canvas, built, { onEnd, onTime } = {}) {
  canvas.width = built.W; canvas.height = built.H; const ctx = canvas.getContext('2d'); let raf, t0, cur = -1, music = null, stopped = false;
  const frame = now => {
    if (stopped) return; let t = (now - t0) / 1000; onTime?.(Math.min(1, t / built.dur)); let i = 0; while (i < built.segs.length && t >= built.segs[i].dur) { t -= built.segs[i].dur; i++; }
    if (i >= built.segs.length) { music?.stop(); cur = -1; return onEnd?.(); }
    const s = built.segs[i]; if (i !== cur) { built.segs[cur]?.video?.pause(); cur = i; if (s.video) { s.video.currentTime = 0; s.video.play().catch(() => {}); } music?.quiet(!!s.silent); }
    s.draw(ctx, t / s.dur); raf = requestAnimationFrame(frame);
  };
  return { play(audio = true) { stopped = false; cur = -1; music?.stop(); music = audio ? makeMusic() : null; t0 = performance.now(); raf = requestAnimationFrame(frame); return music; }, stop() { stopped = true; cancelAnimationFrame(raf); music?.stop(); built.segs.forEach(s => s.video?.pause()); }, still(i, t) { built.segs[i].draw(ctx, t); } };
}
export function exportFilm(canvas, built, onTime) {
  return new Promise((ok, no) => {
    const type = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => window.MediaRecorder?.isTypeSupported(t)); if (!type) return no(new Error('This browser cannot record video. Try Chrome or Edge.'));
    const p = player(canvas, built, { onTime, onEnd: () => setTimeout(() => rec.stop(), 150) }); p.still(0, 1); const stream = canvas.captureStream(30), music = p.play(true); for (const tr of music.stream.getAudioTracks()) stream.addTrack(tr);
    const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 4e6 }), parts = []; rec.ondataavailable = e => e.data.size && parts.push(e.data); rec.onstop = () => ok({ blob: new Blob(parts, { type }), ext: type.includes('mp4') ? 'mp4' : 'webm' }); rec.onerror = e => no(e.error); rec.start(500);
  });
}
export async function loadClips(film, key) {
  const clips = {}; await Promise.all(film.beats.filter(b => b.clip).map(async b => { try { const r = await fetch(b.clip + '?k=' + encodeURIComponent(key)); if (!r.ok) return; clips[b.id] = await videoFrom(await r.blob()); } catch {} })); return clips;
}
export const videoFrom = blob => new Promise((ok, no) => { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.onloadeddata = () => ok(v); v.onerror = () => no(new Error('clip')); v.src = URL.createObjectURL(blob); });
