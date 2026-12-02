// Runs the blind viewer on the finished painting: no captions, no notes, no ledger. One small picture leaves the page.
import { auditLoop } from '../core/audit.js';
import { prepareScene, layout } from './paint.js';
const W = 960, H = 540;
export function picture(scene) { const c = document.createElement('canvas'); c.width = W; c.height = H; prepareScene(scene, W, H, { notes: false }).draw(c.getContext('2d'), 1); return c.toDataURL('image/jpeg', 0.8); }
const places = scene => layout(scene, W, H).items.map(l => ({ subject: l.it.subject, x: l.x / W * 100, y: (l.y - 55 * l.k) / H * 100 }));
export function audit(scene, api, log, ms = 22000) {
  const look = async s => { try { return (await api('look', { frame: picture(s) })).things; } catch { return null; } };
  return Promise.race([auditLoop(scene, { look, places, log }), new Promise(r => setTimeout(() => { log('AUDIT stopped: it took too long'); r({ scene, checked: false, history: [] }); }, ms))]);
}
const also = a => { const u = [...new Set(a.history.at(-1)?.unknown || [])]; return u.length ? ` It also named ${u.map(x => `“${x}”`).join(', ')}, which code could not match to anything.` : ''; };
export const auditLine = a => line(a) + also(a);
const line = a => !a.checked ? 'A blind viewer was not available, so the painting was not checked by one.' : a.clean ? `A viewer who knew nothing looked at the painting and saw nothing that nobody said.${a.history.length > 1 ? ' One thing was redrawn first.' : ''}` : `A viewer who knew nothing still saw something nobody said: ${[...a.history.at(-1).invented.map(i => i.thing), ...a.history.at(-1).colour.map(c => `${c.saw} ${c.thing}`)].join(', ')}.`;
