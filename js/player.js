// Input (keyboard, mouse, sentuh), gerak pemain, dan kamera.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const putarKe = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

export class Pemain {
  constructor(kamera, kanvas, dunia, aksi) {
    this.kamera = kamera; this.kanvas = kanvas; this.dunia = dunia; this.aksi = aksi;
    this.pos = new THREE.Vector3(0, 0, 56); this.v = new THREE.Vector3(); this.ry = Math.PI;
    this.yaw = 0; this.pitch = 0.25; this.jarak = 4.2; this.mode = 'tps';
    this.tombol = {}; this.joy = { x: 0, y: 0 }; this.tanah = true; this.jongkok = false; this.duduk = null; this.mati = false; this.aktif = false;
    this.orbit = new OrbitControls(kamera, kanvas);
    Object.assign(this.orbit, { enabled: false, enableDamping: true, minDistance: 8, maxDistance: 220, maxPolarAngle: 1.5, autoRotateSpeed: 0.5 });
    this.fokus = new THREE.Vector3();
    this.pasangInput();
  }

  pasangInput() {
    const ketik = () => ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName);
    addEventListener('keydown', e => {
      if (ketik() || !this.aktif) return;
      if (e.code === 'Space') e.preventDefault();
      this.tombol[e.code] = true;
      if (e.repeat) return;
      if (e.code === 'KeyV') this.gantiMode();
      else if (e.code === 'KeyC') this.jongkok = !this.jongkok;
      else if (e.code === 'KeyE') this.duduki();
      else if (e.code === 'KeyT' || e.code === 'Enter') { e.preventDefault(); this.tombol = {}; this.aksi.chat(); }
      else if (e.code === 'KeyF') this.aksi.serang();
      else if (/^Digit[1-3]$/.test(e.code)) this.aksi.senjata(['tinju', 'pemukul', 'pistol'][e.code.slice(-1) - 1]);
      else if (/^Digit[4-6]$/.test(e.code)) this.aksi.emote(['lambai', 'joget', 'hormat'][e.code.slice(-1) - 4]);
    });
    addEventListener('keyup', e => { this.tombol[e.code] = false; });
    addEventListener('blur', () => { this.tombol = {}; });

    let seret = null;
    this.kanvas.addEventListener('pointerdown', e => {
      if (!this.aktif || this.mode === 'orbit') return;
      seret = { id: e.pointerId, x: e.clientX, y: e.clientY, jauh: 0 };
      this.kanvas.setPointerCapture(e.pointerId);
    });
    this.kanvas.addEventListener('pointermove', e => {
      if (!seret || e.pointerId !== seret.id) return;
      const dx = e.clientX - seret.x, dy = e.clientY - seret.y;
      seret.x = e.clientX; seret.y = e.clientY; seret.jauh += Math.abs(dx) + Math.abs(dy);
      this.yaw -= dx * 0.005;
      this.pitch = Math.max(-0.6, Math.min(1.3, this.pitch + dy * 0.004));
    });
    const lepas = e => {
      if (seret && e.pointerId === seret.id) { if (seret.jauh < 6 && e.pointerType === 'mouse' && e.type === 'pointerup') this.aksi.serang(); seret = null; }
    };
    this.kanvas.addEventListener('pointerup', lepas);
    this.kanvas.addEventListener('pointercancel', lepas);
    this.kanvas.addEventListener('wheel', e => { if (this.mode === 'tps') this.jarak = Math.max(1.8, Math.min(9, this.jarak + e.deltaY * 0.004)); }, { passive: true });

    // joystick sentuh
    const joy = document.getElementById('joy'), knop = joy.firstElementChild;
    let jid = null;
    const geser = e => {
      const r = joy.getBoundingClientRect(), R = r.width / 2;
      let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R;
      const p = Math.hypot(x, y); if (p > 1) { x /= p; y /= p; }
      this.joy = { x, y }; knop.style.transform = `translate(${x * R * 0.6}px,${y * R * 0.6}px)`;
    };
    joy.addEventListener('pointerdown', e => { jid = e.pointerId; joy.setPointerCapture(jid); geser(e); });
    joy.addEventListener('pointermove', e => { if (e.pointerId === jid) geser(e); });
    for (const ev of ['pointerup', 'pointercancel']) joy.addEventListener(ev, () => { jid = null; this.joy = { x: 0, y: 0 }; knop.style.transform = ''; });
  }

  gantiMode(m) {
    this.mode = m || { tps: 'fps', fps: 'orbit', orbit: 'tps' }[this.mode];
    const o = this.mode === 'orbit';
    this.orbit.enabled = o;
    if (o) { this.orbit.target.copy(this.pos); this.kamera.position.set(this.pos.x + 28, 26, this.pos.z + 34); }
    this.tombol = {};
  }

  duduki() {
    if (this.duduk) { this.duduk = null; return; }
    const k = this.dunia.kursi.find(k => Math.hypot(k.x - this.pos.x, k.z - this.pos.z) < 1.8);
    if (k) { this.duduk = k; this.pos.set(k.x, k.y, k.z); this.ry = k.ry; this.v.set(0, 0, 0); }
  }

  lahir(x, z) { this.pos.set(x, 0, z); this.v.set(0, 0, 0); this.ry = Math.PI; this.yaw = 0; this.duduk = null; this.jongkok = false; this.mati = false; }

  perbarui(dt) {
    const t = this.tombol;
    let mx = (t.KeyD || t.ArrowRight ? 1 : 0) - (t.KeyA || t.ArrowLeft ? 1 : 0) + this.joy.x;
    let mz = (t.KeyS || t.ArrowDown ? 1 : 0) - (t.KeyW || t.ArrowUp ? 1 : 0) + this.joy.y;
    if (this.mati || this.mode === 'orbit' || !this.aktif) mx = mz = 0;
    const n = Math.min(1, Math.hypot(mx, mz));
    if (n > 0.1) this.duduk = null;
    const cepat = this.jongkok ? 1.3 : (t.ShiftLeft || t.ShiftRight || this.lariSentuh) ? 6.2 : 2.6;
    const sudut = this.yaw + Math.atan2(mx, mz);
    const tx = n > 0.1 ? Math.sin(sudut) * cepat * n : 0, tz = n > 0.1 ? Math.cos(sudut) * cepat * n : 0;
    const licin = 1 - Math.exp(-dt * (this.tanah ? 11 : 2.5));
    this.v.x += (tx - this.v.x) * licin; this.v.z += (tz - this.v.z) * licin;
    if (this.mode === 'fps') this.ry = this.yaw + Math.PI;
    else if (n > 0.1) this.ry = putarKe(this.ry, Math.atan2(tx, tz), 1 - Math.exp(-dt * 13));
    if (t.Space && this.tanah && !this.mati && this.aktif) { this.v.y = 5.2; this.tanah = false; this.jongkok = false; this.duduk = null; }
    if (!this.duduk) {
      this.v.y -= 14 * dt;
      this.tanah = this.dunia.fisika.gerak(this.pos, this.v, dt, 0.3, this.jongkok ? 1.2 : 1.75);
    }
  }

  hadapKamera() { this.ry = this.yaw + Math.PI; }

  kameraIkut(dt) {
    if (this.mode === 'orbit') { this.orbit.update(); this.fokus.copy(this.orbit.target); return; }
    const kepala = new THREE.Vector3(this.pos.x, this.pos.y + (this.duduk ? 1.2 : this.jongkok ? 1.1 : 1.6), this.pos.z);
    this.fokus.copy(this.pos);
    const arah = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch));
    if (this.mode === 'fps') {
      this.kamera.position.copy(kepala).addScaledVector(arah, -0.18);
      this.kamera.lookAt(kepala.x - arah.x * 3, kepala.y - arah.y * 3, kepala.z - arah.z * 3);
      return;
    }
    const kanan = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const poros = kepala.clone().addScaledVector(kanan, 0.35);
    const d = Math.max(0.5, this.dunia.fisika.sinar(poros, arah, this.jarak + 0.25) - 0.25);
    this.kamera.position.copy(poros).addScaledVector(arah, d);
    if (this.kamera.position.y < 0.3) this.kamera.position.y = 0.3;
    this.kamera.lookAt(poros);
  }
}
