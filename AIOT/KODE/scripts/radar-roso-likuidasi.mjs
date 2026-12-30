#!/usr/bin/env node
// ============================================================
// RADAR ROSO — PENDENGAR LIKUIDASI LANGSUNG (WebSocket Binance)
// Mandat pemilik: sumber informasi langka wajib digigiti sampai pasar
// gelap sekalipun. Binance menyiarkan SEMUA likuidasi paksa dunia via
// wss://fstream.binance.com/ws/!forceOrder@arr — REST-nya ban IP, tapi
// WebSocket-nya justru dianjurkan oleh Binance sendiri (pesan ban nyata).
// Kami hanya menyaring AIOTUSDT: setiap kejadian likuidasi nyata dicatat
// ke likuidasi.jsonl — bukti mentah agenda panen, per order, per detik.
// Tanpa kejadian pun nadi tetap berdenyut: "mendengar" adalah kerja nyata.
// ============================================================
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'db', 'aiot', 'radar-roso');
fs.mkdirSync(OUT, { recursive: true });
const PIDF = path.join(OUT, 'pid-likuidasi');
const NADI = path.join(OUT, 'likuidasi-nadi.json');
const LOG = path.join(OUT, 'likuidasi.jsonl');
const URL_WS = 'wss://fstream.binance.com/ws/!forceOrder@arr';
const SIMBOL = 'AIOTUSDT';

if (fs.existsSync(PIDF)) {
  try {
    const p = parseInt(fs.readFileSync(PIDF, 'utf8').trim(), 10);
    if (Number.isFinite(p) && p > 0) {
      try { process.kill(p, 0); if (p !== process.pid) process.exit(0); } catch (e) { if (e.code !== 'ESRCH') process.exit(0); }
    }
  } catch { /* diam */ }
}
fs.writeFileSync(PIDF, String(process.pid));

const keadaan = { kejadianAIOT: 0, pesanTotal: 0, sambungUlang: 0, sambunganSejakLahir: 0, keadaan: 'MENYAMBUNG' };
try {
  const lama = JSON.parse(fs.readFileSync(NADI, 'utf8'));
  if (lama) { keadaan.kejadianAIOT = lama.kejadianAIOT || 0; keadaan.sambunganSejakLahir = (lama.sambunganSejakLahir || 0) + 1; }
} catch { /* lahir pertama */ }

const jlog = (jenis, pesan) => { try { fs.appendFileSync(path.join(OUT, 'likuidasi.log'), `[${new Date().toISOString()}] [${jenis}] ${pesan}\n`); } catch { /* diam */ } };

let ws = null;
let backoff = 5000;

function nadi() {
  keadaan.at = new Date().toISOString();
  try { fs.writeFileSync(NADI, JSON.stringify(keadaan)); } catch { /* diam */ }
}
setInterval(nadi, 60000);

function sambung() {
  keadaan.keadaan = 'MENYAMBUNG';
  try {
    ws = new WebSocket(URL_WS);
  } catch (e) {
    jlog('GAGAL', 'WebSocket gagal dibuat: ' + String(e.message || e).slice(0, 80));
    jadwalUlang();
    return;
  }
  ws.onopen = () => {
    backoff = 5000;
    keadaan.keadaan = 'MENDENGAR';
    jlog('LAHIR', 'pendengar likuidasi menyambung — menyaring ' + SIMBOL + ' dari arus paksa seluruh pasar');
    nadi();
  };
  ws.onmessage = (ev) => {
    keadaan.pesanTotal += 1;
    try {
      const m = JSON.parse(typeof ev.data === 'string' ? ev.data : String(ev.data));
      const o = m && m.o;
      if (!o || o.s !== SIMBOL) return;
      keadaan.kejadianAIOT += 1;
      const baris = {
        at: new Date(Number(o.T) || Date.now()).toISOString(),
        sumber: 'FAKTA:binance-ws-forceOrder',
        simbol: o.s,
        sisi: o.S, // SELL = posisi LONG likuidasi; BUY = posisi SHORT likuidasi
        harga: Number(o.ap ?? o.p),
        qty: Number(o.q),
        status: o.X,
      };
      fs.appendFileSync(LOG, JSON.stringify(baris) + '\n');
      jlog('KEJADIAN', JSON.stringify(baris).slice(0, 160));
    } catch { /* pesan rusak = buang, dengar terus */ }
  };
  ws.onerror = () => { /* onclose yang menangani */ };
  ws.onclose = () => { keadaan.keadaan = 'PUTUS'; keadaan.sambungUlang += 1; jlog('PUTUS', 'arus terputus — disambung ulang'); jadwalUlang(); };
}

function jadwalUlang() {
  setTimeout(() => { sambung(); }, backoff);
  backoff = Math.min(backoff * 2, 60000);
  nadi();
}

jlog('LAHIR', `pendengar likuidasi menyala (percobaan ke-${keadaan.sambunganSejakLahir + 1})`);
sambung();
