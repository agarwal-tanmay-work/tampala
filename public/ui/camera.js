// Camera on the phone. Measures sharpness, brightness and motion here; only a short clip and 4 small frames leave it.
export async function openCamera(video) {
  const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 960 }, height: { ideal: 540 } }, audio: false });
  video.srcObject = s; video.muted = true; video.playsInline = true; await video.play(); return s;
}
export const closeCamera = s => s?.getTracks().forEach(t => t.stop());
export function measure(frames) { // frames: ImageData[] same size. Returns brightness 0-255 (mean, brightest 5%, darkest 5%), sharpness (laplacian spread), motion (mean frame change)
  const gray = frames.map(f => { const g = new Float32Array(f.width * f.height); for (let i = 0; i < g.length; i++) g[i] = 0.299 * f.data[i * 4] + 0.587 * f.data[i * 4 + 1] + 0.114 * f.data[i * 4 + 2]; return g; });
  const w = frames[0].width, h = frames[0].height, n = w * h; let bright = 0, sharp = 0, motion = 0, hi = 0, lo = 0;
  gray.forEach((g, k) => {
    let s = 0, m = 0, v = 0, c = 0; for (let i = 0; i < n; i++) s += g[i]; bright += s / n; const sorted = Float32Array.from(g).sort(); hi += sorted[Math.floor(n * 0.95)]; lo += sorted[Math.floor(n * 0.05)];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, L = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w]; m += L; v += L * L; c++; } sharp += v / c - (m / c) ** 2;
    if (k) { let d = 0; for (let i = 0; i < n; i++) d += Math.abs(g[i] - gray[k - 1][i]); motion += d / n; }
  });
  const k = gray.length; return { brightness: bright / k, hi: hi / k, lo: lo / k, sharpness: sharp / k, motion: k > 1 ? motion / (k - 1) : 0 };
}
export async function record(stream, video, ms = 5000, onTick) {
  const type = ['video/mp4', 'video/webm;codecs=vp8', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)); const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 900000 }), parts = []; rec.ondataavailable = e => e.data.size && parts.push(e.data);
  const c = document.createElement('canvas'); c.width = 160; c.height = 90; const cx = c.getContext('2d', { willReadFrequently: true }), big = document.createElement('canvas'); big.width = 320; big.height = 180; const bx = big.getContext('2d');
  const data = [], frames = [], t0 = performance.now(); const done = new Promise(r => rec.onstop = r); rec.start();
  let next = 300; await new Promise(res => { const f = () => { const t = performance.now() - t0; onTick?.(Math.min(1, t / ms)); if (t >= next) { next += 450; cx.drawImage(video, 0, 0, 160, 90); data.push(cx.getImageData(0, 0, 160, 90)); if (frames.length < 4 && data.length % 2 === 1) { bx.drawImage(video, 0, 0, 320, 180); frames.push(big.toDataURL('image/jpeg', 0.6)); } } t < ms ? setTimeout(f, 60) : res(); }; f(); });
  rec.stop(); await done; const blob = new Blob(parts, { type: type.split(';')[0] });
  return { blob, metrics: measure(data), frames, dataUrl: await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); }) };
}
