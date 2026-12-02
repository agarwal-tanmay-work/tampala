// One command, no install: `node server.mjs`
import http from 'node:http'; import fs from 'node:fs/promises'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
for (const f of ['.env', '.env.local']) try { process.loadEnvFile(f); } catch {}
const { default: api } = await import('./lib/handler.js');
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.txt': 'text/plain' };
http.createServer(async (req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  if (p.startsWith('/api/')) return api(req, res);
  let f = path.normalize(path.join(root, p === '/' ? 'index.html' : p)); if (!f.startsWith(root)) { res.statusCode = 403; return res.end(); }
  if (!path.extname(f)) f += '.html';
  try { const d = await fs.readFile(f); res.setHeader('content-type', T[path.extname(f)] || 'application/octet-stream'); res.end(d); } catch { res.statusCode = 404; res.end('Not found'); }
}).listen(process.env.PORT || 3000, () => console.log('Tampala on http://localhost:' + (process.env.PORT || 3000)));
