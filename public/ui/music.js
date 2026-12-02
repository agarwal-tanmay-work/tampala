// Music made in code: a slow plucked pattern that falls silent on blank paper.
export function makeMusic() {
  const ac = new (window.AudioContext || window.webkitAudioContext)(), out = ac.createGain(), dest = ac.createMediaStreamDestination(); ac.resume?.();
  out.gain.value = 0.22; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200; out.connect(lp); lp.connect(ac.destination); lp.connect(dest);
  const scale = [220, 247.5, 277.2, 330, 371.2, 440, 495, 554.4], chords = [[0, 2, 3], [1, 3, 5], [0, 3, 4], [2, 4, 5]]; let i = 0;
  const pluck = (f, t, g = 0.5) => { const o = ac.createOscillator(), e = ac.createGain(); o.type = 'triangle'; o.frequency.value = f; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + 0.012); e.gain.exponentialRampToValueAtTime(0.001, t + 1.6); o.connect(e); e.connect(out); o.start(t); o.stop(t + 1.7); };
  const step = () => { const t = ac.currentTime + 0.03, c = chords[Math.floor(i / 8) % 4]; pluck(scale[c[i % 3] + (i % 8 === 5 ? 2 : 0)] * (i % 4 === 2 ? 2 : 1), t, i % 8 ? 0.35 : 0.5); if (i % 8 === 0) pluck(scale[c[0]] / 2, t, 0.6); i++; };
  step(); const h = setInterval(step, 340);
  return { stream: dest.stream, quiet: q => out.gain.setTargetAtTime(q ? 0.0001 : 0.22, ac.currentTime, 0.25), stop: () => { clearInterval(h); out.gain.setTargetAtTime(0, ac.currentTime, 0.1); setTimeout(() => ac.close().catch(() => {}), 500); } };
}
