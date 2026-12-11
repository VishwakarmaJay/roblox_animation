// Local static server for the browser renderer, restricted to the folders it needs.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ALLOWED = ['renderer/', 'episodes/', 'creative/story-bibles/', 'assets/audio/dialogue/', 'node_modules/three/'];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };

export function startServer() {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '');
    const abs = path.resolve(ROOT, rel);
    const relNorm = path.relative(ROOT, abs).split(path.sep).join('/');
    if (relNorm.startsWith('..') || !ALLOWED.some((p) => relNorm.startsWith(p)) || !fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
      res.writeHead(404); return res.end();
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(abs)] || 'application/octet-stream' });
    fs.createReadStream(abs).pipe(res);
  });
  return new Promise((r) => server.listen(0, '127.0.0.1', () => r(server)));
}
