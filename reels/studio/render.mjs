// Renders a reel page frame by frame in headless Chrome.  node render.mjs <reel> stills 1.2,5,9   |   node render.mjs <reel> video
import http from 'http'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { spawn } from 'child_process'; import { fileURLToPath } from 'url'; import { createRequire } from 'module';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..'), [, , reel, mode, list] = process.argv;
const FPS = 30, WORKERS = mode === 'video' ? 3 : 1, out = path.join(here, '../work', reel, mode === 'video' ? 'frames' : 'stills');
const { DURATION } = createRequire(import.meta.url)('./' + reel + '.js');
const chrome = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
if (!(mode === 'video' && list)) fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const frames = mode === 'video' && list ? list.split(',').flatMap(r => { const [a, b] = r.split('-').map(v => Math.round(v * FPS)); return Array.from({ length: b - a }, (_, i) => a + i); }) /* only these seconds, e.g. 3-4.5,9-10 */ : mode === 'video' ? Array.from({ length: Math.round(DURATION * FPS) }, (_, i) => i) : list.split(',').map(t => Math.round(+t * FPS));
let next = 0, done = 0, t0 = Date.now(); const kids = [], temps = [];
const end = code => { kids.forEach(k => k.kill()); server.close(); setTimeout(() => { temps.forEach(d => { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }); process.exit(code); }, 600); };
const server = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x');
  if (u.pathname === '/next') { r.end(String(next < frames.length ? frames[next++] : -1)); return; }
  if (u.pathname === '/error') { let b = ''; q.on('data', d => b += d).on('end', () => { console.log('PAGE ERROR', b); r.end(); end(1); }); return; }
  if (u.pathname === '/frame') { const b = []; q.on('data', d => b.push(d)).on('end', () => { fs.writeFileSync(path.join(out, String(u.searchParams.get('n')).padStart(5, '0') + '.jpg'), Buffer.concat(b)); r.end(); if (++done % 150 === 0) console.log(done, '/', frames.length, ((Date.now() - t0) / 1000 | 0) + 's'); if (done === frames.length) { console.log('done', done, 'frames in', ((Date.now() - t0) / 1000).toFixed(1) + 's'); end(0); } }); return; }
  const f = path.resolve(root, '.' + decodeURIComponent(u.pathname));
  if (!/[\\/](reels[\\/]studio|reels[\\/]work|pet-lab)[\\/]/.test(f) || !fs.existsSync(f)) { r.statusCode = 404; r.end(); return; }
  r.setHeader('content-type', f.endsWith('.jpg') ? 'image/jpeg' : f.endsWith('.html') ? 'text/html; charset=utf-8' : 'text/javascript; charset=utf-8'); r.end(fs.readFileSync(f));
}).listen(0, '127.0.0.1', () => {
  for (let i = 0; i < WORKERS; i++) { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-')); temps.push(d); kids.push(spawn(chrome, ['--headless=new', '--user-data-dir=' + d, '--no-first-run', '--disable-extensions', '--disable-background-timer-throttling', `http://127.0.0.1:${server.address().port}/reels/studio/player.html?reel=${reel}`], { stdio: 'ignore' })); }
});
setTimeout(() => { console.log('too slow, stopped at', done); end(1); }, mode === 'video' ? 540000 : 60000);
