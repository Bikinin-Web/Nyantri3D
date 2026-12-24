// Membangun seluruh komplek. Geometri digabung per material & per petak agar ringan.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { tekstur, teks, acak, aturBenih } from './textures.js';
import { Fisika } from './physics.js';

export const JALAN_X = [35, 0, -35];          // posisi z tiga jalan blok
export const PETA = { rumah: [], zonaAman: { x0: 10, x1: 44, z0: -69, z1: -53 } };

const M = {};
function mat(nama, opsi) { return M[nama] || (M[nama] = new THREE.MeshStandardMaterial(opsi)); }
function warna(hex, rough = 0.75, metal = 0) { return mat(`w${hex}_${rough}_${metal}`, { color: hex, roughness: rough, metalness: metal }); }
function bertekstur(nama, hex = '#ffffff', skala = 2, rough = 0.85) {
  const m = mat(`t${nama}${hex}`, { map: tekstur(nama), color: hex, roughness: rough, bumpMap: tekstur(nama), bumpScale: 1.5 });
  m.userData.skala = skala; return m;
}

class Pembangun {
  constructor() { this.wadah = new Map(); }
  // tambah geometri pada posisi & rotasi tertentu
  add(geo, m, x, y, z, ry = 0, rx = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1)));
    if (m.userData.skala) uvDunia(g, m.userData.skala);
    const k = m.uuid + '|' + Math.floor(x / 48) + ',' + Math.floor(z / 48);
    if (!this.wadah.has(k)) this.wadah.set(k, { m, list: [] });
    this.wadah.get(k).list.push(g);
  }
  selesai(scene) {
    for (const { m, list } of this.wadah.values()) {
      const mesh = new THREE.Mesh(mergeGeometries(list), m);
      mesh.castShadow = !m.transparent && !m.userData.tanpaBayang;
      mesh.receiveShadow = true;
      scene.add(mesh);
    }
    this.wadah.clear();
  }
}
// UV berdasarkan koordinat dunia supaya tekstur tidak melar
function uvDunia(g, s) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ay >= ax && ay >= az) uv.setXY(i, p.getX(i) / s, p.getZ(i) / s);
    else if (ax >= az) uv.setXY(i, p.getZ(i) / s, p.getY(i) / s);
    else uv.setXY(i, p.getX(i) / s, p.getY(i) / s);
  }
}

export function buatDunia(scene, renderer) {
  aturBenih(20261224);                        // sama untuk semua pemain
  const B = new Pembangun();
  const fisika = new Fisika(71);
  const pintu = [], kursi = [], lampu = [], jendelaMat = [], awanAnim = [];

  const kotak = (w, h, d, m, x, y, z, opsi = {}) => {
    B.add(new THREE.BoxGeometry(w, h, d), m, x, y, z, opsi.ry || 0, opsi.rx || 0, opsi.rz || 0);
    if (opsi.padat) {
      const q = Math.abs(Math.sin(opsi.ry || 0)) > 0.7;   // rotasi 90 derajat
      const W = q ? d : w, D = q ? w : d;
      return fisika.tambah(x - W / 2, x + W / 2, z - D / 2, z + D / 2, y - h / 2, y + h / 2);
    }
  };
  const silinder = (r1, r2, h, m, x, y, z, seg = 12, opsi = {}) => {
    B.add(new THREE.CylinderGeometry(r1, r2, h, seg), m, x, y, z, opsi.ry || 0, opsi.rx || 0, opsi.rz || 0);
    if (opsi.padat) fisika.tambah(x - r2, x + r2, z - r2, z + r2, y - h / 2, y + h / 2);
  };
  const bola = (r, m, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const g = new THREE.SphereGeometry(r, 14, 10); g.scale(sx, sy, sz); B.add(g, m, x, y, z);
  };
  const kabel = (a, b, turun, m) => {
    const tengah = a.clone().lerp(b, 0.5); tengah.y -= turun;
    B.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, tengah, b), 10, 0.015, 3), m, 0, 0, 0);
  };
  const papan = (isi, w, h, x, y, z, ry = 0, opsi) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: teks(isi, opsi), roughness: 0.6 }));
    p.position.set(x, y, z); p.rotation.y = ry; scene.add(p);
  };

  const aspal = bertekstur('aspal', '#ffffff', 6, 0.95), rumput = bertekstur('rumput', '#ffffff', 4, 1);
  const paving = bertekstur('paving', '#ffffff', 2), keramik = bertekstur('keramik', '#ffffff', 2, 0.35);
  const kayu = bertekstur('kayu', '#ffffff', 1.5, 0.6), bata = bertekstur('bata', '#ffffff', 2);
  const beton = bertekstur('tembok', '#b9b7b0', 3), putih = warna('#f2f0ea'), hitam = warna('#1d1f23', 0.5, 0.4);
  const besi = warna('#4a4e55', 0.4, 0.7), kuning = warna('#e9b824'), merah = warna('#b3342c');
  const air = mat('air', { color: '#3b7f95', roughness: 0.05, metalness: 0.6 });
  const kaca = mat('kaca', { color: '#9fc6dd', roughness: 0.05, metalness: 0.7, transparent: true, opacity: 0.38, depthWrite: false });
  const daun = mat('daun', { map: tekstur('daun'), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 });
  const daunPadat = warna('#3f6b2a', 0.9);
  const nyalaLampu = mat('nyala', { color: '#fff4d6', emissive: '#ffca6b', emissiveIntensity: 0 });
  const nyalaJendela = mat('jendela', { color: '#7fa7bd', roughness: 0.08, metalness: 0.6, emissive: '#ffb55a', emissiveIntensity: 0 });
  jendelaMat.push(nyalaLampu, nyalaJendela);

  // ---------- TANAH & JALAN ----------
  kotak(320, 0.2, 320, rumput, 0, -0.12, 0);
  kotak(8, 0.04, 130, aspal, 0, 0, 5);                                   // boulevard
  for (const zc of JALAN_X) {
    for (const s of [-1, 1]) {
      kotak(64, 0.04, 6, aspal, s * 36, 0.001, zc);
      for (const t of [-1, 1]) {
        kotak(62.5, 0.1, 1.5, paving, s * 36.7, 0.02, zc + t * 3.75);     // trotoar
        kotak(62.5, 0.06, 0.35, hitam, s * 36.7, 0.03, zc + t * 3.1);     // selokan
        for (let x = 7; x < 67; x += 1.2) kotak(0.12, 0.05, 0.35, besi, s * x, 0.07, zc + t * 3.1);
      }
      for (let x = 7; x < 66; x += 5) kotak(2, 0.02, 0.14, putih, s * x, 0.03, zc);
      kotak(0.7, 0.1, 6, kuning, s * 22, 0.02, zc);                        // polisi tidur
      for (let i = -2; i <= 2; i++) kotak(0.3, 0.02, 0.5, putih, s * 22, 0.08, zc + i * 1.1);
    }
    for (let i = -3; i <= 3; i++) kotak(0.6, 0.02, 2.4, putih, i * 1.05, 0.035, zc + 5.6);  // zebra cross
  }
  for (let z = -54; z < 68; z += 5) if (!JALAN_X.some(c => Math.abs(z - c) < 8)) kotak(0.14, 0.02, 2.4, kuning, 0, 0.035, z);
  for (const s of [-1, 1]) for (const [a, b] of [[39.5, 66], [4.5, 30.5], [-30.5, -4.5], [-52, -39.5]])
    kotak(1.5, 0.1, b - a, paving, s * 4.75, 0.02, (a + b) / 2);

  // ---------- KENDARAAN ----------
  const ban = (x, y, z, r, ry) => {
    B.add(new THREE.TorusGeometry(r * 0.72, r * 0.3, 8, 18), warna('#141414', 0.9), x, y, z, ry);
    B.add(new THREE.CylinderGeometry(r * 0.5, r * 0.5, 0.18, 12), warna('#c9ccd1', 0.25, 0.9), x, y, z, ry, Math.PI / 2);
  };
  // mobil menghadap sumbu z
  const mobil = (x, z, hex) => {
    const cat = warna(hex, 0.22, 0.55);
    const profil = (titik, lebar, m) => {
      const s = new THREE.Shape(titik.map(([u, v]) => new THREE.Vector2(u, v)));
      const g = new THREE.ExtrudeGeometry(s, { depth: lebar, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 3 });
      g.translate(0, 0, -lebar / 2); B.add(g, m, x, 0, z, -Math.PI / 2);
    };
    profil([[-2.05, 0.35], [2.05, 0.35], [2.1, 0.75], [1.35, 0.95], [-2.0, 0.98]], 1.6, cat);
    profil([[-1.75, 1.0], [1.0, 1.0], [0.45, 1.55], [-1.55, 1.58]], 1.46, nyalaJendela);
    profil([[-1.58, 1.57], [0.48, 1.54], [0.3, 1.66], [-1.45, 1.68]], 1.44, cat);
    for (const sx of [-0.78, 0.78]) for (const sz of [-1.35, 1.35]) ban(x + sx, 0.34, z + sz, 0.34, Math.PI / 2);
    for (const sx of [-0.55, 0.55]) { kotak(0.34, 0.14, 0.06, nyalaLampu, x + sx, 0.72, z + 2.17); kotak(0.3, 0.14, 0.06, merah, x + sx, 0.8, z - 2.14); }
    kotak(0.55, 0.16, 0.04, putih, x, 0.55, z + 2.19); kotak(0.55, 0.16, 0.04, putih, x, 0.6, z - 2.17);
    fisika.tambah(x - 0.95, x + 0.95, z - 2.2, z + 2.2, 0, 1.1);
  };
  const motor = (x, z, hex) => {
    const cat = warna(hex, 0.25, 0.5);
    ban(x, 0.3, z - 0.62, 0.3, Math.PI / 2); ban(x, 0.3, z + 0.62, 0.3, Math.PI / 2);
    bola(0.3, cat, x, 0.62, z - 0.1, 0.7, 0.7, 1.9);
    kotak(0.3, 0.1, 0.75, hitam, x, 0.84, z - 0.28);
    kotak(0.32, 0.55, 0.14, cat, x, 0.68, z + 0.46, { rx: -0.25 });
    silinder(0.025, 0.025, 0.8, besi, x, 0.68, z + 0.6, 6, { rx: -0.28 });
    silinder(0.02, 0.02, 0.62, hitam, x, 1.07, z + 0.46, 6, { rz: Math.PI / 2 });
    bola(0.09, nyalaLampu, x, 0.98, z + 0.55);
    fisika.tambah(x - 0.25, x + 0.25, z - 0.9, z + 0.9, 0, 0.95);
  };

  // ---------- TANAMAN ----------
  const rimbun = (x, y, z, r, n = 7) => {
    bola(r * 0.55, daunPadat, x, y, z, 1, 0.8, 1);
    for (let i = 0; i < n; i++) B.add(new THREE.PlaneGeometry(r * 1.7, r * 1.7), daun,
      x + (acak() - 0.5) * r, y + (acak() - 0.3) * r * 0.7, z + (acak() - 0.5) * r, acak() * 3.14, (acak() - 0.5) * 1.6);
  };
  const pohon = (x, z, h = 3) => {
    silinder(0.12, 0.22, h, kayu, x, h / 2, z, 9, { padat: true });
    for (let i = 0; i < 3; i++) silinder(0.04, 0.08, 1.2, kayu, x + Math.cos(i * 2.1) * 0.35, h - 0.2, z + Math.sin(i * 2.1) * 0.35, 6,
      { rz: -Math.cos(i * 2.1) * 0.8, rx: Math.sin(i * 2.1) * 0.8 });
    rimbun(x, h + 0.7, z, 1.6, 10);
    for (let i = 0; i < 5; i++) bola(0.09, warna('#c9a21c'), x + acak() * 2 - 1, h + acak() * 0.4, z + acak() * 2 - 1, 0.8, 1.25, 0.8);
  };
  const palem = (x, z, h = 6) => {
    for (let i = 0; i < h * 2; i++) silinder(0.15, 0.19, 0.52, warna(i % 2 ? '#8d8274' : '#7b7064'), x, i * 0.5 + 0.25, z, 10);
    fisika.tambah(x - 0.2, x + 0.2, z - 0.2, z + 0.2, 0, h);
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7;
      const g = new THREE.PlaneGeometry(0.9, 3.2, 1, 8), p = g.attributes.position;
      for (let j = 0; j < p.count; j++) { const t = (p.getY(j) + 1.6) / 3.2; p.setXYZ(j, p.getX(j) * (1 - t * 0.85), t * 1.6 - t * t * 2.2, -t * 2.9); }
      g.computeVertexNormals(); B.add(g, daun, x, h, z, a);
    }
  };
  const pot = (x, y, z) => { silinder(0.2, 0.14, 0.34, warna('#9c4f32'), x, y + 0.17, z); rimbun(x, y + 0.55, z, 0.28, 4); };

  // ---------- RUMAH ----------
  const CAT = ['#f4ead7', '#e8eef0', '#f3dccb', '#dfe8d8', '#f6f1e8', '#d9dde8', '#f2e2a8'];
  const GENTENG = ['#a8432f', '#6d3326', '#3d4a57', '#2f5d50', '#8a5a36'];
  const MOBIL = ['#b71f2a', '#e8e8ea', '#20242b', '#1e4f8f', '#8d939a'];
  let nomor = 0;

  // lokal: depan rumah menghadap +z lokal; f = 1 atau -1 (membalik arah z)
  function rumah(cx, cz, f) {
    const W = (x) => cx + x * f, Z = (z) => cz + z * f;
    const bx = (w, h, d, m, x, y, z, padat) => kotak(w, h, d, m, W(x), y, Z(z), { padat });
    const cat = bertekstur('tembok', CAT[Math.floor(acak() * CAT.length)], 3);
    const atapM = bertekstur('genteng', GENTENG[Math.floor(acak() * GENTENG.length)], 2, 0.55);
    atapM.side = THREE.DoubleSide;
    const tipe = Math.floor(acak() * 3);
    nomor++;
    PETA.rumah.push({ x: cx, z: cz - 1.6 * f });

    // lantai & pondasi rumah (x: -4.4..2, z: -5.4..2)
    bx(6.6, 0.3, 7.6, keramik, -1.2, 0.0, -1.7, true);
    bx(6.6, 0.14, 1.2, keramik, -1.2, 0.02, 2.7, true);                    // teras
    const T = 0.16, H = 3.0, y = 0.15 + H / 2;
    bx(6.4, H, T, cat, -1.2, y, -5.4, true);                               // belakang
    for (const x of [-4.4, 2.0]) bx(T, H, 7.4, cat, x, y, -1.7, true);     // samping
    // depan: pintu di x = 0.6..1.6, jendela di x = -3.4..-1.2
    bx(1.0, H, T, cat, -3.9, y, 2.0, true);
    bx(2.2, 0.75, T, cat, -2.3, 0.525, 2.0, true); bx(2.2, 0.9, T, cat, -2.3, 2.7, 2.0, true);
    bx(1.8, H, T, cat, -0.3, y, 2.0, true);
    bx(0.4, H, T, cat, 1.8, y, 2.0, true);
    bx(1.0, 0.75, T, cat, 1.1, 2.775, 2.0, true);
    bx(2.2, 1.35, 0.05, nyalaJendela, -2.3, 1.575, 2.0, true);
    for (const x of [-3.4, -2.3, -1.2]) bx(0.07, 1.4, 0.12, putih, x, 1.575, 2.03);
    for (const yy of [0.9, 2.25]) bx(2.34, 0.08, 0.2, putih, -2.3, yy, 2.04);
    for (const x of [-4.48, 2.08]) { bx(0.05, 1.1, 1.4, nyalaJendela, x, 1.6, -2.6); bx(0.1, 0.07, 1.54, putih, x, 2.18, -2.6); bx(0.1, 0.07, 1.54, putih, x, 1.02, -2.6); }
    bx(6.7, 0.18, T + 0.1, putih, -1.2, 3.2, 2.0);
    bx(6.4, 0.06, 7.4, putih, -1.2, 3.1, -1.7);                            // plafon

    // atap: pelana / limas / bertingkat
    const atap = (lebar, dalam, tinggi, y0, x, z, limas) => {
      const l = lebar / 2, d = dalam / 2, r = limas ? Math.max(0.2, l - d) : l;
      const v = [[-l, 0, d], [l, 0, d], [r, tinggi, 0], [-r, tinggi, 0], [l, 0, -d], [-l, 0, -d]];
      const tri = [0, 1, 2, 0, 2, 3, 4, 5, 3, 4, 3, 2, 1, 4, 2, 5, 0, 3];
      const pos = tri.flatMap(i => v[i]);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(tri.length * 2).fill(0), 2));
      g.computeVertexNormals();
      B.add(g, atapM, W(x), y0, Z(z), f > 0 ? 0 : Math.PI);
      silinder(0.11, 0.11, r * 2, atapM, W(x), y0 + tinggi, Z(z), 8, { rz: Math.PI / 2 });
    };
    atap(7.4, 9, tipe === 2 ? 1.5 : 2.1, 3.25, -1.2, -1.7, tipe === 1);
    fisika.tambah(Math.min(W(-4.9), W(2.5)), Math.max(W(-4.9), W(2.5)), Math.min(Z(-6.2), Z(2.8)), Math.max(Z(-6.2), Z(2.8)), 3.15, 4.2);
    if (tipe === 2) atap(3.4, 2.6, 1.1, 3.0, -2.3, 2.3, false);
    else { bx(6.9, 0.1, 1.4, atapM, -1.2, 2.95, 2.75); for (const x of [-4.3, -0.3]) silinder(0.09, 0.09, 2.8, putih, W(x), 1.45, Z(3.2), 10, { padat: true }); }

    // isi rumah
    bx(2.2, 0.4, 0.8, warna('#4c6a85', 0.95), -2.9, 0.5, 1.2, true); bx(2.2, 0.55, 0.22, warna('#41607a', 0.95), -2.9, 0.9, 1.55);
    kursi.push({ x: W(-2.9), y: 0.15, z: Z(1.15), ry: f > 0 ? Math.PI : 0 });
    bx(1.0, 0.06, 0.6, kayu, -2.9, 0.55, 0.0, true); bx(0.08, 0.4, 0.08, kayu, -2.9, 0.33, 0.0);
    bx(1.6, 0.5, 0.45, kayu, -2.9, 0.4, -1.3, true); bx(1.2, 0.7, 0.06, hitam, -2.9, 1.05, -1.35);
    bx(1.9, 0.35, 2.2, putih, -3.3, 0.4, -4.1, true); bx(1.8, 0.14, 1.3, warna('#8a4b63', 0.95), -3.3, 0.63, -3.75); bx(0.7, 0.16, 0.45, putih, -3.3, 0.66, -4.9);
    bx(1.1, 2.0, 0.55, kayu, -1.5, 1.15, -5.05, true);
    bx(2.0, 0.9, 0.6, keramik, 0.9, 0.6, -5.0, true); bx(0.55, 0.05, 0.4, besi, 0.5, 1.07, -5.0); bx(0.6, 0.06, 0.45, hitam, 1.4, 1.08, -5.0);
    bx(0.08, H, 3.0, cat, -0.6, y, -3.9, true);
    bola(0.13, nyalaLampu, W(-1.2), 2.98, Z(-0.5), 1, 0.5, 1);

    // pintu yang membuka sendiri
    const daunPintu = new THREE.Group();
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.25, 0.07), kayu); panel.position.x = 0.5 * f;
    const gagang = new THREE.Mesh(new THREE.SphereGeometry(0.05), warna('#d4af37', 0.2, 1)); gagang.position.set(0.86 * f, -0.05, 0.08 * f);
    panel.castShadow = true; daunPintu.add(panel, gagang); daunPintu.position.set(W(0.6), 1.28, Z(2.0)); scene.add(daunPintu);
    const kol = fisika.tambah(Math.min(W(0.6), W(1.6)), Math.max(W(0.6), W(1.6)), Z(2.0) - 0.08, Z(2.0) + 0.08, 0.15, 2.4);
    pintu.push({ g: daunPintu, kol, x: W(1.1), z: Z(2.0), buka: 0 });

    // carport (x lokal 2.3..5)
    bx(2.7, 0.06, 6.4, paving, 3.55, 0.03, 2.6);
    bx(2.9, 0.08, 4.6, warna('#8a8f96', 0.4, 0.6), 3.55, 2.65, 2.6);
    for (const z of [0.4, 4.8]) silinder(0.06, 0.06, 2.65, besi, W(4.85), 1.32, Z(z), 8, { padat: true });
    const r = acak();
    if (r < 0.45) mobil(W(3.5), Z(2.4), MOBIL[Math.floor(acak() * MOBIL.length)]);
    else if (r < 0.8) motor(W(3.4), Z(2.6), MOBIL[Math.floor(acak() * MOBIL.length)]);

    // pagar depan + gerbang terbuka
    const tiangP = x => { bx(0.3, 1.25, 0.3, bata, x, 0.62, 6.0, true); bola(0.12, putih, W(x), 1.34, Z(6)); };
    [-4.85, -0.6, 1.9, 4.85].forEach(tiangP);
    for (const [a, b] of [[-4.7, -0.75]]) {
      bx(b - a, 0.45, 0.18, bata, (a + b) / 2, 0.22, 6.0, true);
      for (let x = a + 0.15; x < b; x += 0.22) bx(0.04, 0.65, 0.04, hitam, x, 0.78, 6.0);
      bx(b - a, 0.05, 0.06, hitam, (a + b) / 2, 1.1, 6.0);
      fisika.tambah(Math.min(W(a), W(b)), Math.max(W(a), W(b)), Z(6) - 0.1, Z(6) + 0.1, 0, 1.1);
    }
    for (const x of [-4.9, 4.9]) bx(0.14, 1.1, 11.4, cat, x, 0.55, 0.3, true);
    bx(9.9, 1.6, 0.14, cat, 0, 0.8, -5.9, true);
    papan(String(nomor), 0.34, 0.24, W(-0.6), 1.0, Z(6.17), f > 0 ? 0 : Math.PI, { w: 128, h: 96, latar: '#10316b', ukuran: 60 });

    // detail luar: AC, toren, taman, tong sampah, jemuran
    for (const x of [-3.9]) { bx(0.8, 0.5, 0.28, putih, x, 2.4, 2.22); bx(0.34, 0.34, 0.02, besi, x + 0.15, 2.4, 2.37); }
    silinder(0.55, 0.55, 0.95, warna('#e8701a', 0.5), W(-3.6), 5.15, Z(-3.6), 16); bola(0.55, warna('#e8701a', 0.5), W(-3.6), 5.62, Z(-3.6), 1, 0.3, 1);
    for (const [x, z] of [[-4, -3.2], [-3.2, -3.2], [-4, -4], [-3.2, -4]]) silinder(0.04, 0.04, 1.6, besi, W(x), 4.0, Z(z), 6);
    pot(W(-4.0), 0.09, Z(2.9)); pot(W(-0.9), 0.09, Z(2.9));
    for (let x = -4.3; x < -1; x += 0.8) rimbun(W(x), 0.3, Z(5.4), 0.32, 3);
    silinder(0.26, 0.22, 0.7, warna(acak() < 0.5 ? '#1f6b3a' : '#20508a'), W(-0.1), 0.35, Z(5.55), 12, { padat: true });
    if (acak() < 0.35) pohon(W(-2.8), Z(4.2), 2.3);
  }

  for (const zc of JALAN_X) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
    const x = s * (10.6 + i * 10.1);
    rumah(x, zc + 10.6, -1);      // selatan jalan, menghadap utara
    rumah(x, zc - 10.6, 1);       // utara jalan, menghadap selatan
  }

  // ---------- LAMPU JALAN, TIANG LISTRIK, KABEL ----------
  for (const zc of JALAN_X) for (const s of [-1, 1]) {
    let sebelum = null;
    for (let x = 8; x <= 68; x += 15) {
      const px = s * x, pz = zc + 4.3;
      silinder(0.1, 0.15, 6.4, beton, px, 3.2, pz, 8, { padat: true });
      kotak(0.1, 0.1, 1.3, besi, px, 5.1, pz - 0.65); bola(0.18, nyalaLampu, px, 5.0, pz - 1.3, 1.2, 0.6, 1.2);
      kotak(1.1, 0.08, 0.08, besi, px, 6.15, pz);
      lampu.push(new THREE.Vector3(px, 4.8, pz - 1.3));
      if (sebelum !== null) for (const d of [-0.45, 0, 0.45])
        kabel(new THREE.Vector3(sebelum + d, 6.2, pz), new THREE.Vector3(px + d, 6.2, pz), 0.5, hitam);
      sebelum = px;
    }
  }

  // ---------- GERBANG, POS SATPAM, WARUNG ----------
  for (const s of [-1, 1]) {
    kotak(1.4, 5.2, 1.4, bata, s * 5.4, 2.6, 66, { padat: true }); kotak(1.7, 0.3, 1.7, putih, s * 5.4, 5.35, 66);
    bola(0.28, nyalaLampu, s * 5.4, 5.75, 66);
    palem(s * 7.6, 63, 6); palem(s * 7.6, 57, 5.5);
  }
  kotak(12.2, 1.3, 0.5, putih, 0, 4.9, 66);
  papan('KOMPLEK GRIYA ASRI', 10, 1.1, 0, 4.9, 66.27, 0); papan('HATI-HATI DI JALAN', 10, 1.1, 0, 4.9, 65.73, Math.PI);
  // pos satpam
  kotak(3, 0.2, 3, keramik, 8, 0.05, 68, { padat: true });
  for (const [dx, dz] of [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]]) kotak(0.16, 2.6, 0.16, putih, 8 + dx, 1.4, 68 + dz, { padat: true });
  kotak(3, 1.0, 0.1, warna('#2b4c7e'), 8, 0.65, 69.4, { padat: true }); kotak(0.1, 1.0, 3, warna('#2b4c7e'), 9.4, 0.65, 68, { padat: true });
  kotak(3.8, 0.18, 3.8, warna('#7b2d24'), 8, 2.8, 68); papan('POS SATPAM', 2.6, 0.45, 8, 2.45, 66.45, Math.PI);
  kotak(1.3, 0.08, 0.6, kayu, 8.4, 0.85, 68.8, { padat: true });
  // portal terbuka
  silinder(0.12, 0.12, 1.1, kuning, 4.4, 0.55, 64, 10, { padat: true });
  for (let i = 0; i < 6; i++) kotak(0.12, 0.62, 0.12, i % 2 ? merah : putih, 4.4, 1.35 + i * 0.6, 64);
  // warung & toko
  const warung = (x, z, nama, hex) => {
    kotak(6, 3, 4, bertekstur('tembok', '#f1e3c4', 3), x, 1.5, z - 1, { padat: true });
    kotak(6.4, 0.2, 4.6, warna('#555b63', 0.5, 0.5), x, 3.15, z - 0.8);
    for (let i = 0; i < 10; i++) kotak(0.6, 0.06, 1.8, warna(i % 2 ? '#f4f4f0' : hex), x - 2.7 + i * 0.6, 2.45, z + 1.7, { rx: 0.25 });
    papan(nama, 5.4, 0.55, x, 2.85, z + 1.52, 0, { latar: hex });
    kotak(4.6, 0.9, 0.7, kayu, x, 0.45, z + 1.5, { padat: true });
    for (let i = 0; i < 14; i++) silinder(0.09, 0.09, 0.3, warna(['#d9412b', '#2d8a4e', '#e9b824', '#2867b2'][i % 4], 0.2), x - 2 + i * 0.3, 1.07, z + 1.5, 8);
    for (let r = 0; r < 3; r++) { kotak(5, 0.06, 0.3, kayu, x, 1.2 + r * 0.45, z + 1.15);
      for (let i = 0; i < 16; i++) kotak(0.2, 0.28, 0.14, warna(['#c0392b', '#f39c12', '#16a085', '#8e44ad', '#ecf0f1'][(i + r) % 5]), x - 2.3 + i * 0.3, 1.37 + r * 0.45, z + 1.18); }
    kotak(1.8, 0.08, 0.4, kayu, x - 1.6, 0.45, z + 3, { padat: true }); kursi.push({ x: x - 1.6, y: 0, z: z + 3, ry: 0 });
  };
  warung(-18, 55, 'WARUNG BU SRI', '#b3342c'); warung(-30, 55, 'LAUNDRY BERSIH', '#1f6fb2'); warung(20, 55, 'APOTEK SEHAT', '#1c7c54');

  // ---------- TAMAN, LAPANGAN, MUSHOLLA ----------
  kotak(3, 0.05, 56, paving, -34, 0.03, -61, { ry: Math.PI / 2 });
  // gazebo
  kotak(5, 0.35, 5, kayu, -50, 0.17, -63, { padat: true });
  for (const dx of [-2.2, 2.2]) for (const dz of [-2.2, 2.2]) silinder(0.11, 0.11, 2.7, kayu, -50 + dx, 1.7, -63 + dz, 8, { padat: true });
  B.add(new THREE.ConeGeometry(4.2, 1.8, 4), bertekstur('genteng', '#8a5a36', 2), -50, 3.9, -63, Math.PI / 4);
  kotak(3, 0.1, 0.5, kayu, -50, 0.8, -64.6); kursi.push({ x: -50, y: 0.35, z: -64.6, ry: 0 });
  // ayunan
  for (const x of [-40, -36]) for (const s of [-1, 1]) silinder(0.07, 0.07, 2.9, merah, x, 1.35, -64 + s * 0.6, 8, { rx: -s * 0.42, padat: false });
  silinder(0.07, 0.07, 4.2, kuning, -38, 2.65, -64, 8, { rz: Math.PI / 2 });
  for (const x of [-39, -37]) { for (const d of [-0.25, 0.25]) silinder(0.015, 0.015, 2.1, besi, x + d, 1.6, -64, 5); kotak(0.6, 0.07, 0.3, kayu, x, 0.55, -64); kursi.push({ x, y: 0.05, z: -64, ry: 0 }); }
  // perosotan
  kotak(1.2, 0.12, 1.2, kayu, -28, 1.5, -66, { padat: true });
  for (const dx of [-0.55, 0.55]) for (const dz of [-0.55, 0.55]) silinder(0.06, 0.06, 1.5, warna('#2867b2'), -28 + dx, 0.75, -66 + dz, 8);
  kotak(0.9, 0.08, 2.6, kuning, -28, 0.82, -64.3, { rx: 0.6 });
  for (let i = 1; i <= 3; i++) kotak(0.9, i * 0.4, 0.35, kayu, -28, i * 0.2, -68 + i * 0.35, { padat: true });
  // kolam
  silinder(3.6, 3.8, 0.4, beton, -14, 0.2, -63, 28, { padat: true }); silinder(3.2, 3.2, 0.04, air, -14, 0.42, -63, 28);
  for (let i = 0; i < 6; i++) silinder(0.3, 0.3, 0.02, daunPadat, -14 + Math.cos(i * 1.7) * 2, 0.45, -63 + Math.sin(i * 1.7) * 2, 10);
  // lapangan badminton
  kotak(16, 0.05, 9, warna('#2f7a57', 0.9), -62, 0.03, -67.2);
  for (const z of [-71.5, -67.2, -62.9]) kotak(15.6, 0.02, 0.09, putih, -62, 0.07, z);
  for (const x of [-69.8, -64, -60, -54.2]) kotak(0.09, 0.02, 8.6, putih, x, 0.07, -67.2);
  for (const z of [-71.8, -62.6]) silinder(0.07, 0.07, 1.6, besi, -62, 0.8, z, 8, { padat: true });
  for (let i = 0; i < 8; i++) kotak(0.02, 0.02, 9.1, putih, -62, 0.9 + i * 0.09, -67.2);
  for (let z = -71.7; z <= -62.7; z += 0.3) kotak(0.015, 0.66, 0.015, putih, -62, 1.21, z);
  fisika.tambah(-62.05, -61.95, -71.7, -62.7, 0, 1.55);
  // musholla
  kotak(34, 0.08, 16, keramik, 27, 0.02, -61, { padat: false });
  kotak(12, 4, 9, bertekstur('tembok', '#f7f4ea', 3), 27, 2, -63.5, { padat: true });
  for (let i = 0; i < 5; i++) { const x = 22.2 + i * 2.4;
    kotak(1.2, 2.2, 0.08, i === 2 ? kayu : nyalaJendela, x, 1.3, -58.95);
    B.add(new THREE.CircleGeometry(0.6, 16, 0, Math.PI), i === 2 ? kayu : nyalaJendela, x, 2.4, -58.9); }
  kotak(12.8, 0.35, 9.8, warna('#1c7c54'), 27, 4.15, -63.5);
  B.add(new THREE.SphereGeometry(2.6, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), warna('#1f8a63', 0.25, 0.6), 27, 4.6, -63.5);
  silinder(2.7, 2.7, 0.5, putih, 27, 4.55, -63.5, 28);
  silinder(0.04, 0.04, 1.0, kuning, 27, 7.6, -63.5); B.add(new THREE.TorusGeometry(0.3, 0.06, 8, 20, 4.6), warna('#e9b824', 0.2, 1), 27, 8.35, -63.5, 0, 0, 2.4);
  silinder(0.8, 1.0, 9, putih, 38, 4.5, -65, 10, { padat: true }); silinder(1.2, 1.2, 0.25, warna('#1c7c54'), 38, 8, -65, 12);
  bola(0.9, warna('#1f8a63', 0.25, 0.6), 38, 9.4, -65, 1, 1.2, 1);
  papan('MUSHOLLA AL-IKHLAS\nZona Damai', 6, 1.1, 27, 3.4, -58.85, 0, { w: 768, h: 160, ukuran: 52 });

  // pohon taman & pinggir
  for (const [x, z] of [[-44, -57], [-32, -58], [-20, -68], [-8, -57], [-22, -56], [50, -62], [62, -55], [56, -68], [38, 58], [50, 60], [62, 55], [-50, 60], [-62, 57]]) pohon(x, z, 2.8 + acak());
  for (const x of [-9, 8]) for (const z of [-56, -66]) palem(x, z, 5);
  // bangku taman
  for (const [x, z] of [[-20, -59], [-44, -66], [50, -55]]) {
    kotak(2, 0.1, 0.55, kayu, x, 0.5, z, { padat: true }); kotak(2, 0.5, 0.08, kayu, x, 0.85, z - 0.28);
    for (const d of [-0.85, 0.85]) kotak(0.08, 0.5, 0.5, hitam, x + d, 0.25, z);
    kursi.push({ x, y: 0, z, ry: 0 });
  }

  // ---------- TEMBOK KELILING & LINGKUNGAN LUAR ----------
  for (let a = -72; a < 72; a += 6) {
    for (const [x, z, ry] of [[a + 3, -72, 0], [a + 3, 72, 0], [-72, a + 3, Math.PI / 2], [72, a + 3, Math.PI / 2]]) {
      if (z === 72 && Math.abs(x) < 9) continue;
      kotak(6, 2.6, 0.3, beton, x, 1.3, z, { ry, padat: true }); kotak(0.45, 2.9, 0.45, bata, x + (ry ? 0 : 3), 1.45, z + (ry ? 3 : 0));
    }
  }
  for (let i = 0; i < 150; i++) {
    const a = acak() * Math.PI * 2, r = 85 + acak() * 55, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 2 + acak() * 3;
    silinder(0.2, 0.35, h, kayu, x, h / 2, z, 6); bola(1.8 + acak() * 1.6, daunPadat, x, h + 1.2, z, 1, 0.85, 1);
  }
  for (let i = 0; i < 9; i++) {                 // gunung di kejauhan
    const a = i * 0.72, h = 35 + acak() * 40;
    B.add(new THREE.ConeGeometry(60 + acak() * 40, h, 24), warna('#4d6b72', 1), Math.cos(a) * 290, h / 2 - 4, Math.sin(a) * 290);
  }

  // awan
  const matAwan = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, roughness: 1 });
  for (let i = 0; i < 16; i++) {
    const g = new THREE.Group();
    for (let j = 0; j < 6; j++) { const s = new THREE.Mesh(new THREE.SphereGeometry(4 + acak() * 5, 10, 8), matAwan); s.position.set(j * 5 - 14, acak() * 2, acak() * 6); s.scale.y = 0.45; g.add(s); }
    g.position.set(acak() * 400 - 200, 62 + acak() * 25, acak() * 400 - 200); scene.add(g); awanAnim.push(g);
  }

  B.selesai(scene);

  // ---------- LANGIT & CAHAYA ----------
  const langit = new Sky(); langit.scale.setScalar(1000); scene.add(langit);
  const u = langit.material.uniforms; u.turbidity.value = 4; u.rayleigh.value = 1.6; u.mieCoefficient.value = 0.004; u.mieDirectionalG.value = 0.8;
  const hemi = new THREE.HemisphereLight('#cfe6ff', '#5a5340', 1);
  const surya = new THREE.DirectionalLight('#fff1d6', 2.6);
  surya.castShadow = true; surya.shadow.mapSize.set(2048, 2048); surya.shadow.bias = -0.0004; surya.shadow.normalBias = 0.03;
  Object.assign(surya.shadow.camera, { left: -35, right: 35, top: 35, bottom: -35, near: 1, far: 200 });
  scene.add(hemi, surya, surya.target);
  scene.fog = new THREE.Fog('#bcd6ea', 90, 420);
  const lampuNyata = Array.from({ length: 6 }, () => { const l = new THREE.PointLight('#ffca7a', 0, 16, 1.6); scene.add(l); return l; });
  const pmrem = new THREE.PMREMGenerator(renderer);
  const langitEnv = new THREE.Scene(); const salinan = new Sky(); salinan.scale.setScalar(1000); langitEnv.add(salinan);
  let envLama = null, jamEnv = -99, pilihan = null, hitungLampu = 0;
  const arah = new THREE.Vector3();

  function aturWaktu(jam, fokus) {
    const sudut = (jam - 6) / 12 * Math.PI;                    // 6 = terbit, 18 = terbenam
    arah.set(Math.cos(sudut), Math.sin(sudut), 0.35).normalize();
    u.sunPosition.value.copy(arah);
    const terang = Math.max(0, Math.min(1, arah.y * 3 + 0.15));
    surya.intensity = 2.8 * terang; hemi.intensity = 0.25 + 0.9 * terang;
    surya.color.setHSL(0.09, 0.9, 0.62 + 0.3 * Math.min(1, Math.max(0, arah.y)));
    surya.position.copy(fokus).addScaledVector(arah, 80); surya.target.position.copy(fokus);
    scene.fog.color.setRGB(0.03 + 0.66 * terang, 0.05 + 0.74 * terang, 0.1 + 0.77 * terang);
    renderer.toneMappingExposure = 0.45 + 0.2 * terang;
    for (const m of jendelaMat) m.emissiveIntensity = (1 - terang) * (m === nyalaLampu ? 3 : 0.8);
    if (Math.abs(jam - jamEnv) > 0.4) {
      jamEnv = jam; salinan.material.uniforms.sunPosition.value.copy(arah);
      const baru = pmrem.fromScene(langitEnv, 0, 0.1, 2000);
      scene.environment = baru.texture; scene.environmentIntensity = 0.55;
      if (envLama) envLama.dispose(); envLama = baru;
    }
    return 1 - terang;
  }

  return {
    fisika, pintu, kursi,
    aturPilihanWaktu(j) { pilihan = j; jamEnv = -99; },
    perbarui(dt, fokus, orang) {
      const jam = pilihan ?? ((Date.now() / 1000 / 50 + 9) % 24);       // 1 jam game = 50 detik
      const gelap = aturWaktu(jam, fokus);
      if ((hitungLampu += dt) > 0.3) {
        hitungLampu = 0;
        lampu.sort((a, b) => a.distanceToSquared(fokus) - b.distanceToSquared(fokus));
      }
      lampuNyata.forEach((l, i) => { l.position.copy(lampu[i]); l.intensity = gelap * 22; });
      for (const p of pintu) {
        const dekat = orang.some(o => (o.x - p.x) ** 2 + (o.z - p.z) ** 2 < 3.2);
        p.buka += ((dekat ? 1 : 0) - p.buka) * Math.min(1, dt * 6);
        p.g.rotation.y = p.buka * 1.7;
        p.kol.mati = p.buka > 0.5;
      }
      for (const a of awanAnim) { a.position.x += dt * 0.8; if (a.position.x > 220) a.position.x = -220; }
      return jam;
    },
  };
}
