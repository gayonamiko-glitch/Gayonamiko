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
  // output + toleransiDataDetik = UJIAN TAB PEMILIK 2026-12-02: "pid hidup bukan
  // bukti aktif — DATA yang harus segar". pidHidup hanya membuktikan proses
  // ada; output kadaluarsa = organ beku wajib terlihat. Backoff desain
  // (pendalaman WAF 90 mnt, usia siklus 6 jam) diberi toleransi lebih longgar
  // dan TIDAK masuk array perbaikan (hanya visibilitas jujur).
  { nama: 'dev-survival', skrip: 'scripts/dev-survival.sh', pidFile: 'db/aiot/dev-sh/pid', siklusDetik: 30, output: 'db/aiot/dev-sh/state.json', toleransiDataDetik: 1800 },
  { nama: 'watchdog', skrip: 'scripts/watchdog.sh', pidFile: 'db/aiot/watchdog/pid', siklusDetik: 45, output: 'db/aiot/watchdog/watchdog.log', toleransiDataDetik: 900 },
  { nama: 'denyut-otonom', skrip: 'scripts/denyut-otonom.sh', pidFile: 'db/aiot/otonom/pid', siklusDetik: 120, output: 'db/aiot/otonom/denyut.jsonl', toleransiDataDetik: 3600 },
  { nama: 'detak-menit', skrip: 'scripts/detak-menit.sh', pidFile: 'db/aiot/menit/pid', siklusDetik: 60, output: 'db/aiot/menit/denyut.json', toleransiDataDetik: 900 },
  { nama: 'nadi-5menit', skrip: 'scripts/nadi-5menit.sh', pidFile: 'db/aiot/nadi/pid', siklusDetik: 300, output: 'db/aiot/nadi/denyut.json', toleransiDataDetik: 3600 },
  { nama: 'dompet-hold-sapu', skrip: 'scripts/dompet-hold-sapu.sh', pidFile: 'db/aiot/dompet-hold/pid', siklusDetik: 600, output: 'db/aiot/dompet-hold/holders.json', toleransiDataDetik: 3600 },
  { nama: 'dompet-hold-profil', skrip: 'scripts/dompet-hold-profil.sh', pidFile: 'db/aiot/dompet-hold/pid-profil', siklusDetik: 1200, output: 'db/aiot/dompet-hold/profil.json', toleransiDataDetik: 7200 },
  { nama: 'dompet-hold-pendalaman', skrip: 'scripts/dompet-hold-pendalaman.sh', pidFile: 'db/aiot/dompet-hold/pid-pendalaman', siklusDetik: 900, output: 'db/aiot/dompet-hold/pendalaman.json', toleransiDataDetik: 9900 },
  { nama: 'dompet-hold-usia', skrip: 'scripts/dompet-hold-usia.sh', pidFile: 'db/aiot/dompet-hold/pid-usia', siklusDetik: 900, output: 'db/aiot/dompet-hold/usia.json', toleransiDataDetik: 25200 },
  { nama: 'wallstreet-sensor', skrip: 'scripts/wallstreet-sensor.sh', pidFile: 'db/aiot/wallstreet/pid', siklusDetik: 300, output: 'db/aiot/wallstreet/sensor.json', toleransiDataDetik: 1800 },
  { nama: 'wallstreet-tempur', skrip: 'scripts/wallstreet-tempur.sh', pidFile: 'db/aiot/wallstreet/tempur.pid', siklusDetik: 600, output: 'db/aiot/wallstreet/tempur.json', toleransiDataDetik: 2700 },
  { nama: 'wallstreet-paus', skrip: 'scripts/wallstreet-paus.sh', pidFile: 'db/aiot/wallstreet/paus.pid', siklusDetik: 600, output: 'db/aiot/wallstreet/paus.json', toleransiDataDetik: 2700 },
  { nama: 'wallstreet-kejutan', skrip: 'scripts/wallstreet-kejutan.sh', pidFile: 'db/aiot/wallstreet/kejutan.pid', siklusDetik: 600, output: 'db/aiot/wallstreet/kejutan.json', toleransiDataDetik: 2700 },
  { nama: 'automata-repair', skrip: 'scripts/automata-repair.sh', pidFile: 'db/aiot/automata/pid', siklusDetik: 300, output: 'db/aiot/automata/keadaan.json', toleransiDataDetik: 1800 },
  { nama: 'pemanas-rute', skrip: 'scripts/pemanas-rute.sh', pidFile: 'db/aiot/automata/pid-pemanas', siklusDetik: 240, output: 'db/aiot/automata/pemanas.jsonl', toleransiDataDetik: 1800 },
  { nama: 'radar-roso', skrip: 'scripts/radar-roso.sh', pidFile: 'db/aiot/radar-roso/pid', siklusDetik: 300, output: 'db/aiot/radar-roso/radar.json', toleransiDataDetik: 2400 },
  { nama: 'radar-roso-likuidasi', skrip: 'scripts/radar-roso-likuidasi.sh', pidFile: 'db/aiot/radar-roso/pid-likuidasi', siklusDetik: 60, output: 'db/aiot/radar-roso/likuidasi-nadi.json', toleransiDataDetik: 900 },
  // otak dalang (perintah pemilik 2026-12-02): MEKANIK DALANG — target lepas
  // dompet, target serok (magnet likuidasi), diskriminasi umpan/untung, papan pemicu
  { nama: 'radar-roso-dalang', skrip: 'scripts/radar-roso-dalang.sh', pidFile: 'db/aiot/radar-roso/pid-dalang', siklusDetik: 300, output: 'db/aiot/radar-roso/dalang.json', toleransiDataDetik: 2400 },
  // mesin hukum (doktrin pemilik 2026-12-02): hukum 36 AGENDA · 37 ARAH ·
  // 39 DALANG · 41 SIKLUS + detektor sweep + tangga verdict + alert
  { nama: 'radar-roso-hukum', skrip: 'scripts/radar-roso-hukum.sh', pidFile: 'db/aiot/radar-roso/pid-hukum', siklusDetik: 300, output: 'db/aiot/radar-roso/doktrin.json', toleransiDataDetik: 2400 },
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
  // UJIAN TAB 2026-12-02: kesegaran DATA, bukan cuma pid. Umur output dibaca
  // dari mtime file nyata — tidak pernah dikarang.
  let umurDataDetik = null;
  let dataTelat = false;
  if (o.output) {
    try {
      const st = fs.statSync(path.join(ROOT, o.output));
      umurDataDetik = Math.max(0, Math.round((Date.now() - st.mtimeMs) / 1000));
      dataTelat = umurDataDetik > (o.toleransiDataDetik ?? o.siklusDetik * 6);
      // TIDAK masuk `perbaikan` — backoff WAF (pendalaman 90 mnt) dan siklus
      // usia 6 jam adalah desain, bukan kematian; visibilitas saja.
    } catch {
      umurDataDetik = null; // file belum lahir — organ baru, bukan telat
    }
  }
  return { ...o, pid, hidup, umurDataDetik, dataTelat };
});

const dataTelatDaftar = organ.filter((o) => o.dataTelat).map((o) => `${o.nama}:${Math.round((o.umurDataDetik ?? 0) / 60)}mnt`);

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
  dataTelatDaftar,
  dataTelatJumlah: dataTelatDaftar.length,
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
