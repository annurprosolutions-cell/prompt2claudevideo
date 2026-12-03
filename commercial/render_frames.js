// usage: node render_frames.js <startFrame> <endFrame> [outDir]   |  node render_frames.js preview t1 t2 ...
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = __dirname, FPS = 30;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.mjs': 'text/javascript' };
const srv = http.createServer((q, s) => {
  let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/' + (process.env.PAGE || 'scene.html');
  const f = path.join(ROOT, u); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); s.end(fs.readFileSync(f));
});
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('pageerror', (e) => console.log('PAGEERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text()));
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await p.evaluate(() => window.__ready);
  const a = process.argv.slice(2);
  if (a[0] === 'preview') {
    fs.mkdirSync('preview', { recursive: true });
    for (const t of a.slice(1)) { await p.evaluate((t) => window.__setT(t), +t); await p.screenshot({ path: `preview/t${t}.png` }); console.log('t', t); }
  } else {
    const [s, e] = [+a[0], +a[1]], out = a[2] || 'frames'; fs.mkdirSync(out, { recursive: true });
    for (let f = s; f < e; f++) {
      await p.evaluate((t) => window.__setT(t), f / FPS);
      await p.screenshot({ path: `${out}/f${String(f).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 93 });
      if (f % 60 === 0) console.log('frame', f);
    }
  }
  await b.close(); srv.close();
})();
