// The director. Pure functions over room state, so it can be simulated and tested.
export const EXPIRE_MS = 45000, MAX_RETAKES = 2, AWAY_MS = 12000, MAX_PHONES = 3;
export const LIMITS = { dark: 60, bright: 215, blur: 18, shake: 38 };
// One fixable reason, most useful first. Light is judged by the brightest and darkest 5% of the frame, not its average,
// so a close-up is not rejected because of someone's skin tone or clothes.
export function measureReason(m) {
  if (!m || ![m.hi, m.lo, m.sharpness, m.motion].every(Number.isFinite)) return 'We could not read that clip. Please film it again.';
  if (m.hi < LIMITS.dark) return 'Too dark. Turn toward the light.';
  if (m.lo > LIMITS.bright) return 'Too bright. Point away from the light.';
  if (m.motion > LIMITS.shake) return 'Too shaky. Hold the phone with both hands.';
  if (m.sharpness < LIMITS.blur) return 'Blurry. Tap to focus and hold still.';
  return null;
}
export const available = (p, now) => !!(p.consent && !p.stopped && p.canFilm && now - p.seen < AWAY_MS);
export function tick(room, now) {
  const log = [], phones = Object.values(room.phones || {});
  for (const s of room.shots) {
    if (s.status === 'assigned') {
      const p = room.phones[s.phone];
      if (now > s.expires || !p || p.stopped) {
        log.push(`“${s.title}”: phone ${p?.tag ?? '?'} timed out or stopped, reassigning`);
        (s.triedBy ||= []).push(s.phone); s.status = 'open'; s.phone = null; s.retakes = 0;
      }
    }
    if (s.beatState === 'over' && s.status !== 'filmed' && s.status !== 'missed') { log.push(`“${s.title}” is over and nobody filmed it`); s.status = 'missed'; s.phone = null; }
  }
  for (const s of room.shots) {
    if (s.status !== 'open' || s.beatState !== 'live') continue;
    const busy = new Set(room.shots.filter(x => x.status === 'assigned').map(x => x.phone));
    const free = phones.filter(p => available(p, now) && !busy.has(p.id));
    // Fair by availability: fewest shots given, then longest waiting. Nothing about quality or the person.
    const fresh = free.filter(p => !(s.triedBy || []).includes(p.id)), pool = fresh.length ? fresh : free;
    if (!pool.length) continue;
    pool.sort((a, b) => (a.given || 0) - (b.given || 0) || (a.lastGiven || 0) - (b.lastGiven || 0) || a.joined - b.joined);
    const p = pool[0];
    Object.assign(s, { status: 'assigned', phone: p.id, expires: now + EXPIRE_MS, retakes: 0 });
    p.given = (p.given || 0) + 1; p.lastGiven = now;
    log.push(`FILM “${s.title}” → phone ${p.tag}`);
  }
  return log;
}
export function submit(room, shotId, phoneId, verdict, now) { // verdict: {ok, reason}
  const s = room.shots.find(x => x.id === shotId);
  if (!s || s.status !== 'assigned' || s.phone !== phoneId) return { ok: false, gone: true, reason: 'This shot went to someone else. Thank you!' };
  if (verdict.ok) { s.status = 'filmed'; return { ok: true }; }
  s.retakes = (s.retakes || 0) + 1;
  if (s.retakes > MAX_RETAKES) {
    (s.triedBy ||= []).push(phoneId);
    Object.assign(s, { status: new Set(s.triedBy).size >= MAX_PHONES ? 'missed' : 'open', phone: null, retakes: 0 });
    return { ok: false, gone: true, reason: 'Thanks, we will try another angle.' };
  }
  s.expires = now + EXPIRE_MS;
  return { ok: false, reason: verdict.reason, left: MAX_RETAKES - s.retakes + 1 };
}
// One action per gap.
export function decide(shot, { witnesses, support }) {
  if (shot.status === 'filmed') return { action: 'PLAY', why: 'we have the clip' };
  if (shot.status !== 'missed' && shot.beatState !== 'over') return { action: 'FILM', why: shot.beatState === 'live' ? 'it is happening now' : 'it has not happened yet' };
  if (witnesses.some(w => !w.done)) return { action: 'REMEMBER', why: 'it is over, and a witness is still to be asked' };
  if (support > 0) return { action: 'PAINT', why: `witnesses gave ${support} detail${support > 1 ? 's' : ''}` };
  return { action: 'BLANK', why: 'no film and no memory' };
}
