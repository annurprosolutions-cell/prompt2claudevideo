// Capture 3D-texture screenshots of the 5 systems (desktop + mobile) using DUMMY data only.
// All requests to Google (Sheets / Apps Script) are intercepted and answered with synthetic data.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const R = '/home/user/uhei-byte';
const OUT = path.join(__dirname, 'shots');
const VP = { d: { width: 1440, height: 900 }, m: { width: 390, height: 844 } };

// ---------- dummy datasets ----------
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = (a) => a[Math.floor(rnd() * a.length)];
const wads = ['WAD 3A', 'WAD 3B', 'WAD 4A', 'WAD 4B', 'WAD 5A', 'WAD PALIATIF', 'WAD DAYCARE'];
function eziCSV() {
  const h = ['NAMA', 'NO. KAD PENGENALAN', 'KAD PENGENALAN', 'JANTINA', 'X', 'Y', 'Z', 'WAD', 'NO. KATIL', 'A', 'B', 'C', 'TARIKH RUJUKAN',
    'ADAKAH PESAKIT MELAKSANAKAN IBADAH SOLAT', 'CARA SOLAT PESAKIT', 'TARIKH SUSULAN 1', 'TARIKH SUSULAN 2', 'TARIKH SUSULAN 3', 'TARIKH SUSULAN 4', 'TARIKH SUSULAN 5'];
  const rows = [h.join(',')];
  const d = (m, day) => `${day}/${m}/2026`;
  for (let i = 0; i < 240; i++) {
    const m = 1 + Math.floor(rnd() * 11), day = 1 + Math.floor(rnd() * 27), n = Math.floor(rnd() * 4);
    const s = [0, 1, 2, 3, 4].map((k) => (k < n ? d(Math.min(12, m + (k > 1 ? 1 : 0)), Math.min(28, day + k * 2)) : ''));
    rows.push([`PESAKIT ${i + 1}`, '', '', pick(['LELAKI', 'WANITA', 'WANITA']), '', '', '', pick(wads), i + 1, '', '', '', d(m, day),
      pick(['YA', 'YA', 'YA', 'TIDAK']), pick(['BERDIRI', 'DUDUK', 'BERBARING', 'DUDUK']), ...s].join(','));
  }
  return rows.join('\n');
}
function surauCSV() {
  const q = ['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7', 'Q8', 'Q9', 'Q10'];
  const rooms = ['Surau Aras 1', 'Surau Aras 3', 'Surau Klinik Onkologi', 'Bilik Solat Wad Paliatif', 'Surau Staf'];
  const rows = ['ID,Bilik,Tarikh,Masa,Skor,SkorPenuh,' + q.join(',')];
  for (let i = 0; i < 38; i++) {
    const m = 1 + Math.floor(rnd() * 11), d = 1 + Math.floor(rnd() * 27);
    const ans = q.map(() => (rnd() > 0.15 ? 'ADA' : 'TIADA'));
    const skor = ans.filter((a) => a === 'ADA').length * 2;
    rows.push([i + 1, pick(rooms), `2026-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, `${String(8 + Math.floor(rnd() * 9)).padStart(2, '0')}:${pick(['05', '30', '45'])}`, skor, 20, ...ans].join(','));
  }
  return rows.join('\n');
}
const nexusProg = 'ID,Nama Program,Tarikh,Masa Mula,Masa Akhir,Tempat,Kuota\n1,Kursus Asas HMI,2026-12-10,08:30,16:30,Dewan Seminar IKN,60\n2,Bengkel Fardhu Ain Pesakit,2026-12-17,09:00,13:00,Bilik Latihan 2,40\n';

async function route(p, extra = {}) {
  await p.route(/(docs|script)\.google\.com|googleusercontent|postimg/, (r) => {
    const u = r.request().url();
    if (/postimg/.test(u)) { // serve downloaded logos offline
      const f = /1XyKdbY5/.test(u) ? 'ikn.png' : 'surau.jpg';
      return r.fulfill({ body: fs.readFileSync(path.join(__dirname, 'logos', f)), contentType: f.endsWith('png') ? 'image/png' : 'image/jpeg' });
    }
    if (/script\.google\.com/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: '{"status":"success"}', headers: { 'access-control-allow-origin': '*' } });
    const body = extra.csv ? extra.csv(u) : 'x\n';
    return r.fulfill({ status: 200, contentType: 'text/csv', body, headers: { 'access-control-allow-origin': '*' } });
  });
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch();
  const ctxFor = (k) => b.newContext({ viewport: VP[k], deviceScaleFactor: 2, isMobile: k === 'm', hasTouch: k === 'm' });

  for (const k of ['d', 'm']) {
    // e-Ziarah: dashboard with dummy stats
    let c = await ctxFor(k), p = await c.newPage(); await route(p, { csv: () => eziCSV() });
    await p.goto('file://' + R + '/eziarahihsan/index.html', { waitUntil: 'networkidle' }); await p.waitForTimeout(2500);
    await p.screenshot({ path: `${OUT}/ezi-${k}.png` }); await c.close();

    // SurauCare: dashboard with dummy ratings
    c = await ctxFor(k); p = await c.newPage(); await route(p, { csv: (u) => (/gid=/.test(u) ? 'ID,Nama\n1,Surau Aras 1\n2,Surau Aras 3\n3,Surau Klinik Onkologi\n' : surauCSV()) });
    await p.goto('file://' + R + '/suraucare_hmi/index.html', { waitUntil: 'networkidle' }); await p.waitForTimeout(2500);
    await p.screenshot({ path: `${OUT}/surau-${k}.png` }); await c.close();

    // Nexus Ihsan: main menu
    c = await ctxFor(k); p = await c.newPage(); await route(p, { csv: (u) => (/gid=553481558/.test(u) ? nexusProg : 'x\n') });
    await p.goto('file://' + R + '/nexus-ihsan/NEXUS IHSAN/index.html', { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
    await p.screenshot({ path: `${OUT}/nexus-${k}.png` }); await c.close();
  }

  // SyuraDocs via local server + mocked API + mocked Google sign-in
  const SR = R + '/syuradoc';
  const csp = /Content-Security-Policy: (.*)/.exec(fs.readFileSync(SR + '/_headers', 'utf8'))[1];
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/json' };
  const srv = http.createServer((req, res) => {
    const f = path.join(SR, req.url.split('?')[0] === '/' ? 'index.html' : decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(SR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Content-Security-Policy': csp }); res.end(fs.readFileSync(f));
  });
  await new Promise((r) => srv.listen(0, r));
  const base = 'http://localhost:' + srv.address().port;
  const GIS = `window.google={accounts:{id:{initialize(o){window.__cb=o.callback},renderButton(el){const b=document.createElement('button');b.textContent='Sign in';b.id='fake-google';b.onclick=()=>window.__cb({credential:'x'});el.appendChild(b)},prompt(){},disableAutoSelect(){}}}};`;
  const me = { email: 'setiausaha@contoh.my', name: 'Setiausaha Mesyuarat', position: 'Setiausaha', role: 'Setiausaha' };
  const settings = { app_name: 'SyuraDocs', meeting_types: [], meeting_series: ['Mesyuarat Jawatankuasa HMI IKN', 'Mesyuarat Pengurusan Kualiti HMI IKN'], max_upload_mb: 20 };
  const mt = (id, title, date, status, venue) => ({ id, title, series: title, bil: 4, tahun: 2026, date, start_time: '10:00', end_time: '12:30', venue, online_link: '', pengerusi_email: 'p@contoh.my', pengerusi_name: 'Dr. Pengerusi', status, member_count: 14, my_attendance: 'Hadir' });
  const meetings = [
    mt('M1', 'Mesyuarat Jawatankuasa HMI IKN Bil. 4/2026', '2026-12-10', 'Dijadualkan', 'Bilik Mesyuarat Utama'),
    mt('M2', 'Mesyuarat Pengurusan Kualiti HMI IKN Bil. 3/2026', '2026-12-17', 'Dijadualkan', 'Dewan Seminar'),
    mt('M3', 'Mesyuarat Jawatankuasa HMI IKN Bil. 3/2026', '2026-11-12', 'Selesai', 'Bilik Mesyuarat Utama'),
    mt('M4', 'Mesyuarat Pengurusan Kualiti HMI IKN Bil. 2/2026', '2026-10-15', 'Selesai', 'Dewan Seminar'),
  ];
  for (const k of ['d', 'm']) {
    const c = await ctxFor(k), p = await c.newPage();
    await p.route(/script\.google\.com/, async (r) => {
      let body = {}; try { body = JSON.parse(r.request().postData() || '{}'); } catch (e) {}
      const ok = (d) => ({ ok: true, data: d });
      const A = body.action;
      const d = A === 'auth.login' ? ok({ token: 'tok' + 'x'.repeat(40), user: me, settings }) : A === 'me.get' ? ok({ user: me, settings })
        : A === 'meetings.list' ? ok({ meetings }) : A === 'ping' ? ok({ pong: true }) : ok({ items: [], actions: [], meetings: [], users: [], list: [] });
      r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    });
    await p.route(/accounts\.google\.com\/gsi\/client/, (r) => r.fulfill({ contentType: 'text/javascript', body: GIS }));
    await p.goto(base + '/', { waitUntil: 'networkidle' }); await p.waitForTimeout(800);
    await p.screenshot({ path: `${OUT}/syura-login-${k}.png` });
    const btn = await p.$('#fake-google'); if (btn) { await btn.click(); await p.waitForTimeout(2500); }
    await p.screenshot({ path: `${OUT}/syura-${k}.png` }); await c.close();
  }
  srv.close();

  // LearnIhsan (public site)
  for (const k of ['d', 'm']) {
    const c = await ctxFor(k), p = await c.newPage();
    try { await p.goto('https://www.learnihsan.com/', { waitUntil: 'networkidle', timeout: 30000 }); await p.waitForTimeout(2500); await p.screenshot({ path: `${OUT}/learn-${k}.png` }); }
    catch (e) { console.log('learnihsan fail', k, e.message.slice(0, 80)); }
    await c.close();
  }
  await b.close();
})();
