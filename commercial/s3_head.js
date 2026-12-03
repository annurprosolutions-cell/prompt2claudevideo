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
