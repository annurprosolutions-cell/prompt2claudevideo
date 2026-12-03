// Record step-by-step usage flows (dummy data only) for each system: desktop 1440x900 + mobile 390x844@2x.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const R = '/home/user/uhei-byte', OUT = path.join(__dirname, 'shots/flow'); fs.mkdirSync(OUT, { recursive: true });
const VP = { d: { width: 1440, height: 900 }, m: { width: 390, height: 844 } }, DSF = { d: 1, m: 2 };
const only = process.argv.slice(2);
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const pick = (a) => a[Math.floor(rnd() * a.length)];
const wads = ['WAD 3A', 'WAD 3B', 'WAD 4A', 'WAD 4B', 'WAD 5A', 'WAD PALIATIF'];
function eziCSV() {
  const h = ['NAMA', 'NO. KAD PENGENALAN', 'KAD PENGENALAN', 'JANTINA', 'X', 'Y', 'Z', 'WAD', 'NO. KATIL', 'A', 'B', 'C', 'TARIKH RUJUKAN', 'ADAKAH PESAKIT MELAKSANAKAN IBADAH SOLAT', 'CARA SOLAT PESAKIT', 'TARIKH SUSULAN 1', 'TARIKH SUSULAN 2', 'TARIKH SUSULAN 3', 'TARIKH SUSULAN 4', 'TARIKH SUSULAN 5'];
  const rows = [h.join(',')];
  for (let i = 0; i < 240; i++) {
    const m = 1 + Math.floor(rnd() * 11), day = 1 + Math.floor(rnd() * 27), n = Math.floor(rnd() * 4);
    const s = [0, 1, 2, 3, 4].map((k) => (k < n ? `${Math.min(28, day + k * 2)}/${Math.min(12, m + (k > 1 ? 1 : 0))}/2026` : ''));
    rows.push([`PESAKIT CONTOH ${String(i + 1).padStart(2, '0')}`, '', '9001011451' + String(i).padStart(2, '0'), pick(['LELAKI', 'WANITA', 'WANITA']), '', '', '', pick(wads), i + 1, '', '', '', `${day}/${m}/2026`, pick(['YA', 'YA', 'YA', 'TIDAK']), pick(['BERDIRI', 'DUDUK', 'BERBARING', 'DUDUK']), ...s].join(','));
  }
  return rows.join('\n');
}
function surauCSV() {
  const q = ['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7', 'Q8', 'Q9', 'Q10']; const rooms = ['Surau Aras 1', 'Surau Aras 3', 'Surau Klinik Onkologi', 'Bilik Solat Wad Paliatif', 'Surau Staf'];
  const rows = ['ID,Bilik,Tarikh,Masa,Skor,SkorPenuh,' + q.join(',')];
  for (let i = 0; i < 38; i++) { const m = 1 + Math.floor(rnd() * 11), d = 1 + Math.floor(rnd() * 27); const ans = q.map(() => (rnd() > .15 ? 'ADA' : 'TIADA'));
    rows.push([i + 1, pick(rooms), `2026-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, `${String(8 + Math.floor(rnd() * 9)).padStart(2, '0')}:${pick(['05', '30', '45'])}`, ans.filter((a) => a === 'ADA').length * 2, 20, ...ans].join(',')); }
  return rows.join('\n');
}
const nexusProg = 'Nama Program,Tarikh,Hari,Masa Mula,Masa Akhir,Lokasi,Penerangan\nKursus Asas Hospital Mesra Ibadah,10 Disember 2026,Khamis,08:30,16:30,Dewan Seminar IKN,Kursus asas untuk semua petugas baharu.\nBengkel Fardhu Ain Pesakit,17 Disember 2026,Khamis,09:00,13:00,Bilik Latihan 2,Panduan ibadah asas untuk pesakit.\n';
const nexusCfg = 'Jabatan,Jawatan\nJabatan Farmasi,Pegawai Farmasi\nJabatan Onkologi,Jururawat\nUnit Hal Ehwal Islam,Pegawai Perubatan\n';
const surauRef = 'ID,Nama\n1,Surau Aras 1\n2,Surau Aras 3\n3,Surau Klinik Onkologi\n';
const eziDrop = 'Kategori,Pilihan\nWAD,WAD 3A\nWAD,WAD 3B\nWAD,WAD 4A\n';

async function routeG(p, csv) {
  await p.route(/(docs|script)\.google\.com|googleusercontent|postimg/, (r) => {
    const u = r.request().url();
    if (/postimg/.test(u)) { const f = /1XyKdbY5/.test(u) ? 'ikn.png' : 'surau.jpg'; return r.fulfill({ body: fs.readFileSync(path.join(__dirname, 'logos', f)), contentType: f.endsWith('png') ? 'image/png' : 'image/jpeg' }); }
    if (/script\.google\.com/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: '{"status":"success","result":"success"}', headers: { 'access-control-allow-origin': '*' } });
    return r.fulfill({ status: 200, contentType: 'text/csv', body: csv(u), headers: { 'access-control-allow-origin': '*' } });
  });
}
async function fillAll(p, root) {
  const els = await p.$$(`${root} input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=submit]), ${root} select, ${root} textarea`);
  for (const e of els) {
    if (!(await e.isVisible())) continue;
    const tag = await e.evaluate((n) => n.tagName), type = (await e.getAttribute('type')) || '', id = ((await e.getAttribute('id')) || '').toLowerCase(), ph = ((await e.getAttribute('placeholder')) || '').toLowerCase();
    try {
      if (tag === 'SELECT') { const n = await e.evaluate((s) => s.options.length); if (n > 1) await e.selectOption({ index: 1 }); }
      else if (tag === 'TEXTAREA') await e.fill('Contoh keterangan ringkas untuk paparan demo.');
      else if (type === 'date') await e.fill('2026-12-10'); else if (type === 'time') await e.fill('10:30');
      else if (type === 'email' || /emel|email/.test(id)) await e.fill('contoh@emel.com');
      else if (type === 'tel' || /tel|phone/.test(id)) await e.fill('0123456789');
      else if (/ic|kad/.test(id) || /ic|kad/.test(ph)) await e.fill('900101145123');
      else if (/katil/.test(id) || /katil/.test(ph)) await e.fill('12');
      else if (type === 'number' || /umur/.test(id)) await e.fill('52');
      else if (type !== 'password') await e.fill('PESAKIT CONTOH 01');
    } catch (err) {}
  }
}
const VIS = (sel) => `${sel} >> visible=true`;

async function run(key, k, steps, opts) {
  const b = opts.b; const ctx = await b.newContext({ viewport: VP[k], deviceScaleFactor: DSF[k], isMobile: k === 'm', hasTouch: k === 'm', acceptDownloads: false });
  const p = await ctx.newPage(); await opts.setup(p, k);
  await p.goto(opts.url, { waitUntil: 'networkidle' }); await p.waitForTimeout(opts.wait || 1800);
  const flow = [];
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i];
    if (s.pre) await s.pre(p, k); await p.waitForTimeout(500);
    await p.screenshot({ path: `${OUT}/${key}-${k}-${i}.png` });
    let tgt = null;
    if (s.click) {
      const loc = p.locator(s.click).locator('visible=true').first();
      try { await loc.scrollIntoViewIfNeeded({ timeout: 2000 }); } catch (e) {}
      const bb = await loc.boundingBox().catch(() => null);
      if (bb) tgt = [(bb.x + bb.width / 2) / VP[k].width, (bb.y + bb.height / 2) / VP[k].height];
      await loc.click({ timeout: 4000 }).catch((e) => console.log(key, k, i, 'click fail', e.message.slice(0, 80)));
      await p.waitForTimeout(900);
    }
    flow.push(tgt);
  }
  await ctx.close(); return flow;
}

(async () => {
  const b = await chromium.launch(); const flows = {};
  const want = (k) => !only.length || only.includes(k);
  const apps = {
    ezi: { url: 'file://' + R + '/eziarahihsan/index.html', setup: (p) => routeG(p, (u) => (/gid=64524085/.test(u) ? 'demo123\n' : /gid=1384943887/.test(u) ? eziDrop : eziCSV())),
      steps: [
        { click: '#btnTabBorang' },
        { pre: async (p) => { await p.fill('#adminPasswordInput', 'demo123'); await p.click('#btnVerifyPassword'); await p.waitForTimeout(1500); await fillAll(p, '#rekodForm'); await p.evaluate(() => window.scrollTo(0, 0)); }, click: '#btnSubTabDatabase' },
        { pre: async (p) => { await p.waitForTimeout(800); } } ] },
    nexus: { url: 'file://' + R + '/nexus-ihsan/NEXUS IHSAN/index.html', setup: (p) => routeG(p, (u) => (/gid=553481558/.test(u) ? nexusProg : /gid=1373588222/.test(u) ? nexusCfg : 'x\n')),
      steps: [ { click: 'text=Pendaftaran Program' },
        { pre: async (p) => { await fillAll(p, '#registrationForm'); await p.waitForTimeout(500); }, click: '#registrationForm button[type=submit]' },
        { pre: async (p) => { await p.waitForTimeout(800); } } ] },
    surau: { url: 'file://' + R + '/suraucare_hmi/index.html', setup: (p) => routeG(p, (u) => (/gid=/.test(u) ? surauRef : surauCSV())),
      steps: [ { click: 'button:has-text("Maklumbalas")' },
        { pre: async (p) => { await fillAll(p, '#formMaklumbalas'); }, click: '#formMaklumbalas button[type=submit]' },
        { pre: async (p) => { await p.waitForTimeout(800); } } ] },
    orient: { url: 'file://' + __dirname + '/mock/e-orientasi.html', setup: async () => {},
      steps: [ { click: '#start' },
        { pre: async (p) => { for (const c of await p.$$('.chk')) { await c.click(); await p.waitForTimeout(120); } }, click: '#done' },
        { pre: async (p) => { await p.waitForTimeout(300); } } ] },
  };
  for (const [key, a] of Object.entries(apps)) {
    if (!want(key)) continue; flows[key] = {};
    for (const k of ['d', 'm']) flows[key][k] = await run(key, k, a.steps, { ...a, b });
    console.log('done', key, JSON.stringify(flows[key]));
  }
  // ---- SyuraDocs
  if (want('syura')) {
    const SR = R + '/syuradoc'; flows.syura = {};
    const csp = /Content-Security-Policy: (.*)/.exec(fs.readFileSync(SR + '/_headers', 'utf8'))[1];
    const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/json' };
    const srv = http.createServer((req, res) => { const f = path.join(SR, req.url.split('?')[0] === '/' ? 'index.html' : decodeURIComponent(req.url.split('?')[0]));
      if (!f.startsWith(SR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Content-Security-Policy': csp }); res.end(fs.readFileSync(f)); });
    await new Promise((r) => srv.listen(0, r)); const base = 'http://localhost:' + srv.address().port;
    const GIS = `window.google={accounts:{id:{initialize(o){window.__cb=o.callback},renderButton(el){const b=document.createElement('button');b.textContent='Sign in';b.id='fake-google';b.onclick=()=>window.__cb({credential:'x'});el.appendChild(b)},prompt(){},disableAutoSelect(){}}}};`;
    const me = { email: 'setiausaha@contoh.my', name: 'Setiausaha Mesyuarat', position: 'Setiausaha', role: 'Setiausaha' };
    const settings = { app_name: 'SyuraDocs', meeting_types: [], meeting_series: ['Mesyuarat Jawatankuasa HMI IKN'], max_upload_mb: 20 };
    const mt = (id, title, date, status, venue) => ({ id, title, series: title, bil: 4, tahun: 2026, date, start_time: '10:00', end_time: '12:30', venue, online_link: '', pengerusi_email: 'p@contoh.my', pengerusi_name: 'Dr. Pengerusi', status, member_count: 14, my_attendance: 'Hadir' });
    const meetings = [mt('M1', 'Mesyuarat Jawatankuasa HMI IKN Bil. 4/2026', '2026-12-10', 'Dijadualkan', 'Bilik Mesyuarat Utama'), mt('M2', 'Mesyuarat Pengurusan Kualiti HMI IKN Bil. 3/2026', '2026-12-17', 'Dijadualkan', 'Dewan Seminar'), mt('M3', 'Mesyuarat Jawatankuasa HMI IKN Bil. 3/2026', '2026-11-12', 'Selesai', 'Bilik Mesyuarat Utama')];
    const agenda = [['Pengesahan Minit Mesyuarat Lepas', 'Pengesahan'], ['Perkara Berbangkit', 'Makluman'], ['Laporan Prestasi Program HMI', 'Perbincangan'], ['Cadangan Latihan Petugas', 'Perbincangan'], ['Hal-hal Lain', 'Makluman']].map(([title, category], i) => ({ id: 'a' + i, seq: i + 1, title, category, status: 'Belum' }));
    const members = ['Dr. Pengerusi', 'Setiausaha Mesyuarat', 'Pn. Ahli Satu', 'En. Ahli Dua', 'Cik Ahli Tiga'].map((name, i) => ({ email: 'a' + i + '@contoh.my', name, position: 'Ahli', attendance: i < 3 ? 'Hadir' : 'Belum Jawab', is_chair: i === 0 }));
    for (const k of ['d', 'm']) {
      const ctx = await b.newContext({ viewport: VP[k], deviceScaleFactor: DSF[k], isMobile: k === 'm', hasTouch: k === 'm' }), p = await ctx.newPage();
      await p.route(/script\.google\.com/, async (r) => { let body = {}; try { body = JSON.parse(r.request().postData() || '{}'); } catch (e) {} const ok = (d) => ({ ok: true, data: d }); const A = body.action;
        const d = A === 'auth.login' ? ok({ token: 'tok' + 'x'.repeat(40), user: me, settings }) : A === 'me.get' ? ok({ user: me, settings }) : A === 'meetings.list' ? ok({ meetings })
          : A === 'meetings.get' ? ok({ ...meetings[0], materials: [{ id: 'f1', name: 'Kertas Kerja HMI 2026.pdf', size: 120000 }, { id: 'f2', name: 'Laporan Prestasi Q3.pdf', size: 90000 }], members, agenda }) : A === 'ping' ? ok({ pong: true }) : ok({ items: [], actions: [], meetings: [], users: [], list: [] });
        r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) }); });
      await p.route(/accounts\.google\.com\/gsi\/client/, (r) => r.fulfill({ contentType: 'text/javascript', body: GIS }));
      await p.goto(base + '/', { waitUntil: 'networkidle' }); await p.waitForTimeout(1000);
      const steps = [ { click: '#fake-google' }, { pre: async () => { await p.waitForTimeout(1800); }, click: '.mcard' }, { pre: async () => { await p.waitForTimeout(1800); } } ];
      const flow = [];
      for (let i = 0; i < steps.length; i++) { const s = steps[i]; if (s.pre) await s.pre(); await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/syura-${k}-${i}.png` }); let tgt = null;
        if (s.click) { const loc = p.locator(s.click).locator('visible=true').first(); const bb = await loc.boundingBox().catch(() => null); if (bb) tgt = [(bb.x + bb.width / 2) / VP[k].width, (bb.y + bb.height / 2) / VP[k].height]; await loc.click({ timeout: 4000 }).catch((e) => console.log('syura click fail', e.message.slice(0, 60))); await p.waitForTimeout(900); }
        flow.push(tgt); }
      flows.syura[k] = flow; await ctx.close();
    }
    srv.close(); console.log('done syura', JSON.stringify(flows.syura));
  }
  const fp = path.join(__dirname, 'shots/flow/flow.json'); const old = fs.existsSync(fp) ? JSON.parse(fs.readFileSync(fp)) : {};
  fs.writeFileSync(fp, JSON.stringify({ ...old, ...flows }, null, 1)); await b.close();
})();
