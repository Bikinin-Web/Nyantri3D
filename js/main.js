import * as THREE from 'three';
import { buatDunia, PETA, JALAN_X } from './world.js';
import { Karakter, PILIHAN, outfitAcak } from './character.js';
import { Pemain } from './player.js';
import { sb, siap, rpc, daftar, masuk, sambung } from './net.js';
import { ANGGARAN_PESAN } from './config.js';

const $ = id => document.getElementById(id);
const kanvas = $('kanvas');
const renderer = new THREE.WebGLRenderer({ canvas: kanvas, antialias: true, powerPreference: 'high-performance' });
const hp_ = matchMedia('(pointer: coarse)').matches;
renderer.setPixelRatio(Math.min(devicePixelRatio, hp_ ? 1.25 : 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene();
const kamera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 1500);
addEventListener('resize', () => { kamera.aspect = innerWidth / innerHeight; kamera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

const dunia = buatDunia(scene, renderer);
let saya = null, aku = null, jalur = null, hp = 100, senjata = 'tinju', serangBerikut = 0, aksiNo = 0, aksiNama = '';
const lain = new Map();            // id -> pemain lain
const namaCache = new Map();

const pemain = new Pemain(kamera, kanvas, dunia, {
  serang: () => serang(),
  chat: () => { $('chatInput').focus(); },
  senjata: n => pilihSenjata(n),
  emote: n => emote(n),
});
pemain.gantiMode('orbit'); pemain.orbit.target.set(0, 0, 0); kamera.position.set(55, 48, 80); pemain.orbit.autoRotate = true;

// ---------- warga NPC (gerak berdasarkan jam, sama di semua layar) ----------
const warga = Array.from({ length: 6 }, (_, i) => {
  const k = new Karakter({ ...outfitAcak(), kepala: ['peci', 'hijab', 'pendek', 'panjang', 'topi', 'hijab'][i] });
  scene.add(k.root);
  return { k, z: JALAN_X[i % 3] + (i < 3 ? 3.9 : -3.9), s: i % 2 ? 1 : -1, geser: i * 17 };
});
const satpam = new Karakter({ kepala: 'satpam', baju: '#ecf0f1', celana: '#1f2a44' });
satpam.root.position.set(6, 0, 66.8); satpam.root.rotation.y = -Math.PI / 2; scene.add(satpam.root);

// ---------- UI ----------
const pesan = (t, ms = 2500) => { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(pesan.t); pesan.t = setTimeout(() => ($('toast').hidden = true), ms); };
function catatan(teksnya, kelas = '') {
  const d = document.createElement('div'); d.textContent = teksnya; d.className = kelas; $('log').append(d);
  while ($('log').children.length > 7) $('log').firstChild.remove();
}
function tampilHp() { $('hpIsi').style.width = hp + '%'; $('hpTeks').textContent = 'HP ' + hp; }
function pilihSenjata(n) {
  senjata = n; aku?.aturSenjata(n);
  document.querySelectorAll('[data-senjata]').forEach(b => b.classList.toggle('aktif', b.dataset.senjata === n));
}
function emote(n) { if (!aku || pemain.mati) return; aku.mainkan(n); aksiNama = n; aksiNo++; kirim(true); }

for (const [k, daftarNilai] of Object.entries(PILIHAN)) {
  const sel = $('o_' + k);
  for (const v of daftarNilai.filter(v => v !== 'satpam')) sel.add(new Option(k === 'kepala' ? v : `${k} ${daftarNilai.indexOf(v) + 1}`, v));
  sel.onchange = async () => {
    if (!aku) return;
    aku.pasang({ ...aku.outfit, [k]: sel.value }); aku.aturSenjata(senjata);
    await rpc('ganti_penampilan', { p_outfit: aku.outfit }).catch(e => pesan(e.message));
    kirim(true);
  };
}

let mode = 'masuk';
$('tabDaftar').onclick = () => aturTab('daftar'); $('tabMasuk').onclick = () => aturTab('masuk');
function aturTab(m) {
  mode = m; $('tabDaftar').classList.toggle('aktif', m === 'daftar'); $('tabMasuk').classList.toggle('aktif', m === 'masuk');
  $('kode').hidden = m !== 'daftar'; $('tombolMasuk').textContent = m === 'daftar' ? 'Daftar & main' : 'Masuk'; $('galat').textContent = '';
}
$('form').onsubmit = async e => {
  e.preventDefault();
  if (!siap) return ($('galat').textContent = 'Isi dulu js/config.js (URL dan key Supabase).');
  const u = $('user').value.trim().toLowerCase(), p = $('pass').value;
  $('tombolMasuk').disabled = true; $('galat').textContent = '';
  try {
    if (mode === 'daftar') await daftar(u, p, $('kode').value);
    await masuk(u, p);
    await mulai();
  } catch (err) {
    $('galat').textContent = err.message.includes('DUNIA_PENUH') ? 'Dunia sedang penuh (maks 8 pemain).' : err.message;
  } finally { $('tombolMasuk').disabled = false; }
};
$('lihat').onclick = () => { $('login').hidden = true; $('tombolLogin').hidden = false; pemain.orbit.autoRotate = true; };
$('tombolLogin').onclick = () => { $('login').hidden = false; $('tombolLogin').hidden = true; };

// ---------- masuk dunia ----------
async function mulai() {
  saya = await rpc('masuk_dunia');
  const { data: { user } } = await sb.auth.getUser();
  saya.id = user.id;
  aku = new Karakter(saya.outfit?.baju ? saya.outfit : null);
  if (!saya.outfit?.baju) rpc('ganti_penampilan', { p_outfit: aku.outfit }).catch(() => {});
  for (const k of Object.keys(PILIHAN)) $('o_' + k).value = aku.outfit[k];
  scene.add(aku.root);
  jalur = await sambung({ gerak: terimaGerak, kena: terimaKena, bunuh: terimaBunuh, chat: c => catatan(`${c.u}: ${c.t}`), pergi: hapus,
    status: s => { if (s === 'SUBSCRIBED') { kirim(true); pesan('Tersambung. Selamat datang di komplek!'); } else if (s === 'CHANNEL_ERROR') pesan('Realtime gagal. Sudah jalankan schema.sql?', 6000); } });
  hp = saya.hp; tampilHp(); pilihSenjata('tinju');
  pemain.lahir(saya.x, saya.z); pemain.aktif = true; pemain.orbit.autoRotate = false; pemain.gantiMode('tps');
  $('login').hidden = true; $('hud').hidden = false; $('tombolLogin').hidden = true;
  papanSkor();
}

async function detak() {
  if (!saya) return;
  try {
    const nilai = await rpc('detak', { p_x: pemain.pos.x, p_z: pemain.pos.z });
    if (!pemain.mati) { hp = nilai; aku.aturHp(hp); tampilHp(); if (nilai <= 0) mati(); }
  } catch (e) { console.warn(e); }
}
setInterval(detak, 1500);
async function papanSkor() {
  if (!saya) return;
  const d = await rpc('papan_skor').catch(() => []);
  $('skor').replaceChildren(...d.map(r => { const li = document.createElement('li'); li.textContent = `${r.username}  ${r.kills} / ${r.deaths}`; return li; }));
}

// ---------- jaringan ----------
let terakhirKirim = 0, sidik = '';
const bulat = n => Math.round(n * 100) / 100;
const selang = () => { const N = lain.size + 1; return Math.max(0.1, N * N / ANGGARAN_PESAN); };
function kirim(paksa) {
  if (!jalur || !saya) return;
  const sekarang = performance.now() / 1000;
  const data = { i: saya.id, p: [bulat(pemain.pos.x), bulat(pemain.pos.y), bulat(pemain.pos.z)], r: bulat(pemain.ry),
    v: bulat(Math.hypot(pemain.v.x, pemain.v.z)), f: (pemain.tanah ? 0 : 1) | (pemain.jongkok ? 2 : 0) | (pemain.duduk ? 4 : 0) | (pemain.mati ? 8 : 0),
    w: senjata, a: [aksiNo, aksiNama], o: aku.outfit };
  const baru = JSON.stringify(data);
  const jeda = sekarang - terakhirKirim;
  if (lain.size === 0 && !paksa && jeda < 3) return;            // sendirian: hemat kuota
  if (!paksa && (jeda < selang() || (baru === sidik && jeda < 3))) return;
  terakhirKirim = sekarang; sidik = baru;
  jalur.kirim('m', data);
}

async function ambilNama(id) {
  if (namaCache.has(id)) return namaCache.get(id);
  const { data } = await sb.from('players').select('username,hp').eq('id', id).single();
  if (data) namaCache.set(id, data);
  return data;
}
const dimuat = new Set();
async function terimaGerak(d) {
  if (!d || d.i === saya.id || !Array.isArray(d.p) || !d.p.every(Number.isFinite)) return;
  let o = lain.get(d.i);
  if (!o) {
    if (dimuat.has(d.i)) return;
    dimuat.add(d.i);
    const info = await ambilNama(d.i).finally(() => dimuat.delete(d.i));
    if (!info || lain.has(d.i)) return;
    const k = new Karakter(d.o, info.username); k.aturHp(info.hp); scene.add(k.root);
    o = { id: d.i, k, nama: info.username, pos: new THREE.Vector3(...d.p), ry: d.r, antre: [], aksi: d.a?.[0] };
    k.root.position.copy(o.pos); lain.set(d.i, o);
    catatan(`${info.username} masuk ke komplek`, 'info');
    setTimeout(() => kirim(true), 200 + Math.random() * 300);    // supaya dia juga melihat kita
  }
  o.terlihat = performance.now();
  o.antre.push({ t: performance.now() / 1000, p: new THREE.Vector3(...d.p), r: d.r });
  if (o.antre.length > 10) o.antre.shift();
  o.v = d.v; o.f = d.f;
  if (d.o && JSON.stringify(d.o) !== JSON.stringify(o.k.outfit)) o.k.pasang(d.o);
  if (d.w !== o.k.senjata) o.k.aturSenjata(d.w);
  if (d.a && d.a[0] !== o.aksi) { o.aksi = d.a[0]; o.k.mainkan(d.a[1]); }
  o.k.mati = !!(d.f & 8);
}
function hapus(id) {
  const o = lain.get(id); if (!o) return;
  scene.remove(o.k.root); lain.delete(id); namaCache.delete(id); catatan(`${o.nama} keluar`, 'info');
}
// tampilkan pemain lain sedikit di masa lalu lalu interpolasi, supaya mulus
function gerakkanLain(dt) {
  const tunda = selang() * 1.25 + 0.08, waktu = performance.now() / 1000 - tunda;
  for (const o of lain.values()) {
    const a = o.antre;
    while (a.length > 2 && a[1].t <= waktu) a.shift();
    if (a.length) {
      const p0 = a[0], p1 = a[1] || p0;
      const u = p1.t > p0.t ? Math.max(0, Math.min(1, (waktu - p0.t) / (p1.t - p0.t))) : 1;
      const tujuan = p0.p.clone().lerp(p1.p, u);
      if (o.pos.distanceTo(tujuan) > 8) o.pos.copy(tujuan); else o.pos.lerp(tujuan, 1 - Math.exp(-dt * 18));
      o.ry += Math.atan2(Math.sin(p1.r - o.ry), Math.cos(p1.r - o.ry)) * (1 - Math.exp(-dt * 12));
    }
    o.k.root.position.copy(o.pos); o.k.root.rotation.y = o.ry;
    const diam = a.length && waktu > a[a.length - 1].t + 0.25;
    o.k.animasi(dt, { laju: diam ? 0 : o.v, udara: o.f & 1, vy: 1, jongkok: o.f & 2, duduk: o.f & 4 });
  }
}

// ---------- pertarungan ----------
const JANGKAU = { tinju: 2.2, pemukul: 2.8, pistol: 60 };
const JEDA = { tinju: 0.4, pemukul: 0.75, pistol: 0.5 };
function cariSasaran() {
  const mata = pemain.pos.clone(); mata.y += 1.35;
  let terbaik = null, nilai = Infinity;
  const bidik = new THREE.Vector3(); kamera.getWorldDirection(bidik);
  for (const o of lain.values()) {
    if (o.k.mati) continue;
    const dada = o.pos.clone(); dada.y += 1.1;
    const ke = dada.clone().sub(mata), jarak = ke.length();
    if (jarak > JANGKAU[senjata]) continue;
    let skor;
    if (senjata === 'pistol') {
      const dari = dada.clone().sub(kamera.position), maju = dari.dot(bidik);
      const meleset = dari.addScaledVector(bidik, -maju).length();   // jarak dari garis bidik
      if (maju < 0 || meleset > 0.75) continue;
      skor = meleset;
    } else {
      const depan = (ke.x * Math.sin(pemain.ry) + ke.z * Math.cos(pemain.ry)) / (Math.hypot(ke.x, ke.z) || 1);
      if (depan < 0.4) continue;
      skor = jarak;
    }
    if (dunia.fisika.sinar(mata, ke.normalize(), jarak) < jarak - 0.3) continue;   // terhalang tembok
    if (skor < nilai) { nilai = skor; terbaik = o; }
  }
  return terbaik;
}
async function serang() {
  if (!aku || pemain.mati || pemain.mode === 'orbit') return;
  const t = performance.now() / 1000;
  if (t < serangBerikut) return;
  serangBerikut = t + JEDA[senjata];
  pemain.duduk = null;
  if (senjata === 'pistol') pemain.hadapKamera();
  const s = cariSasaran();
  aku.mainkan(senjata); aksiNama = senjata; aksiNo++; kirim(true);
  if (!s) return;
  try {
    const r = await rpc('serang', { p_target: s.id, p_senjata: senjata, p_x: pemain.pos.x, p_z: pemain.pos.z });
    if (!r.ok && r.alasan === 'zona_aman') pesan('Zona damai: tidak bisa menyerang di musholla');
    else if (!r.ok && r.alasan === 'terlindung') pesan('Dia masih terlindung (baru lahir)');
  } catch (e) { console.warn(e); }
}
function terimaKena(d) {
  if (d.to === saya.id) {
    hp = d.hp; tampilHp(); aku.mainkan('kena'); aku.aturHp(hp);
    $('luka').classList.add('nyala'); setTimeout(() => $('luka').classList.remove('nyala'), 180);
    if (hp <= 0) mati();
  } else {
    const o = lain.get(d.to); if (!o) return;
    o.k.aturHp(d.hp); o.k.mainkan('kena'); if (d.hp <= 0) o.k.mati = true;
    if (d.from === saya.id) pesan(`Kena! HP ${o.nama}: ${d.hp}`, 900);
  }
}
function terimaBunuh(d) {
  catatan(`${d.killer} mengalahkan ${d.victim} (${d.senjata})`, 'bunuh');
  if (d.to === saya.id) mati();
  const o = lain.get(d.to); if (o) setTimeout(() => o.k.aturHp(100), 4500);
  papanSkor();
}
function mati() {
  if (pemain.mati) return;
  pemain.mati = true; aku.mati = true; hp = 0; tampilHp(); kirim(true);
  pesan('Kamu kalah. Hidup lagi dalam 5 detik...', 4800);
  const lagi = async () => {
    const r = await rpc('hidup_lagi').catch(() => null);
    if (!r || r.hp <= 0) return setTimeout(lagi, 1000);
    hp = r.hp; tampilHp(); aku.mati = false; aku.aturHp(hp); pemain.lahir(r.x, r.z); kirim(true);
  };
  setTimeout(lagi, 5000);
}

// ---------- tombol HUD ----------
document.querySelectorAll('[data-senjata]').forEach(b => (b.onclick = () => pilihSenjata(b.dataset.senjata)));
document.querySelectorAll('[data-emote]').forEach(b => (b.onclick = () => emote(b.dataset.emote)));
$('bKamera').onclick = () => pemain.gantiMode();
$('bSerang').onclick = () => serang();
$('bAksi').onclick = () => pemain.duduki();
$('bLari').onclick = () => { pemain.lariSentuh = !pemain.lariSentuh; $('bLari').classList.toggle('aktif', pemain.lariSentuh); };
$('bLompat').onpointerdown = () => (pemain.tombol.Space = true);
$('bLompat').onpointerup = $('bLompat').onpointercancel = $('bLompat').onpointerleave = () => (pemain.tombol.Space = false);
$('waktu').onchange = e => dunia.aturPilihanWaktu(e.target.value === '' ? null : +e.target.value);
$('chatForm').onsubmit = async e => {
  e.preventDefault();
  const t = $('chatInput').value.trim(); $('chatInput').value = ''; $('chatInput').blur();
  if (t) await rpc('kirim_chat', { p_pesan: t }).catch(x => pesan(x.message));
};
$('keluar').onclick = async () => {
  jalur?.kirim('bye', { i: saya.id });
  await rpc('keluar_dunia').catch(() => {});
  await sb.auth.signOut(); location.reload();
};
addEventListener('pagehide', () => jalur?.kirim('bye', { i: saya?.id }));

// ---------- minimap ----------
const peta = $('peta').getContext('2d');
function gambarPeta() {
  const S = 160, k = S / 148, X = x => (x + 74) * k;
  peta.fillStyle = '#3f6a35'; peta.fillRect(0, 0, S, S);
  peta.fillStyle = '#555'; peta.fillRect(X(-4), X(-60), 8 * k, 132 * k);
  for (const z of JALAN_X) peta.fillRect(X(-68), X(z - 3), 136 * k, 6 * k);
  peta.fillStyle = '#d9c8a5'; for (const r of PETA.rumah) peta.fillRect(X(r.x - 3), X(r.z - 3.5), 6 * k, 7 * k);
  const z = PETA.zonaAman; peta.fillStyle = 'rgba(80,200,255,.45)'; peta.fillRect(X(z.x0), X(z.z0), (z.x1 - z.x0) * k, (z.z1 - z.z0) * k);
  const titik = (p, c, r) => { peta.fillStyle = c; peta.beginPath(); peta.arc(X(p.x), X(p.z), r, 0, 7); peta.fill(); };
  for (const o of lain.values()) titik(o.pos, '#ff5d5d', 3);
  titik(pemain.pos, '#fff', 4);
}

// ---------- loop ----------
const jam = new THREE.Clock();
let hitungPeta = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(0.05, jam.getDelta());
  if (aku) {
    pemain.perbarui(dt);
    aku.root.position.copy(pemain.pos); aku.root.rotation.y = pemain.ry;
    aku.animasi(dt, { laju: Math.hypot(pemain.v.x, pemain.v.z) * (pemain.duduk ? 0 : 1), udara: !pemain.tanah && !pemain.duduk, vy: pemain.v.y, jongkok: pemain.jongkok, duduk: !!pemain.duduk });
    aku.root.visible = pemain.mode !== 'fps';
    kirim(false);
  }
  gerakkanLain(dt);
  const detikDunia = Date.now() / 1000;
  for (const w of warga) {
    const u = ((detikDunia * 1.1 + w.geser) % 100) / 100, bolak = u < 0.5 ? u * 2 : 2 - u * 2;
    const x = w.s * (9 + bolak * 55);
    w.k.root.position.set(x, 0.07, w.z); w.k.root.rotation.y = (u < 0.5 ? 1 : -1) * w.s * Math.PI / 2;
    w.k.animasi(dt, { laju: 1.2 });
  }
  satpam.animasi(dt, { laju: 0 });
  if (aku && satpam.root.position.distanceTo(pemain.pos) < 4 && !satpam.aksi) satpam.mainkan('hormat');
  pemain.kameraIkut(dt);
  const orang = [pemain.pos, ...[...lain.values()].map(o => o.pos)];
  const j = dunia.perbarui(dt, pemain.fokus, aku ? orang : []);
  for (const o of lain.values()) if (performance.now() - o.terlihat > 9000) hapus(o.id);
  if ((hitungPeta += dt) > 0.15) {
    hitungPeta = 0; gambarPeta();
    $('info').textContent = `${String(Math.floor(j)).padStart(2, '0')}:${String(Math.floor(j % 1 * 60)).padStart(2, '0')}  |  Online: ${aku ? lain.size + 1 : 0}`;
  }
  renderer.render(scene, kamera);
});
$('muat').hidden = true;
