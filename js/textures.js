// Semua tekstur dibuat lewat canvas, jadi tidak perlu file gambar.
import * as THREE from 'three';

let benih = 7;
export const acak = () => (benih = (benih * 16807) % 2147483647) / 2147483647;
export const aturBenih = n => { benih = n; };

function kanvas(n = 512) { const c = document.createElement('canvas'); c.width = c.height = n; return [c, c.getContext('2d'), n]; }
function bintik(g, n, jumlah, kuat, ukuran = 2) {
  for (let i = 0; i < jumlah; i++) {
    const v = acak() < 0.5 ? 0 : 255;
    g.fillStyle = `rgba(${v},${v},${v},${acak() * kuat})`;
    g.fillRect(acak() * n, acak() * n, ukuran * acak() + 1, ukuran * acak() + 1);
  }
}
function tex(c) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const pola = {
  aspal(g, n) { g.fillStyle = '#44464a'; g.fillRect(0, 0, n, n); bintik(g, n, 14000, 0.22);
    g.strokeStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 6; i++) { g.beginPath(); let x = acak() * n, y = acak() * n; g.moveTo(x, y);
      for (let j = 0; j < 8; j++) { x += acak() * 40 - 20; y += acak() * 40 - 10; g.lineTo(x, y); } g.stroke(); } },
  rumput(g, n) { g.fillStyle = '#56803a'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 9000; i++) { g.strokeStyle = `hsl(${80 + acak() * 35},${35 + acak() * 30}%,${22 + acak() * 28}%)`;
      const x = acak() * n, y = acak() * n; g.beginPath(); g.moveTo(x, y); g.lineTo(x + acak() * 6 - 3, y - 4 - acak() * 8); g.stroke(); } },
  paving(g, n) { g.fillStyle = '#6f6a63'; g.fillRect(0, 0, n, n); const w = n / 8, h = n / 16;
    for (let r = 0; r < 16; r++) for (let k = -1; k < 8; k++) { const l = 52 + acak() * 14; g.fillStyle = `hsl(20,${r % 4 < 2 ? 8 : 22}%,${l}%)`;
      g.fillRect(k * w + (r % 2) * w / 2 + 2, r * h + 2, w - 4, h - 4); } bintik(g, n, 5000, 0.14); },
  genteng(g, n) { g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, n, n); const w = n / 10, h = n / 8;
    for (let r = 0; r < 8; r++) for (let k = 0; k < 10; k++) { const x = k * w, y = r * h;
      const gr = g.createLinearGradient(x, 0, x + w, 0);
      gr.addColorStop(0, '#777'); gr.addColorStop(0.35, '#fff'); gr.addColorStop(0.7, '#c4c4c4'); gr.addColorStop(1, '#666');
      g.fillStyle = gr; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x, y + h - 6, w, 6); }
    bintik(g, n, 3000, 0.15); },
  tembok(g, n) { g.fillStyle = '#eee'; g.fillRect(0, 0, n, n); bintik(g, n, 9000, 0.07, 3);
    for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(90,70,40,.03)'; g.beginPath(); g.arc(acak() * n, acak() * n, 10 + acak() * 60, 0, 7); g.fill(); } },
  bata(g, n) { g.fillStyle = '#c9c2b4'; g.fillRect(0, 0, n, n); const w = n / 6, h = n / 14;
    for (let r = 0; r < 14; r++) for (let k = -1; k < 6; k++) { g.fillStyle = `hsl(${12 + acak() * 10},${48 + acak() * 15}%,${36 + acak() * 14}%)`;
      g.fillRect(k * w + (r % 2) * w / 2 + 3, r * h + 3, w - 6, h - 6); } bintik(g, n, 6000, 0.15); },
  kayu(g, n) { g.fillStyle = '#a77043'; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 500; i++) { g.strokeStyle = `rgba(60,30,10,${acak() * 0.3})`; const x = acak() * n; g.beginPath(); g.moveTo(x, 0);
      g.bezierCurveTo(x + acak() * 20 - 10, n / 3, x + acak() * 20 - 10, n * 2 / 3, x, n); g.stroke(); }
    g.fillStyle = 'rgba(0,0,0,.35)'; for (let k = 0; k < 4; k++) g.fillRect(k * n / 4, 0, 3, n); },
  keramik(g, n) { g.fillStyle = '#ded8cc'; g.fillRect(0, 0, n, n); bintik(g, n, 4000, 0.08);
    g.strokeStyle = '#9d978c'; g.lineWidth = 4; for (let i = 0; i <= 4; i++) { g.strokeRect(i * n / 4, -5, 0.1, n + 10); g.strokeRect(-5, i * n / 4, n + 10, 0.1); } },
  daun(g, n) { g.clearRect(0, 0, n, n);
    for (let i = 0; i < 700; i++) { const a = acak() * 6.28, r = Math.sqrt(acak()) * n * 0.46;
      g.fillStyle = `hsl(${85 + acak() * 40},${40 + acak() * 30}%,${20 + acak() * 28}%)`;
      g.save(); g.translate(n / 2 + Math.cos(a) * r, n / 2 + Math.sin(a) * r); g.rotate(acak() * 6.28);
      g.beginPath(); g.ellipse(0, 0, 14, 6, 0, 0, 7); g.fill(); g.restore(); } },
};
const cache = {};
export function tekstur(nama) {
  if (!cache[nama]) { const [c, g, n] = kanvas(); pola[nama](g, n); cache[nama] = tex(c); }
  return cache[nama];
}
export function teks(isi, { w = 512, h = 128, latar = '#14532d', warna = '#fff', ukuran = 56 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = latar; g.fillRect(0, 0, w, h);
  g.fillStyle = warna; g.textAlign = 'center'; g.textBaseline = 'middle';
  const baris = isi.split('\n');
  g.font = `bold ${ukuran}px sans-serif`;
  baris.forEach((b, i) => g.fillText(b, w / 2, h / 2 + (i - (baris.length - 1) / 2) * ukuran * 1.15, w - 20));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
