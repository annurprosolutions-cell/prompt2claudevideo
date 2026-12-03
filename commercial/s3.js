import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';

const W = 1920, H = 1080;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x) => 1 - Math.pow(1 - clamp(x), 3);
const easeIO = (x) => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const lerp = (a, b, k) => a + (b - a) * k;
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R = rng(42);

// ------------------------------------------------------------------ content
const SYS = [
  { key: 'ezi',    acc: '#4f8ff7', name: 'e-Ziarah Ihsan', sub: 'Sistem pengurusan rekod ziarah pesakit', steps: ['Papar statistik pesakit', 'Daftar rekod ziarah', 'Semak pangkalan data'] },
  { key: 'nexus',  acc: '#f0c85a', name: 'Nexus Ihsan',    sub: 'Sistem pengurusan rekod latihan', steps: ['Pilih pendaftaran program', 'Isi maklumat peserta', 'Pendaftaran berjaya'] },
  { key: 'surau',  acc: '#2dd4bf', name: 'Surau Care HMI', sub: 'Sistem pemantauan bilik solat', steps: ['Semak skor bilik solat', 'Hantar maklumbalas', 'Maklumbalas direkodkan'] },
  { key: 'syura',  acc: '#a78bfa', name: 'SyuraDocs',      sub: 'Sistem pengurusan dokumen mesyuarat', steps: ['Log masuk dengan Google', 'Pilih mesyuarat', 'Semak agenda & bahan'] },
  { key: 'learn',  acc: '#34e0a1', name: 'LearnIhsan',     sub: 'Sistem pembelajaran HMI dalam talian', steps: ['Layari portal', 'Pilih kursus', 'Mula belajar modul'] },
  { key: 'orient', acc: '#fb923c', name: 'e-Orientasi',    sub: 'Sistem orientasi ibadah pesakit', steps: ['Senarai pesakit baharu', 'Tanda perkara orientasi', 'Orientasi selesai'] },
];
const STEP0 = .9, STEPL = 2.6, SYS0 = 27, SYSL = 10, STX = 8; // station spacing in world units
const FLOW = await (await fetch('/shots/flow/flow.json')).json();
const loadImg = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = src; });
const imgs = {};
await Promise.all(['Cinzel:600', 'Cinzel:800', 'Inter:400', 'Inter:800', 'Inter:900'].map((f) => document.fonts.load(`${f.split(':')[1]} 40px ${f.split(':')[0]}`)));
const logoImg = await loadImg('/shots/flow/logo-ikn.png');
for (const s of SYS) for (const k of ['d', 'm']) imgs[s.key + k] = await Promise.all([0, 1, 2].map((i) => loadImg(`/shots/flow/${s.key}-${k}-${i}.png`)));

// ------------------------------------------------------------------ renderer
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('gl'), antialias: true, alpha: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000); scene.fog = new THREE.FogExp2(0x000000, .05);
const pm = new THREE.PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
const camera = new THREE.PerspectiveCamera(34, W / H, 0.1, 200);

// ------------------------------------------------------------------ procedural textures
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const mkTex = (c, rep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; };
function concreteCanvas(base, w = 1024) {
  const c = mk(w, w), x = c.getContext('2d'); x.fillStyle = `rgb(${base})`; x.fillRect(0, 0, w, w);
  for (let i = 0; i < 280; i++) { const px = R() * w, py = R() * w, r = 30 + R() * 170, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, R() < .5 ? 'rgba(0,0,0,.11)' : 'rgba(255,255,255,.06)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
  const id = x.getImageData(0, 0, w, w), d = id.data; for (let i = 0; i < d.length; i += 4) { const n = (R() - .5) * 24; d[i] += n; d[i + 1] += n; d[i + 2] += n; } x.putImageData(id, 0, 0);
  x.strokeStyle = 'rgba(0,0,0,.26)'; x.lineWidth = 1.2; for (let i = 0; i < 20; i++) { let px = R() * w, py = R() * w; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 12; k++) { px += (R() - .5) * 60; py += (R() - .3) * 50; x.lineTo(px, py); } x.stroke(); }
  return c;
}
function islamicFloorCanvas() {
  const s = 512, c = mk(s, s), x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, s, s); g.addColorStop(0, '#09212d'); g.addColorStop(1, '#0d3340'); x.fillStyle = g; x.fillRect(0, 0, s, s);
  const cell = 128; x.strokeStyle = 'rgba(214,176,88,.6)'; x.lineWidth = 2.2;
  for (let i = 0; i <= s / cell; i++) for (let j = 0; j <= s / cell; j++) {
    const cx = i * cell, cy = j * cell, r = cell * .46;
    for (const rot of [0, Math.PI / 4]) { x.save(); x.translate(cx, cy); x.rotate(rot); x.strokeRect(-r * .72, -r * .72, r * 1.44, r * 1.44); x.restore(); }
    x.beginPath(); x.arc(cx, cy, r * .38, 0, 7); x.stroke(); x.fillStyle = 'rgba(214,176,88,.08)'; x.fill();
    x.save(); x.translate(cx + cell / 2, cy + cell / 2); x.rotate(Math.PI / 4); x.strokeRect(-cell * .14, -cell * .14, cell * .28, cell * .28); x.restore();
  }
  return c;
}
function curtainCanvas() {
  const w = 512, h = 256, c = mk(w, h), x = c.getContext('2d'); const id = x.createImageData(w, h);
  for (let i = 0; i < w; i++) { const v = .5 + .5 * Math.sin(i / w * Math.PI * 2 * 9) * (.7 + .3 * Math.sin(i / w * 17)); for (let j = 0; j < h; j++) { const k = (.28 + .72 * v) * (.6 + .4 * (1 - j / h)); const o = (j * w + i) * 4; id.data[o] = 12 * k * 1.6; id.data[o + 1] = 92 * k * 1.3; id.data[o + 2] = 78 * k * 1.3; id.data[o + 3] = 255; } }
  x.putImageData(id, 0, 0); return c;
}
function panelCanvas() {
  const s = 1024, c = mk(s, s), x = c.getContext('2d'); x.fillStyle = '#e9e8e4'; x.fillRect(0, 0, s, s);
  for (let i = 0; i < 40; i++) { const px = R() * s, py = R() * s, r = 40 + R() * 160, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(120,110,95,${R() * .08})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
  x.strokeStyle = '#2b2b2b'; x.lineWidth = 4; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 256, 0); x.lineTo(i * 256, s); x.stroke(); x.beginPath(); x.moveTo(0, i * 256); x.lineTo(s, i * 256); x.stroke(); }
  x.lineWidth = 2; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.strokeRect(i * 256 + 28, j * 256 + 28, 200, 200); }
  const id = x.getImageData(0, 0, s, s), d = id.data; for (let i = 0; i < d.length; i += 4) { const n = (R() - .5) * 12; d[i] += n; d[i + 1] += n; d[i + 2] += n; } x.putImageData(id, 0, 0); return c;
}
function boardCanvas(draw) {
  const w = 1600, h = 1200, c = mk(w, h), x = c.getContext('2d'); const g = x.createRadialGradient(w / 2, h * .48, 60, w / 2, h / 2, w * .72);
  g.addColorStop(0, '#f6f2e6'); g.addColorStop(.55, '#cfc9b8'); g.addColorStop(1, '#67645c'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.lineWidth = 1; for (let i = 0; i < 260; i++) { x.strokeStyle = `rgba(30,26,20,${.05 + R() * .16})`; x.beginPath(); const px = R() * w, py = R() * h, a = R() * Math.PI, l = 40 + R() * 260; x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
  for (let i = 0; i < 1800; i++) { x.fillStyle = `rgba(40,34,28,${R() * .18})`; x.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); }
  draw(x, w, h); return c;
}
function plaqueCanvas() {
  const s = 800, c = mk(s, s), x = c.getContext('2d'); x.fillStyle = '#fff'; const r = 110; x.beginPath(); x.roundRect(20, 20, s - 40, s - 40, r); x.fill();
  const g = x.createLinearGradient(0, 0, 0, s); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(210,225,225,.55)'); x.fillStyle = g; x.beginPath(); x.roundRect(20, 20, s - 40, s - 40, r); x.fill();
  const lw = 520, lh = lw * logoImg.height / logoImg.width; x.drawImage(logoImg, (s - lw) / 2, (s - lh) / 2, lw, lh); return c;
}
const ledC = mk(1024, 512), ledX = ledC.getContext('2d'); const ledTex = mkTex(ledC);
function drawLed(t, tone) {
  const w = 1024, h = 512, x = ledX; const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, tone.top); g.addColorStop(1, tone.bot); x.fillStyle = g; x.fillRect(0, 0, w, h);
  const cols = 64, rows = 26, cw = w / cols, rh = h / rows;
  for (let c = 0; c < cols; c++) { const hh = (.3 + .5 * (.5 + .5 * Math.sin(t * 1.6 + c * .55)) * (.6 + .4 * Math.sin(t * .9 + c * 1.9)));
    for (let r = 0; r < rows; r++) { const f = r / rows; if (f > hh) continue; const a = (1 - f / hh) * .85 + .1; x.fillStyle = `rgba(${tone.dot},${a})`; x.beginPath(); x.arc(c * cw + cw / 2, h - r * rh - rh / 2, 3.2, 0, 7); x.fill(); } }
  const rg = x.createRadialGradient(w / 2, h * .62, 10, w / 2, h * .62, w * .5); rg.addColorStop(0, tone.glow); rg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = rg; x.fillRect(0, 0, w, h);
  ledTex.needsUpdate = true;
}

// ------------------------------------------------------------------ lights
const hemi = new THREE.HemisphereLight(0x9fd0ff, 0x0a1016, .35); scene.add(hemi);
const key = new THREE.SpotLight(0xffffff, 300, 0, .6, .9, 2); scene.add(key, key.target);
const rim = new THREE.PointLight(0xd6b058, 80, 0, 2); scene.add(rim);
const acc = new THREE.PointLight(0x2dd4bf, 60, 0, 2); scene.add(acc);

// dust
const ND = 340, dg = new THREE.BufferGeometry(), dp = new Float32Array(ND * 3), dsd = []; for (let i = 0; i < ND; i++) dsd.push([R(), R(), R()]);
dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xcfe8ff, size: .028, transparent: true, opacity: .6, depthWrite: false, fog: false })); scene.add(dust);

const gF = new THREE.Group(), gSt = new THREE.Group(), gB = new THREE.Group(), gW = new THREE.Group(), gL = new THREE.Group(); scene.add(gF, gSt, gB, gW, gL);

// ------------------------------------------------------------------ FLOOR + 3D TEXT (ref: 3D text sweeping over patterned floor)
const floorMat = new THREE.MeshStandardMaterial({ map: mkTex(islamicFloorCanvas(), [26, 26]), roughness: .4, metalness: .3, envMapIntensity: .35 });
const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), floorMat); floor.rotation.x = -Math.PI / 2; gF.add(floor);
const font = new FontLoader().parse(await (await fetch('/node_modules/three/examples/fonts/helvetiker_bold.typeface.json')).json());
function makeText(str, width, col) {
  const g = new TextGeometry(str, { font, size: 1, height: .3, curveSegments: 8, bevelEnabled: true, bevelThickness: .035, bevelSize: .03, bevelSegments: 3 });
  g.computeBoundingBox(); const bb = g.boundingBox; g.translate(-(bb.max.x + bb.min.x) / 2, 0, -.15); const sc = width / (bb.max.x - bb.min.x);
  const face = new THREE.MeshStandardMaterial({ color: col, metalness: .3, roughness: .24, transparent: true, emissive: col, emissiveIntensity: .2 });
  const side = new THREE.MeshStandardMaterial({ color: 0x14606e, metalness: .7, roughness: .3, transparent: true });
  const m = new THREE.Mesh(g, [face, side]); m.scale.setScalar(sc);
  const rf = face.clone(), rs = side.clone(); rf.side = rs.side = THREE.DoubleSide; const r = new THREE.Mesh(g, [rf, rs]); r.scale.set(sc, -sc, sc);
  const grp = new THREE.Group(); grp.add(m, r); gF.add(grp); grp.visible = false; return { grp, face, side, rf, rs };
}
const GOLD = 0xf2cd6a, WHITE = 0xffffff, TEAL = 0x5eead4;
const FT = [
  { s: 'Unit Hal Ehwal Islam', w: 7.4, c: WHITE, t0: 3, t1: 9.2 }, { s: 'Institut Kanser Negara', w: 7.6, c: GOLD, t0: 9, t1: 15.2 },
  { s: 'mempersembahkan', w: 6.4, c: WHITE, t0: 15, t1: 20.2 }, { s: '6 Sistem', w: 5.2, c: TEAL, t0: 20, t1: 23.8 }, { s: 'dalam 1 Portal', w: 6.6, c: WHITE, t0: 23.6, t1: 27 },
  { s: 'Satu Ekosistem', w: 7, c: WHITE, t0: 87, t1: 90.2 }, { s: 'Pelbagai Inovasi', w: 7.2, c: TEAL, t0: 90, t1: 93.2 }, { s: 'Satu Matlamat', w: 6.6, c: GOLD, t0: 93, t1: 96 },
].map((o) => ({ ...o, ...makeText(o.s, o.w, o.c) }));

// ------------------------------------------------------------------ STATION ROOM (concrete, devices on stage with light pools)
const wallMat = new THREE.MeshStandardMaterial({ map: mkTex(concreteCanvas([40, 42, 45]), [24, 2.6]), roughness: .95, metalness: 0, envMapIntensity: .05 });
const wall = new THREE.Mesh(new THREE.PlaneGeometry(100, 9), wallMat); wall.position.set(40, 4.1, -2.4); gSt.add(wall);
const stFloorMat = new THREE.MeshStandardMaterial({ map: mkTex(concreteCanvas([26, 28, 31]), [24, 4]), roughness: .6, metalness: .2, envMapIntensity: .25 });
const stFloor = new THREE.Mesh(new THREE.PlaneGeometry(100, 16), stFloorMat); stFloor.rotation.x = -Math.PI / 2; stFloor.position.set(40, -.38, 2.6); gSt.add(stFloor);
const matBody = new THREE.MeshStandardMaterial({ color: 0x8b93a1, metalness: .9, roughness: .32 });
const matDark = new THREE.MeshStandardMaterial({ color: 0x0a0c11, metalness: .4, roughness: .5 });

function makeLaptop(map) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new RoundedBoxGeometry(1.76, .05, 1.14, 4, .02), matBody); g.add(base);
  const key = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .6), new THREE.MeshStandardMaterial({ color: 0x14171d, roughness: .8 }));
  key.rotation.x = -Math.PI / 2; key.position.set(0, .0265, -.1); g.add(key);
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(.55, .3), new THREE.MeshStandardMaterial({ color: 0x4a505c, metalness: .6, roughness: .4 }));
  pad.rotation.x = -Math.PI / 2; pad.position.set(0, .0265, .38); g.add(pad);
  const pivot = new THREE.Group(); pivot.position.set(0, .03, -.55); pivot.rotation.x = -.22; g.add(pivot);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(1.76, 1.12, .045, 4, .02), matBody); lid.position.y = .56; pivot.add(lid);
  const bez = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.06), matDark); bez.position.set(0, .56, .0235); pivot.add(bez);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  screen.position.set(0, .56, .0245); pivot.add(screen);
  g.userData.screen = screen;
  return g;
}
function makePhone(map) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(.46, .94, .045, 5, .06), new THREE.MeshStandardMaterial({ color: 0x1b1e25, metalness: .8, roughness: .3 })); g.add(body);
  const bez = new THREE.Mesh(new THREE.PlaneGeometry(.43, .91), matDark); bez.position.z = .0235; g.add(bez);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(.405, .876), new THREE.MeshBasicMaterial({ map, toneMapped: false })); screen.position.z = .0245; g.add(screen);
  const isl = new THREE.Mesh(new THREE.PlaneGeometry(.11, .028), matDark); isl.position.set(0, .41, .0255); g.add(isl);
  g.userData.screen = screen;
  return g;
}
function glow(color, size) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const gr = x.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, color); gr.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  return m;
}
function shadowBlob(w, h) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const gr = x.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = -.01; return m;
}



const mkScr = (w, h) => { const c = mk(w, h); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; return { w, h, c, ctx: c.getContext('2d'), tex }; };
const pairs = SYS.map((s, i) => {
  const d = mkScr(1440, 900), m = mkScr(780, 1688), g = new THREE.Group(); const lap = makeLaptop(d.tex), ph = makePhone(m.tex);
  lap.position.set(0, .03, 0); ph.position.set(.8, .55, .5); ph.rotation.set(-.04, -.16, 0); g.add(lap, ph);
  const sh = shadowBlob(5, 3.4); sh.position.set(.6, .02, .3); g.add(sh);
  g.position.set(i * STX + .1, -.38, 0); gSt.add(g);
  [d, m].forEach((p, kk) => p.ctx.drawImage(imgs[s.key + (kk ? 'm' : 'd')][0], 0, 0, p.w, p.h)); d.tex.needsUpdate = m.tex.needsUpdate = true;
  return { g, d, m, s };
});
// light streaks (ref: blue wave lines)
const streak = new THREE.Group(); gSt.add(streak);
for (let i = 0; i < 3; i++) { const pts = []; for (let k = 0; k <= 40; k++) { const u = k / 40; pts.push(new THREE.Vector3(-5 + u * 10, -.3 + Math.sin(u * 7 + i * 1.7) * .1 * (1 - Math.abs(u - .5)), 1.3 + i * .35 + Math.cos(u * 5 + i) * .2)); }
  streak.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, .011 + i * .003, 6), new THREE.MeshBasicMaterial({ color: i === 1 ? 0xf2cd6a : 0x77ccff, transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))); }
const lamp = glow('rgba(255,235,200,.55)', 2.4); gSt.add(lamp);
const wallGlow = glow('rgba(255,255,255,.18)', 9); gSt.add(wallGlow);

// ------------------------------------------------------------------ BOARDS (ref: grunge boards lit by a spotlight)
function boardMat(draw) { const t = mkTex(boardCanvas(draw)); return new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .55, roughness: .9, metalness: 0 }); }
const dark = new THREE.MeshStandardMaterial({ color: 0x1a1816, roughness: .9 });
const ink = '#2b2722';
const b1 = boardMat((x, w, h) => { x.fillStyle = ink; x.textAlign = 'center'; x.font = '600 74px Cinzel'; x.fillText('Dibangunkan untuk', w / 2, 330);
  x.fillRect(w / 2 - 260, 380, 520, 3); x.font = '800 150px Cinzel'; x.fillText('Hospital', w / 2, 600); x.fillText('Mesra Ibadah', w / 2, 770); x.fillRect(w / 2 - 260, 840, 520, 3); x.font = '600 52px Cinzel'; x.fillText('HMI', w / 2, 930); });
const b2 = boardMat((x, w, h) => { const lw = 380, lh = lw * logoImg.height / logoImg.width; x.drawImage(logoImg, (w - lw) / 2, 150, lw, lh);
  x.fillStyle = ink; x.textAlign = 'center'; x.font = '800 104px Cinzel'; x.fillText('Institut Kanser', w / 2, 760); x.fillText('Negara', w / 2, 880); x.font = '600 50px Cinzel'; x.fillText('Unit Hal Ehwal Islam', w / 2, 990); });
const boards = [b1, b2].map((m, i) => { const mesh = new THREE.Mesh(new THREE.BoxGeometry(6.4, 4.8, .12), [dark, dark, dark, dark, m, dark]); mesh.visible = false; gB.add(mesh); return mesh; });
const bfloor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: .7, metalness: .3 })); bfloor.rotation.x = -Math.PI / 2; bfloor.position.y = -2.6; gB.add(bfloor);

// ------------------------------------------------------------------ WELCOME particles
const NW = 520, wg = new THREE.BufferGeometry(), wp = new Float32Array(NW * 3), wsd = []; for (let i = 0; i < NW; i++) wsd.push([R(), R(), R()]);
wg.setAttribute('position', new THREE.BufferAttribute(wp, 3));
const wpts = new THREE.Points(wg, new THREE.PointsMaterial({ color: 0xe9f6ff, size: .085, transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); gW.add(wpts);

// ------------------------------------------------------------------ LED ROOM + curtains + white room
const roomWallMat = new THREE.MeshStandardMaterial({ map: mkTex(concreteCanvas([60, 63, 66]), [3, 2]), roughness: .95, envMapIntensity: .05 });
const panelTex = mkTex(panelCanvas(), [3, 2]);
const roomFloorMat = new THREE.MeshStandardMaterial({ map: mkTex(concreteCanvas([38, 40, 43]), [3, 3]), roughness: .35, metalness: .4, envMapIntensity: .3 });
const ledWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), new THREE.MeshBasicMaterial({ map: ledTex, toneMapped: false })); ledWall.position.set(0, 2.5, -6); gL.add(ledWall);
const mkWall = (w, h, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), roomWallMat); m.position.set(x, y, z); m.rotation.y = ry; gL.add(m); return m; };
mkWall(16, 8, -7, 2.5, -2, Math.PI / 2); mkWall(16, 8, 7, 2.5, -2, -Math.PI / 2);
const roomTop = new THREE.Mesh(new THREE.PlaneGeometry(14, 16), roomWallMat); roomTop.rotation.x = Math.PI / 2; roomTop.position.set(0, 6.5, 2); gL.add(roomTop);
const roomFloor = new THREE.Mesh(new THREE.PlaneGeometry(14, 16), roomFloorMat); roomFloor.rotation.x = -Math.PI / 2; roomFloor.position.set(0, -1, 2); gL.add(roomFloor);
const plaque = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 3.1), new THREE.MeshBasicMaterial({ map: mkTex(plaqueCanvas()), transparent: true, toneMapped: false })); plaque.position.set(0, 1.55, -5.6); gL.add(plaque);
const ledGlow = glow('rgba(160,210,255,.9)', 9); ledGlow.position.set(0, 1.6, -5.7); gL.add(ledGlow);
const curtains = [-1, 1].map((sg) => { const geo = new THREE.PlaneGeometry(6.8, 10, 56, 1); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: mkTex(curtainCanvas(), [3, 1]), roughness: .75, metalness: .05, side: THREE.DoubleSide, envMapIntensity: .2 }));
  m.userData.base = geo.attributes.position.array.slice(); m.userData.sg = sg; gL.add(m); return m; });
const TONE_COOL = { top: '#050c1a', bot: '#0b4377', dot: '110,205,255', glow: 'rgba(70,150,255,.55)' }, TONE_WARM = { top: '#fbf1de', bot: '#efbd72', dot: '196,104,18', glow: 'rgba(255,205,130,.75)' };

// ------------------------------------------------------------------ flow screen renderer (cursor / click ripple / cross-fade)
function arrow(ctx, x, y, sc) {
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.beginPath();
  [[0, 0], [0, 26], [7, 20], [12, 32], [17, 30], [12, 19], [21, 19]].forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.closePath();
  ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3; ctx.fillStyle = '#fff'; ctx.fill(); ctx.shadowColor = 'transparent'; ctx.lineWidth = 2; ctx.strokeStyle = '#111'; ctx.stroke(); ctx.restore();
}
function drawFlow(pair, l) {
  const sys = pair.s;
  for (const k of ['d', 'm']) {
    const { w, h, ctx } = pair[k], im = imgs[sys.key + k], tg = FLOW[sys.key][k], f = k === 'm' ? 2 : 1;
    let idx = Math.floor((l - STEP0) / STEPL), u = l - STEP0 - idx * STEPL; if (idx < 0) { idx = 0; u = -1; } if (idx > 2) { idx = 2; u = 9; }
    ctx.globalAlpha = 1; ctx.drawImage(im[idx], 0, 0, w, h);
    if (idx < 2 && u > 2.0) { ctx.globalAlpha = clamp((u - 2.0) / .4); ctx.drawImage(im[idx + 1], 0, 0, w, h); ctx.globalAlpha = 1; }
    const P0 = idx === 0 ? [.82, .9] : (tg[idx - 1] || [.5, .5]); const Tg = tg[idx]; let pos = null, al = 1;
    if (Tg) { const m = easeIO((u - .15) / 1.35); pos = [lerp(P0[0], Tg[0], m), lerp(P0[1], Tg[1], m)]; if (idx === 0) al = clamp(u / .4); if (u < 0) al = 0; }
    else if (idx > 0 && tg[idx - 1]) { pos = tg[idx - 1]; al = 1 - clamp((u - .2) / .5); }
    if (!pos || al <= 0) continue;
    const x = pos[0] * w, y = pos[1] * h;
    if (Tg && u > 1.2 && u < 2.4) { const hl = clamp((u - 1.2) / .3) * clamp((2.4 - u) / .4); ctx.globalAlpha = .55 * hl; ctx.lineWidth = 5 * f; ctx.strokeStyle = sys.acc; ctx.beginPath(); ctx.arc(x, y, 34 * f + Math.sin(u * 9) * 3 * f, 0, 7); ctx.stroke();
      if (u > 1.9) { const e = clamp((u - 1.9) / .5); ctx.globalAlpha = (1 - e) * .8; ctx.fillStyle = sys.acc; ctx.beginPath(); ctx.arc(x, y, (10 + 70 * e) * f, 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
    ctx.globalAlpha = al; const press = Tg && u > 1.85 && u < 2.05 ? .82 : 1;
    if (k === 'd') arrow(ctx, x, y, 1.5 * press);
    else { ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, 38 * press, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  pair.d.tex.needsUpdate = true; pair.m.tex.needsUpdate = true;
}

// ------------------------------------------------------------------ DOM text
const ov = document.getElementById('ov'), items = [];
function T_(html, css, t0, t1, o = {}) {
  const d = document.createElement('div'); d.className = 't ' + (o.cls || ''); d.style.cssText = css; d.innerHTML = html; ov.appendChild(d);
  items.push({ d, t0, t1, fi: o.fi ?? .7, fo: o.fo ?? .5, dy: o.dy ?? 0, dx: o.dx ?? 0, tilt: o.tilt ?? 0, act: o.act, chroma: o.chroma });
}
const C = 'left:0;width:1920px;text-align:center;';
SYS.forEach((s, i) => {
  const a = SYS0 + i * SYSL, b = a + SYSL;
  T_(`<span class="badge" style="--acc:${s.acc}">SISTEM ${String(i + 1).padStart(2, '0')} / 06</span>`, 'left:130px;top:42px;', a + 1.1, b - .5, { dx: -40, tilt: 14 });
  T_(`<span style="color:${s.acc}">${s.name}</span>`, 'left:130px;top:92px;width:1000px;font-size:72px;', a + 1.25, b - .5, { cls: 'big', dx: -60, tilt: 16 });
  T_(s.sub, 'left:130px;top:186px;width:1000px;font-size:34px;font-weight:600;color:rgba(255,255,255,.92)', a + 1.5, b - .5, { dx: -40, tilt: 12 });
  s.steps.forEach((st, j) => T_(`<span class="num">${j + 1}</span><span>${st}</span>`, `left:${130 + j * 620}px;top:965px;--acc:${s.acc};`, a + 1.7 + j * .12, b - .5, { cls: 'step', dy: 24, act: [a + STEP0 + 1 + j * STEPL, a + STEP0 + 1 + (j + 1) * STEPL + (j === 2 ? 5 : 0)] }));
});
T_('SELAMAT DATANG KE', C + 'top:470px;font-family:Cinzel,serif;font-weight:600;font-size:66px;letter-spacing:.24em;', 105.0, 107.0, { fi: 1.0, fo: .5, dy: 10 });
T_('SELAMAT DATANG KE', C + 'top:660px;font-family:Cinzel,serif;font-weight:600;font-size:34px;letter-spacing:.3em;color:rgba(255,255,255,.85)', 110.8, 118, { fi: .9 });
T_('www.iknhmi.com', C + 'top:715px;font-size:96px;', 111.3, 118, { cls: 'big glowtxt', fi: .9 });
['Memudahkan urusan', 'Memperkukuhkan pengurusan', 'Memperluas matlamat HMI'].forEach((txt, i) =>
  T_(`<span class="chk">&#10003;</span>${txt}`, `left:${130 + i * 620}px;top:935px;font-size:36px;font-weight:700;white-space:nowrap;display:flex;align-items:center;gap:16px`, 113.4 + i * 1.5, 118, { dy: 20 }));
const FIN = 118.7;
T_('Melebar Risalah,', C + 'top:610px;font-size:88px;color:#0b2a3a;text-shadow:none', FIN, 124, { cls: 'big', fo: 0, fi: .9, chroma: 1 });
T_('Menyantuni Ummah', C + 'top:715px;font-size:88px;color:#8a6410;text-shadow:none', FIN + .35, 124, { cls: 'big', fo: 0, fi: .9, chroma: 1 });
T_('www.iknhmi.com', C + 'top:880px;font-size:38px;font-weight:700;color:#37505c;text-shadow:none;letter-spacing:.08em', FIN + 1.2, 124, { fo: 0, fi: .9 });

// ------------------------------------------------------------------ scene state
const CUTS = [[27, .45], [87, .45], [96, .45], [100.1, .3], [104, .5], [107.4, .45]];
const dipEl = document.getElementById('dip'), flashEl = document.getElementById('flash');
function setLights(o) { hemi.intensity = o.hemi; key.intensity = o.key; key.color.set(o.keyC || 0xffffff); key.position.set(...o.keyP); key.target.position.set(...o.keyT); key.angle = o.ang || .6; key.penumbra = o.pen ?? .9;
  rim.intensity = o.rim || 0; rim.color.set(o.rimC || 0xd6b058); if (o.rimP) rim.position.set(...o.rimP); acc.intensity = o.acc || 0; acc.color.set(o.accC || 0x2dd4bf); if (o.accP) acc.position.set(...o.accP); }
function setBG(c, fogD) { scene.background.set(c); scene.fog.color.set(c); scene.fog.density = fogD; }

function update(t) {
  gF.visible = gSt.visible = gB.visible = gW.visible = gL.visible = false; dust.visible = true;
  let camPos = [0, 1, 8], look = [0, 0, 0], camX = 0;
  if (t < SYS0 || (t >= 87 && t < 96)) { // ---- floor + 3D text
    gF.visible = true; setBG(0x020407, .045);
    camX = 2.0 * Math.sin(t * .42); camPos = [camX, .5 + .07 * Math.sin(t * .6), 7.7 + .4 * Math.sin(t * .3)]; look = [camX * .25, .6, 0];
    setLights({ hemi: .25, key: 520, keyC: 0xe3f8ff, keyP: [camX * .6 + 1, 6, 5.5], keyT: [0, .3, 0], ang: .8, rim: 120, rimC: 0xf0c566, rimP: [-5, 2.5, -3], acc: 70, accC: 0x2dd4bf, accP: [4, 1.2, 3] });
    for (const f of FT) {
      const l = t - f.t0, D = f.t1 - f.t0, on = t >= f.t0 - .02 && t < f.t1 + .5; f.grp.visible = on; if (!on) continue;
      const en = ease(l / 1.6), ex = ease((t - (f.t1 - .55)) / .9);
      f.grp.rotation.y = lerp(-1.0, -.1, en) + lerp(0, .8, ex) + Math.sin(l * .5) * .03; f.grp.position.set(lerp(-5, 0, en) + lerp(0, 5, ex), 0, lerp(-1.5, 0, en));
      const op = clamp(l / .5) * (1 - ex); f.face.opacity = f.side.opacity = op; f.rf.opacity = f.rs.opacity = op * .22;
    }
  } else if (t < 87) { // ---- station room
    gSt.visible = true; setBG(0x050608, .018);
    const i = Math.min(5, Math.floor((t - SYS0) / SYSL)), l = t - SYS0 - i * SYSL, s = SYS[i], xi = i * STX;
    const prevX = (i - 1) * STX; camX = (i > 0 ? lerp(prevX, xi, easeIO(l / 1.6)) : xi) - .05;
    camPos = [camX, .95, 3.45 - l * .012]; look = [camX - .05, .2, 0];
    const ac = new THREE.Color(s.acc);
    setLights({ hemi: .08, key: 330, keyC: 0xfff0dc, keyP: [camX + 3.6, 4.6, 3.8], keyT: [camX - .1, .5, -2.4], ang: .62, pen: .85, rim: 70, rimC: 0xffffff, rimP: [camX - 3, 2.2, -1.2], acc: 45, accC: ac, accP: [camX + .6, 1.3, -1.7] });
    drawFlow(pairs[i], l); if (i > 0 && l < 1.8) drawFlow(pairs[i - 1], 99);
    pairs.forEach((p, j) => { p.g.rotation.y = -.3 + Math.sin(((t - SYS0) - j * SYSL) * .45) * .05; p.g.position.y = -.38 + Math.sin(t * .9 + j) * .02; });
    streak.position.set(camX, 0, 0); streak.children.forEach((m, k) => { m.material.color.set(k === 1 ? 0xf2cd6a : ac.clone().lerp(new THREE.Color(0x88d4ff), .5)); m.material.opacity = .55 + .25 * Math.sin(t * 1.4 + k); m.position.x = Math.sin(t * .5 + k) * .35; });
    lamp.position.set(camX + 2.9, 3.0, -2.2); wallGlow.position.set(camX + .2, 1.5, -2.3); wallGlow.material.color.set(ac);
  } else if (t < 104) { // ---- grunge boards
    gB.visible = true; setBG(0x000000, .004);
    const idx = t < 100.1 ? 0 : 1, l = t - (idx ? 100.1 : 96), D = idx ? 3.9 : 4.1;
    boards.forEach((b, j) => { b.visible = j === idx; }); const b = boards[idx];
    b.rotation.y = lerp(.95, .17, ease(l / 1.8)) + l * .014; b.position.set(lerp(-1.4, 0, ease(l / 1.8)), 0, lerp(-1.2, 0, ease(l / 1.8)));
    camPos = [Math.sin(l * .3) * .35, .1, 11.2 - l * .22]; look = [0, 0, 0];
    setLights({ hemi: .12, key: 260, keyC: 0xfff4e0, keyP: [1.5, 1.2, 9], keyT: [0, 0, 0], ang: .5, pen: .9, rim: 0, acc: 0 });
  } else if (t < 107.4) { // ---- welcome particles
    gW.visible = true; setBG(0x000000, .0);
    camPos = [0, 0, 8]; look = [0, 0, 0]; setLights({ hemi: 0, key: 0, keyP: [0, 5, 5], keyT: [0, 0, 0], rim: 0, acc: 0 });
    const l = t - 104.2; for (let i = 0; i < NW; i++) { const s = wsd[i]; const u = (l * .32 + s[0]) % 1; const amp = (1 - u) * (.4 + s[1] * 1.4);
      wp[i * 3] = lerp(-7.5, .6 * (s[2] - .5) * 6, easeIO(u)); wp[i * 3 + 1] = .1 + Math.sin(u * 8 + s[1] * 20) * amp; wp[i * 3 + 2] = Math.cos(u * 6 + s[2] * 9) * amp * .8; }
    wg.attributes.position.needsUpdate = true; wpts.material.opacity = clamp((t - 104.3) / .6) * clamp((107.0 - t) / .4); dust.visible = false;
  } else { // ---- LED room (cool) then white room (warm)
    gL.visible = true; const white = t >= 118, l = t - 107.4; dust.visible = !white;
    roomWallMat.map = white ? panelTex : roomWallMat.map; if (!white && roomWallMat.userData.orig) roomWallMat.map = roomWallMat.userData.orig; if (!roomWallMat.userData.orig) roomWallMat.userData.orig = roomWallMat.map; if (white) roomWallMat.map = panelTex; roomWallMat.needsUpdate = true;
    roomWallMat.color.set(white ? 0xffffff : 0xffffff); roomFloorMat.color.set(white ? 0xdddddd : 0xffffff);
    setBG(white ? 0xe9e8e4 : 0x02050a, white ? .006 : .012);
    drawLed(t, white ? TONE_WARM : TONE_COOL); ledGlow.material.color.set(white ? 0xffd9a0 : 0xa0d2ff);
    const open = easeIO((t - 108.6) / 2.0); curtains.forEach((m) => { const base = m.userData.base, pa = m.geometry.attributes.position.array, sg = m.userData.sg; const x0 = sg * (3.4 + open * 7.2);
      m.position.set(x0, 2.5, -1.4); for (let k = 0; k < pa.length; k += 3) { pa[k + 2] = Math.sin(base[k] * 2.6 + t * 1.3) * .14 * (1 - open * .7) + Math.sin(base[k] * 7) * .05; pa[k] = base[k] * (1 - open * .35); } m.geometry.attributes.position.needsUpdate = true; m.visible = open < .995; });
    const push = clamp((t - 107.4) / 10); camPos = [Math.sin(l * .25) * .5, .7, lerp(10.2, 7.6, ease(push)) - (white ? .6 : 0)]; look = [0, 1.6, -5];
    plaque.scale.setScalar(white ? .82 : 1); plaque.position.set(0, white ? 3.0 : 2.2, -5.6); ledGlow.position.y = white ? 3.0 : 2.2;
    setLights(white ? { hemi: 2.4, key: 300, keyC: 0xfff4e6, keyP: [0, 6, 6], keyT: [0, 1, -5], ang: .9, rim: 0, acc: 0 } : { hemi: .5, key: 220, keyC: 0xcfe6ff, keyP: [0, 5.5, 4], keyT: [0, 1.6, -5], ang: .75, rim: 60, rimC: 0x66aaff, rimP: [-4, 2, -2], acc: 160, accC: 0x3a8bff, accP: [0, 1, 1] });
  }
  // dust follows camera
  for (let i = 0; i < ND; i++) { const s = dsd[i]; dp[i * 3] = camPos[0] + (s[0] - .5) * 16 + Math.sin(t * .3 + s[2] * 9) * .4; dp[i * 3 + 1] = ((s[1] * 8 + t * (.08 + s[2] * .16)) % 8) - 1.5; dp[i * 3 + 2] = camPos[2] - 2 - s[2] * 12; } dg.attributes.position.needsUpdate = true;
  camera.position.set(...camPos); camera.lookAt(...look);
  // text overlay
  for (const it of items) {
    const a = clamp((t - it.t0) / it.fi) * clamp((it.t1 - t) / it.fo), k = ease((t - it.t0) / it.fi); let op = t < it.t0 || t > it.t1 ? 0 : a;
    if (it.act) { const on = clamp((t - it.act[0]) / .25) * clamp((it.act[1] - t) / .25); op *= lerp(.38, 1, on); it.d.classList.toggle('on', on > .6); }
    it.d.style.opacity = op; it.d.style.transform = `perspective(1400px) translate(${(1 - k) * it.dx}px,${(1 - k) * it.dy}px) rotateY(${(1 - k) * it.tilt}deg)`;
    if (it.chroma) { const c = (1 - ease((t - it.t0) / 1.4)) * 14; it.d.style.textShadow = `${-c}px 0 rgba(255,40,60,.75), ${c}px 0 rgba(40,220,255,.75)`; }
  }
  // fades / flashes
  let dip = 0; for (const [c, h] of CUTS) dip = Math.max(dip, clamp(1 - Math.abs(t - c) / h)); dip = Math.max(dip, clamp(1 - t / 1.4), clamp((t - 122.2) / .8)); dipEl.style.opacity = dip;
  flashEl.style.opacity = clamp(1 - Math.abs(t - 118) / .3);
  renderer.render(scene, camera);
}
window.__ready = Promise.resolve(true); window.__setT = (t) => update(t);
