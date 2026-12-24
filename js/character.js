// Karakter prosedural dengan sendi & animasi campuran yang diredam (halus).
import * as THREE from 'three';
import { teks } from './textures.js';

export const PILIHAN = {
  baju: ['#c0392b', '#2471a3', '#1e8449', '#f4d03f', '#7d3c98', '#212f3d', '#ecf0f1', '#e67e22'],
  celana: ['#1f2a44', '#34495e', '#6e5a3c', '#111111', '#4a6fa5'],
  kulit: ['#f2c9a0', '#d9a066', '#b5784a', '#8d5a3b'],
  kepala: ['pendek', 'panjang', 'peci', 'hijab', 'topi', 'satpam'],
};
export const outfitAcak = () => Object.fromEntries(Object.entries(PILIHAN).map(([k, v]) => [k, v[Math.floor(Math.random() * (k === 'kepala' ? 5 : v.length))]]));

const bahan = {};
const M = (c, r = 0.75, m = 0) => bahan[c + r + m] || (bahan[c + r + m] = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }));
function mesh(geo, mat, induk, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; induk.add(o); return o;
}
const kapsul = (r, p) => new THREE.CapsuleGeometry(r, p, 6, 14);
const bola = r => new THREE.SphereGeometry(r, 20, 14);
function sendi(induk, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.order = 'YXZ'; induk.add(g); return g; }

export class Karakter {
  constructor(outfit, nama) {
    this.root = new THREE.Group();
    this.badanUtama = sendi(this.root, 0, 0, 0);
    this.s = {};
    this.fase = 0; this.t = Math.random() * 10; this.aksi = null; this.waktuAksi = 0; this.mati = false; this.pose = 0;
    this.senjata = 'tinju';
    this.pasang(outfit || outfitAcak());
    if (nama) this.label(nama);
  }

  pasang(o) {
    o = { ...outfitAcak(), ...o };
    this.badanUtama.clear();
    const kulit = M(o.kulit, 0.6), baju = M(o.baju), celana = M(o.celana), sepatu = M('#1b1b1f', 0.4), rambut = M('#17110d', 0.55);
    const s = this.s;
    s.pinggul = sendi(this.badanUtama, 0, 0.94, 0);
    mesh(kapsul(0.135, 0.09), celana, s.pinggul).rotation.z = Math.PI / 2;
    s.perut = sendi(s.pinggul, 0, 0.06, 0);
    // badan halus dari profil putar
    const profil = [[0.001, 0], [0.145, 0.01], [0.135, 0.14], [0.165, 0.3], [0.185, 0.42], [0.15, 0.5], [0.06, 0.54], [0.001, 0.545]].map(p => new THREE.Vector2(...p));
    mesh(new THREE.LatheGeometry(profil, 24), baju, s.perut).scale.z = 0.7;
    s.dada = sendi(s.perut, 0, 0.34, 0);
    s.leher = sendi(s.dada, 0, 0.19, 0);
    mesh(kapsul(0.052, 0.07), kulit, s.leher, 0, 0.04, 0);
    s.kepala = sendi(s.leher, 0, 0.1, 0);
    mesh(bola(0.125), kulit, s.kepala, 0, 0.09, 0).scale.set(0.95, 1.12, 1);
    for (const x of [-0.043, 0.043]) {
      mesh(bola(0.022), M('#ffffff', 0.3), s.kepala, x, 0.11, 0.108).scale.z = 0.5;
      mesh(bola(0.011), M('#22140c', 0.2), s.kepala, x, 0.11, 0.121);
      mesh(new THREE.BoxGeometry(0.05, 0.01, 0.012), rambut, s.kepala, x, 0.146, 0.115);
    }
    mesh(bola(0.022), kulit, s.kepala, 0, 0.075, 0.122).scale.set(0.9, 1.2, 1);
    mesh(new THREE.TorusGeometry(0.03, 0.006, 6, 14, 2.4), M('#8e4a45'), s.kepala, 0, 0.055, 0.108).rotation.z = Math.PI + 0.37;
    for (const x of [-0.12, 0.12]) mesh(bola(0.028), kulit, s.kepala, x, 0.09, 0).scale.x = 0.5;
    const tudung = (r, m, sudut, y = 0.1) => mesh(new THREE.SphereGeometry(r, 24, 14, 0, Math.PI * 2, 0, sudut), m, s.kepala, 0, y, -0.008);
    if (o.kepala === 'peci') { tudung(0.134, rambut, 1.45).rotation.x = -0.4; mesh(new THREE.CylinderGeometry(0.11, 0.123, 0.1, 20), M('#0c0c0e', 0.5), s.kepala, 0, 0.21, -0.005); }
    else if (o.kepala === 'hijab') {
      const h = M(o.baju, 0.9);
      mesh(new THREE.SphereGeometry(0.152, 24, 18, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9), h, s.kepala, 0, 0.095, 0);
      tudung(0.154, h, 0.85, 0.095);
      mesh(new THREE.CylinderGeometry(0.1, 0.23, 0.22, 22, 1, true), h, s.kepala, 0, -0.07, -0.01).material.side = THREE.DoubleSide;
    } else if (o.kepala === 'topi' || o.kepala === 'satpam') {
      const t = M(o.kepala === 'satpam' ? '#16213e' : o.baju);
      tudung(0.138, t, 1.35).rotation.x = -0.2; mesh(new THREE.BoxGeometry(0.15, 0.018, 0.11), t, s.kepala, 0, 0.165, 0.15);
    } else {
      tudung(0.136, rambut, 1.6).rotation.x = -0.55;
      if (o.kepala === 'panjang') mesh(kapsul(0.1, 0.18), rambut, s.kepala, 0, -0.01, -0.06).scale.z = 0.55;
    }
    for (const [k, sisi] of [['L', 1], ['R', -1]]) {
      const bahu = s['bahu' + k] = sendi(s.dada, sisi * 0.205, 0.11, 0);
      mesh(bola(0.072), baju, bahu);
      mesh(kapsul(0.054, 0.2), baju, bahu, 0, -0.14, 0);
      const siku = s['siku' + k] = sendi(bahu, 0, -0.28, 0);
      mesh(bola(0.047), kulit, siku);
      mesh(kapsul(0.043, 0.18), kulit, siku, 0, -0.12, 0);
      const tangan = s['tangan' + k] = sendi(siku, 0, -0.26, 0);
      mesh(bola(0.048), kulit, tangan, 0, -0.035, 0).scale.set(0.75, 1.2, 1);
      mesh(kapsul(0.015, 0.035), kulit, tangan, -sisi * 0.02, -0.03, 0.04);
      const paha = s['paha' + k] = sendi(s.pinggul, sisi * 0.095, -0.03, 0);
      mesh(kapsul(0.078, 0.27), celana, paha, 0, -0.2, 0);
      const lutut = s['lutut' + k] = sendi(paha, 0, -0.42, 0);
      mesh(bola(0.066), celana, lutut);
      mesh(kapsul(0.058, 0.28), celana, lutut, 0, -0.2, 0);
      const kaki = s['kaki' + k] = sendi(lutut, 0, -0.42, 0);
      mesh(kapsul(0.058, 0.12), sepatu, kaki, 0, -0.02, 0.055).rotation.x = Math.PI / 2;
    }
    // senjata di tangan kanan
    this.pemukul = sendi(s.tanganR, 0, -0.04, 0);
    mesh(new THREE.CylinderGeometry(0.045, 0.022, 0.75, 14), M('#b5834a', 0.5), this.pemukul, 0, 0, 0.36).rotation.x = Math.PI / 2;
    this.pistol = sendi(s.tanganR, 0, -0.06, 0);
    mesh(new THREE.BoxGeometry(0.045, 0.19, 0.065), M('#24262b', 0.3, 0.8), this.pistol, 0, -0.06, 0.02);
    mesh(new THREE.BoxGeometry(0.035, 0.11, 0.05), M('#15161a', 0.6), this.pistol, 0, 0, -0.015).rotation.x = 1.3;
    this.kilat = mesh(bola(0.06), new THREE.MeshBasicMaterial({ color: '#ffd36b' }), this.pistol, 0, -0.18, 0.02);
    this.kilat.visible = false;
    this.aturSenjata(this.senjata);
    this.outfit = o;
  }

  aturSenjata(n) { this.senjata = n; this.pemukul.visible = n === 'pemukul'; this.pistol.visible = n === 'pistol'; }

  label(nama) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: teks(nama, { w: 256, h: 64, latar: 'rgba(0,0,0,0.55)', ukuran: 34 }), depthWrite: false }));
    sp.scale.set(1.1, 0.275, 1); sp.position.y = 2.15; this.root.add(sp);
    const bar = this.bar = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#4ade80', depthWrite: false }));
    bar.scale.set(1.0, 0.06, 1); bar.position.y = 1.96; this.root.add(bar);
    this.papanNama = sp;
  }
  aturHp(hp) { if (this.bar) { this.bar.scale.x = Math.max(0.001, hp / 100); this.bar.material.color.set(hp > 50 ? '#4ade80' : hp > 25 ? '#facc15' : '#ef4444'); } }

  mainkan(aksi) {
    const durasi = { tinju: 0.38, pemukul: 0.6, pistol: 0.3, lambai: 2.2, joget: 6, hormat: 1.8, kena: 0.3 }[aksi];
    if (!durasi) return;
    this.aksi = aksi; this.durasi = durasi; this.waktuAksi = 0; this.kombo = (this.kombo || 0) ^ 1;
  }

  // k = {laju, udara, vy, jongkok, duduk}
  animasi(dt, k) {
    this.t += dt;
    const p = {}, set = (n, x = 0, y = 0, z = 0) => { p[n] = [x, y, z]; };
    const laju = k.laju || 0, jalan = Math.min(1, laju / 2), lari = Math.min(1, Math.max(0, (laju - 2.8) / 2.6));
    this.fase += dt * (laju < 0.1 ? 0 : 3.2 + laju * 1.45);
    const s = Math.sin(this.fase), c = Math.cos(this.fase), napas = Math.sin(this.t * 1.8);
    let tinggi = 0.94 + Math.abs(c) * (0.04 + 0.05 * lari) * jalan - 0.03 * lari + napas * 0.004;

    set('pinggul', 0, s * 0.1 * jalan, c * 0.03 * jalan);
    set('perut', 0.04 * jalan + 0.2 * lari, -s * 0.16 * jalan);
    set('dada', napas * 0.02, -s * 0.08 * jalan);
    set('leher', -0.12 * lari); set('kepala', Math.sin(this.t * 0.7) * 0.03 * (1 - jalan), Math.sin(this.t * 0.45) * 0.18 * (1 - jalan));
    for (const [K, f] of [['L', 1], ['R', -1]]) {
      const a = s * f, angkat = Math.max(0, c * f);
      set('paha' + K, -a * (0.5 + 0.4 * lari) * jalan - 0.12 * lari, 0, f * 0.025);
      set('lutut' + K, angkat * (0.9 + 0.9 * lari) * jalan + 0.04);
      set('kaki' + K, a * 0.22 * jalan - angkat * 0.2 * jalan);
      set('bahu' + K, a * (0.42 + 0.55 * lari) * jalan, 0, f * (0.09 + napas * 0.012));
      set('siku' + K, -0.16 - lari * 1.25 - Math.max(0, -a) * 0.35 * jalan);
      set('tangan' + K);
    }
    if (k.jongkok) {
      tinggi -= 0.34; p.perut[0] += 0.45; p.leher[0] -= 0.35;
      for (const K of ['L', 'R']) { p['paha' + K][0] -= 1.05; p['lutut' + K][0] += 1.7; p['kaki' + K][0] -= 0.6; }
    }
    if (k.udara) {
      const naik = k.vy > 0 ? 1 : 0.45;
      set('pahaL', -0.9 * naik); set('lututL', 1.5 * naik); set('pahaR', -0.25); set('lututR', 0.6);
      set('bahuL', -0.8 * naik, 0, 0.6); set('bahuR', -0.5 * naik, 0, -0.6); p.perut[0] = 0.12;
    }
    if (k.duduk) {
      tinggi = 0.62; p.perut[0] = -0.08;
      for (const K of ['L', 'R']) { set('paha' + K, -1.5, 0, K === 'L' ? 0.1 : -0.1); set('lutut' + K, 1.45); set('kaki' + K); set('bahu' + K, -0.35, 0, K === 'L' ? 0.12 : -0.12); set('siku' + K, -0.8); }
    }
    if (this.senjata === 'pistol') { set('bahuR', -1.45, 0, 0); set('sikuR', -0.08); }
    if (this.senjata === 'pemukul') { p.bahuR[0] -= 0.25; p.sikuR[0] -= 0.7; }

    this.kilat.visible = false;
    if (this.aksi) {
      this.waktuAksi += dt;
      const u = this.waktuAksi / this.durasi, ayun = Math.sin(Math.min(1, u) * Math.PI);
      if (this.aksi === 'tinju') {
        const K = this.kombo ? 'L' : 'R', f = this.kombo ? 1 : -1;
        set('bahu' + K, -1.55 * ayun, 0, f * 0.1); set('siku' + K, -1.8 * (1 - ayun) - 0.1); p.dada[1] += f * 0.45 * ayun;
      } else if (this.aksi === 'pemukul') {
        const tarik = u < 0.4 ? u / 0.4 : 1, pukul = u < 0.4 ? 0 : Math.min(1, (u - 0.4) / 0.3);
        set('bahuR', -2.6 * tarik + 2.0 * pukul, -0.8 * pukul, -0.5 * tarik); set('sikuR', -1.2 * tarik + 1.0 * pukul);
        p.dada[1] += -0.7 * tarik + 1.3 * pukul; p.perut[0] += 0.25 * pukul;
      } else if (this.aksi === 'pistol') {
        p.bahuR[0] = -1.55 - 0.35 * ayun; p.dada[0] -= 0.08 * ayun; this.kilat.visible = u < 0.2;
      } else if (this.aksi === 'lambai') { set('bahuR', 0, 0, -2.6); set('sikuR', 0, 0, -0.4 + Math.sin(this.t * 10) * 0.5); }
      else if (this.aksi === 'hormat') { set('bahuR', -0.4, 0, -1.45); set('sikuR', -0.2, 0, -2.2); }
      else if (this.aksi === 'joget') {
        const g = this.t * 7; tinggi -= Math.abs(Math.sin(g)) * 0.07;
        p.pinggul[2] = Math.sin(g) * 0.18; p.perut[2] = -Math.sin(g) * 0.14; p.dada[1] = Math.sin(g / 2) * 0.3;
        set('bahuL', -0.4, 0, 1.6 + Math.sin(g) * 0.8); set('bahuR', -0.4, 0, -1.6 + Math.sin(g) * 0.8);
        set('sikuL', -1.2); set('sikuR', -1.2);
        p.lututL[0] += 0.3 + Math.max(0, Math.sin(g)) * 0.4; p.lututR[0] += 0.3 + Math.max(0, -Math.sin(g)) * 0.4;
        p.pahaL[0] -= 0.2; p.pahaR[0] -= 0.2;
      } else if (this.aksi === 'kena') { p.perut[0] -= 0.4 * ayun; p.leher[0] -= 0.3 * ayun; }
      if (u >= 1 || (laju > 0.5 && (this.aksi === 'joget' || this.aksi === 'lambai'))) this.aksi = null;
    }

    const halus = 1 - Math.exp(-dt * (this.aksi ? 24 : 14));
    for (const n in p) { const r = this.s[n].rotation, [x, y, z] = p[n]; r.x += (x - r.x) * halus; r.y += (y - r.y) * halus; r.z += (z - r.z) * halus; }
    this.s.pinggul.position.y += (tinggi - this.s.pinggul.position.y) * halus;

    this.pose += ((this.mati ? 1 : 0) - this.pose) * (1 - Math.exp(-dt * 5));
    this.badanUtama.rotation.x = -this.pose * Math.PI / 2;
    this.badanUtama.position.y = this.pose * 0.16;
  }
}
