// Tabrakan ringan: kotak sejajar sumbu + grid. Tanpa dependensi.
const SEL = 8;
export class Fisika {
  constructor(batas = 71) { this.grid = new Map(); this.batas = batas; }
  tambah(x0, x1, z0, z1, y0, y1) {
    const b = { x0, x1, z0, z1, y0, y1, mati: false };
    for (let i = Math.floor(x0 / SEL); i <= Math.floor(x1 / SEL); i++)
      for (let j = Math.floor(z0 / SEL); j <= Math.floor(z1 / SEL); j++) {
        const k = i + ',' + j;
        if (!this.grid.has(k)) this.grid.set(k, []);
        this.grid.get(k).push(b);
      }
    return b;
  }
  cari(x0, x1, z0, z1) {
    const s = new Set();
    for (let i = Math.floor(x0 / SEL); i <= Math.floor(x1 / SEL); i++)
      for (let j = Math.floor(z0 / SEL); j <= Math.floor(z1 / SEL); j++)
        for (const b of this.grid.get(i + ',' + j) || []) if (!b.mati) s.add(b);
    return s;
  }
  lantai(x, z, kaki, r = 0.25) {
    let y = 0;
    for (const b of this.cari(x - r, x + r, z - r, z + r))
      if (x + r > b.x0 && x - r < b.x1 && z + r > b.z0 && z - r < b.z1 && b.y1 <= kaki + 0.45 && b.y1 > y) y = b.y1;
    return y;
  }
  dorong(p, r, tinggi) {
    for (const b of this.cari(p.x - r, p.x + r, p.z - r, p.z + r)) {
      if (b.y1 <= p.y + 0.45 || b.y0 >= p.y + tinggi) continue;
      const cx = Math.max(b.x0, Math.min(p.x, b.x1)), cz = Math.max(b.z0, Math.min(p.z, b.z1));
      const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-9) {
        const d = Math.sqrt(d2);
        p.x += dx / d * (r - d); p.z += dz / d * (r - d);
      } else {
        const kiri = p.x - b.x0, kanan = b.x1 - p.x, atas = p.z - b.z0, bawah = b.z1 - p.z;
        const m = Math.min(kiri, kanan, atas, bawah);
        if (m === kiri) p.x = b.x0 - r; else if (m === kanan) p.x = b.x1 + r;
        else if (m === atas) p.z = b.z0 - r; else p.z = b.z1 + r;
      }
    }
  }
  // p = {x,y,z}, v = {x,y,z}. Mengembalikan true bila menapak.
  gerak(p, v, dt, r = 0.32, tinggi = 1.7) {
    const n = Math.max(1, Math.ceil(Math.hypot(v.x, v.z) * dt / 0.12));
    for (let i = 0; i < n; i++) {
      p.x += v.x * dt / n; p.z += v.z * dt / n;
      this.dorong(p, r, tinggi);
    }
    p.x = Math.max(-this.batas, Math.min(this.batas, p.x));
    p.z = Math.max(-this.batas, Math.min(this.batas, p.z));
    const dasar = this.lantai(p.x, p.z, p.y);
    p.y += v.y * dt;
    if (p.y <= dasar) { p.y = dasar; v.y = 0; return true; }
    return false;
  }
  // jarak tembus sinar pertama (arah sudah dinormalkan)
  sinar(o, d, maks) {
    let hasil = maks;
    const ex = o.x + d.x * maks, ez = o.z + d.z * maks;
    for (const b of this.cari(Math.min(o.x, ex), Math.max(o.x, ex), Math.min(o.z, ez), Math.max(o.z, ez))) {
      let t0 = 0, t1 = hasil, kena = true;
      for (const [a, lo, hi] of [['x', b.x0, b.x1], ['y', b.y0, b.y1], ['z', b.z0, b.z1]]) {
        if (Math.abs(d[a]) < 1e-8) { if (o[a] < lo || o[a] > hi) { kena = false; break; } continue; }
        let u = (lo - o[a]) / d[a], w = (hi - o[a]) / d[a];
        if (u > w) [u, w] = [w, u];
        t0 = Math.max(t0, u); t1 = Math.min(t1, w);
        if (t0 > t1) { kena = false; break; }
      }
      if (kena && t0 < hasil) hasil = t0;
    }
    return hasil;
  }
}
