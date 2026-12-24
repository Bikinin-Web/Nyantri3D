// Komunikasi: Supabase (auth, fungsi, realtime) + Apps Script (daftar).
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_KEY, GAS_URL, DOMAIN_EMAIL } from './config.js';

export const siap = !SUPABASE_URL.includes('ISI-');
export const sb = siap ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;
const email = u => `${u.trim().toLowerCase()}@${DOMAIN_EMAIL}`;

export async function rpc(nama, args) {
  const { data, error } = await sb.rpc(nama, args);
  if (error) throw new Error(error.message);
  return data;
}

export async function daftar(username, password, kode) {
  if (GAS_URL.includes('ISI-')) {                       // tanpa Apps Script
    if (!/^[a-z0-9_]{3,16}$/.test(username)) throw new Error('Username 3-16 karakter: huruf, angka, garis bawah');
    const { error } = await sb.auth.signUp({ email: email(username), password });
    if (error) throw new Error(error.message);
    return;
  }
  // text/plain supaya tidak memicu preflight CORS di Apps Script
  const r = await fetch(GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ aksi: 'daftar', username, password, kode }) });
  const j = await r.json();
  if (!j.ok) throw new Error(j.pesan);
}

export async function masuk(username, password) {
  const { error } = await sb.auth.signInWithPassword({ email: email(username), password });
  if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Username atau password salah' : error.message);
}

export async function sambung({ gerak, kena, bunuh, chat, pergi, status }) {
  await sb.realtime.setAuth();
  const move = sb.channel('komplek:move', { config: { private: true, broadcast: { self: false } } })
    .on('broadcast', { event: 'm' }, m => gerak(m.payload))
    .on('broadcast', { event: 'bye' }, m => pergi(m.payload.i));
  const server = sb.channel('komplek:server', { config: { private: true } })
    .on('broadcast', { event: 'hit' }, m => kena(m.payload))
    .on('broadcast', { event: 'kill' }, m => bunuh(m.payload))
    .on('broadcast', { event: 'chat' }, m => chat(m.payload));
  let tersambung = false;
  move.subscribe(s => { tersambung = s === 'SUBSCRIBED'; status(s); });
  server.subscribe();
  return {
    kirim(event, payload) { if (tersambung) move.send({ type: 'broadcast', event, payload }); },
    async tutup() { await sb.removeChannel(move); await sb.removeChannel(server); },
  };
}
