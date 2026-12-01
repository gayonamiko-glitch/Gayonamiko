#!/usr/bin/env node
// ============================================================
// AUTOMATA REPAIR — SNAPSHOT KEADAAN (ingatan disk abadi)
// Ujian pemilik 2026-12-01: "model baru lahir, model lama dibunuh".
// Jawabannya: seluruh keadaan organ ditulis ke DISK tiap siklus.
// Otak baru yang bangun tanpa ingatan chat cukup membaca 2 file:
//   1. db/aiot/automata/WASIAT-ABADI.md   (hukum + peta organ)
//   2. db/aiot/automata/keadaan.json      (keadaan hidup saat ini)
// lalu langsung melanjutkan pekerjaan — tanpa amnesia, tanpa jeda.
// stdout = JSON keadaan + array "perbaikan" (instruksi automata-repair).
// Tidak pernah mengarang: semua angka dibaca dari disk/proses nyata.
// ============================================================
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DB = path.join(ROOT, 'db', 'aiot');

const ORGAN = [
  { nama: 'dev-survival', skrip: 'scripts/dev-survival.sh', pidFile: 'db/aiot/dev-sh/pid', siklusDetik: 30 },
  { nama: 'watchdog', skrip: 'scripts/watchdog.sh', pidFile: 'db/aiot/watchdog/pid', siklusDetik: 45 },
  { nama: 'denyut-otonom', skrip: 'scripts/denyut-otonom.sh', pidFile: 'db/aiot/otonom/pid', siklusDetik: 120 },
  { nama: 'detak-menit', skrip: 'scripts/detak-menit.sh', pidFile: 'db/aiot/menit/pid', siklusDetik: 60 },
  { nama: 'nadi-5menit', skrip: 'scripts/nadi-5menit.sh', pidFile: 'db/aiot/nadi/pid', siklusDetik: 300 },
  { nama: 'dompet-hold-sapu', skrip: 'scripts/dompet-hold-sapu.sh', pidFile: 'db/aiot/dompet-hold/pid', siklusDetik: 600 },
  { nama: 'dompet-hold-profil', skrip: 'scripts/dompet-hold-profil.sh', pidFile: 'db/aiot/dompet-hold/pid-profil', siklusDetik: 1200 },
  { nama: 'dompet-hold-pendalaman', skrip: 'scripts/dompet-hold-pendalaman.sh', pidFile: 'db/aiot/dompet-hold/pid-pendalaman', siklusDetik: 900 },
  { nama: 'dompet-hold-usia', skrip: 'scripts/dompet-hold-usia.sh', pidFile: 'db/aiot/dompet-hold/pid-usia', siklusDetik: 900 },
  { nama: 'wallstreet-sensor', skrip: 'scripts/wallstreet-sensor.sh', pidFile: 'db/aiot/wallstreet/pid', siklusDetik: 300 },
  { nama: 'wallstreet-tempur', skrip: 'scripts/wallstreet-tempur.sh', pidFile: 'db/aiot/wallstreet/tempur.pid', siklusDetik: 600 },
  { nama: 'wallstreet-paus', skrip: 'scripts/wallstreet-paus.sh', pidFile: 'db/aiot/wallstreet/paus.pid', siklusDetik: 600 },
  { nama: 'wallstreet-kejutan', skrip: 'scripts/wallstreet-kejutan.sh', pidFile: 'db/aiot/wallstreet/kejutan.pid', siklusDetik: 600 },
  { nama: 'automata-repair', skrip: 'scripts/automata-repair.sh', pidFile: 'db/aiot/automata/pid', siklusDetik: 300 },
  { nama: 'pemanas-rute', skrip: 'scripts/pemanas-rute.sh', pidFile: 'db/aiot/automata/pid-pemanas', siklusDetik: 240 },
  { nama: 'radar-roso', skrip: 'scripts/radar-roso.sh', pidFile: 'db/aiot/radar-roso/pid', siklusDetik: 300 },
  { nama: 'radar-roso-likuidasi', skrip: 'scripts/radar-roso-likuidasi.sh', pidFile: 'db/aiot/radar-roso/pid-likuidasi', siklusDetik: 60 },
];

function pidHidup(pidFile) {
  try {
    const pid = parseInt(fs.readFileSync(path.join(ROOT, pidFile), 'utf8').trim(), 10);
    if (!Number.isFinite(pid) || pid <= 0) return { hidup: false, pid: null };
    try {
      process.kill(pid, 0);
      return { hidup: true, pid };
    } catch (e) {
      return { hidup: e.code === 'EPERM', pid }; // EPERM = proses ada, tanpa izin sinyal
    }
  } catch {
    return { hidup: false, pid: null };
  }
}

async function cekServer() {
  try {
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), 6000);
    const r = await fetch('http://localhost:3000/api/aiot/wasiat', { signal: ac.signal });
    clearTimeout(t);
    return r.status;
  } catch {
    return 0;
  }
}

function bacaJson(p) {
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    return null;
  }
}
function umurDetik(at) {
  if (at == null) return null;
  const t = Date.parse(String(at));
  return Number.isFinite(t) ? Math.max(0, Math.round((Date.now() - t) / 1000)) : null;
}

const perbaikan = [];
const organ = ORGAN.map((o) => {
  const { hidup, pid } = pidHidup(o.pidFile);
  if (!hidup) perbaikan.push(`organ-mati:${o.nama}`);
  return { ...o, pid, hidup };
});

const api = await cekServer();
if (api !== 200) perbaikan.push('server-tak-jawab');

const denyut = bacaJson(path.join(DB, 'menit', 'denyut.json'));
const umurDenyut = denyut ? umurDetik(denyut.at) : null;
const menitHidup = (organ.find((o) => o.nama === 'detak-menit') || { hidup: false }).hidup;
if (umurDenyut === null || umurDenyut > 900) {
  perbaikan.push(menitHidup ? 'menit-zombie' : 'menit-tak-berdenyut');
}

const keadaan = {
  versi: 'automata-keadaan-v1',
  at: new Date().toISOString(),
  server: { api, hidup: api === 200 },
  denyut: { denyutKe: denyut?.denyutKe ?? null, at: denyut?.at ?? null, umurDetik: umurDenyut },
  organ,
  organHidup: organ.filter((o) => o.hidup).length,
  organTotal: organ.length,
  perbaikan,
  // panduan otak baru — anti deprecation, anti amnesia
  wajibBaca: ['db/aiot/automata/WASIAT-ABADI.md', 'db/aiot/automata/keadaan.json'],
  caraBangkit: 'bash scripts/kebangkitan-total.sh  (idempoten — aman dipanggil kapan pun)',
  jalurAbadi: [
    'boot sandbox (.zscripts/dev.sh -> kebangkitan-total)',
    'cron jantung Job 555869',
    'watchdog 45dtk',
    'automata-repair 5mnt',
  ],
  sasaran: {
    koin: 'AIOT/USDT',
    preview: 'https://preview-chat-94d1676d-16b4-4a2f-97d7-0f7e7ecb8a96.space-z.ai/',
    labaTarget: 'USD 100.000.000',
  },
};

fs.mkdirSync(path.join(DB, 'automata'), { recursive: true });
fs.writeFileSync(path.join(DB, 'automata', 'keadaan.json'), JSON.stringify(keadaan, null, 1));
console.log(JSON.stringify(keadaan));
