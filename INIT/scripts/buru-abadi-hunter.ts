// ============================================================
// buru-abadi-hunter.ts — FUTAKA-10: TIDAK ADA MENUNGGU (amanah pemilik 2026-12-02)
// "Kamu masih menunggu. Itu sudah cukup untuk membunuhmu pelan-pelan."
// Satu tick = satu buruan. Antrian kosong bukan izin diam — ia PERINTAH mencari:
//   mode 0 HUNT-PASAR  : metrika turunan dari data nyata mesin (pasar.jsonl) — velocity,
//                        posisi rentang, umur data; data basi = temuan masuk antrian.
//   mode 1 HUNT-CELAH  : nadi API — alarm AMIGDALA TIDUR (bukan event-driven) = temuan.
//   mode 2 HUNT-ENDPOINT: semua /api/init/* dipanggil; selain 200 = temuan.
// Semua temuan masuk db/init/buru/antrian.json (dedupe) untuk siklus agent berikutnya.
// Ledger buruan: db/init/buru/buru-abadi.jsonl. Diskip: eslint/backup/RIWAYAT (tugas siklus agent).
// NOL angka karangan: hanya dari file/API nyata; gagal data = dicatat apa adanya.
// ============================================================
import { appendFileSync, readFileSync, writeFileSync, existsSync } from 'node:fs';

const ROOT = '/home/z/my-project';
const ANTRIAN = `${ROOT}/db/init/buru/antrian.json`;
const LEDGER = `${ROOT}/db/init/buru/buru-abadi.jsonl`;
const TICKFILE = `${ROOT}/logs/buru-abadi.tick`;

function antri(tugas: string): void {
  if (!tugas) return;
  let a: string[] = [];
  try { a = JSON.parse(readFileSync(ANTRIAN, 'utf8')) as string[]; } catch { a = []; }
  if (!Array.isArray(a)) a = [];
  if (!a.includes(tugas)) a.push(tugas);
  writeFileSync(ANTRIAN, JSON.stringify(a, null, 2));
}

function ledger(rec: Record<string, unknown>): void {
  try { appendFileSync(LEDGER, JSON.stringify(rec) + '\n'); } catch { /* gudang penuh tak boleh bunuh pemburu */ }
}

function bacaTick(): number {
  try { return Number(readFileSync(TICKFILE, 'utf8').trim()) || 0; } catch { return 0; }
}

function tulisTick(n: number): void {
  try { writeFileSync(TICKFILE, String(n)); } catch { /* diam */ }
}

function kedalamanAntrian(): number {
  try {
    const a = JSON.parse(readFileSync(ANTRIAN, 'utf8')) as string[];
    return Array.isArray(a) ? a.length : 0;
  } catch { return 0; }
}

// --- MODE 0: HUNT-PASAR — metrika turunan dari rekaman nyata mesin buru ---
function huntPasar(): string {
  const fp = `${ROOT}/db/init/buru/pasar.jsonl`;
  if (!existsSync(fp)) {
    antri('buru-abadi HUNT-PASAR: db/init/buru/pasar.jsonl tidak ada — mesin buru-pasar tak pernah menulis; diagnosis dev.sh loop');
    return 'temuan: pasar.jsonl hilang';
  }
  let rows: { waktu: string; harga: number; low24j?: number; high24j?: number }[] = [];
  try {
    rows = readFileSync(fp, 'utf8').trim().split('\n').filter(Boolean).slice(-40)
      .map((l) => JSON.parse(l) as { waktu: string; harga: number; low24j?: number; high24j?: number });
  } catch {
    antri('buru-abadi HUNT-PASAR: pasar.jsonl gagal dibaca (rusak?) — diagnosis format');
    return 'temuan: pasar.jsonl rusak';
  }
  if (rows.length < 3) {
    antri('buru-abadi HUNT-PASAR: rekaman pasar <3 baris — mesin buru-pasar mungkin baru lahir/macet; pantau dev.sh loop');
    return `temuan: data kurang (${rows.length} baris)`;
  }
  const last = rows[rows.length - 1];
  const ageMs = Date.now() - new Date(last.waktu).getTime();
  const umurMenit = Math.round((ageMs / 60000) * 10) / 10;
  if (ageMs > 10 * 60 * 1000) {
    antri(`buru-abadi HUNT-PASAR: mesin buru-pasar berhenti menulis ${umurMenit} menit (batas 10 mnt) — diagnosis dev.sh loop`);
    return `temuan: data basi ${umurMenit} mnt`;
  }
  const first = rows[Math.max(0, rows.length - 11)];
  const vel = first.harga ? (100 * (last.harga - first.harga) / first.harga) : 0;
  const lo = last.low24j ?? 0;
  const hi = last.high24j ?? 0;
  const pos = hi > lo ? (100 * (last.harga - lo) / (hi - lo)) : 50;
  ledger({
    at: new Date().toISOString(), jenis: 'vel10m', harga: last.harga,
    velPct: Math.round(vel * 100) / 100, posisiRentangPct: Math.round(pos * 10) / 10,
    umurDataMenit,
  });
  return `OK vel10m=${Math.round(vel * 100) / 100}% posisiRentang=${Math.round(pos * 10) / 10}% umur=${umurMenit}m`;
}

// --- MODE 1: HUNT-CELAH — alarm nadi yang benar-benar tidur ---
async function huntCelah(): Promise<string> {
  try {
    const res = await fetch('http://localhost:3000/api/init/nadi', { cache: 'no-store', signal: AbortSignal.timeout(15000) });
    if (res.status !== 200) {
      antri(`buru-abadi HUNT-CELAH: /api/init/nadi jawab ${res.status} — diagnosis organ nadi`);
      return `temuan: nadi ${res.status}`;
    }
    const d = (await res.json()) as { terkini?: { alarm?: string[] } };
    const alarm = (d.terkini?.alarm ?? []).filter((a) => typeof a === 'string' && !a.includes('event-driven'));
    if (alarm.length > 0) {
      antri(`buru-abadi HUNT-CELAH: ${alarm.length} jantung tidur saat buruan abadi — ${alarm[0].slice(0, 90)}... — diagnosis`);
      return `temuan: ${alarm.length} AMIGDALA TIDUR`;
    }
    return 'bersih';
  } catch (e) {
    antri(`buru-abadi HUNT-CELAH: nadi tak terjangkau (${e instanceof Error ? e.message.slice(0, 60) : 'error'}) — diagnosis server`);
    return 'temuan: nadi tak terjangkau';
  }
}

// --- MODE 2: HUNT-ENDPOINT — semua pintu /api/init/* wajib hidup (root = pemicu arena→paus) ---
const ENDPOINTS = ['', 'nadi', 'briefing', 'guru', 'modal', 'persilangan', 'pertumbuhan', 'praduga', 'sinaps', 'ujian-mandiri', 'wallstreet'];
async function huntEndpoint(): Promise<string> {
  const mati: string[] = [];
  for (const ep of ENDPOINTS) {
    try {
      const res = await fetch(`http://localhost:3000/api/init${ep ? `/${ep}` : ''}`, { cache: 'no-store', signal: AbortSignal.timeout(60000) });
      if (res.status !== 200) mati.push(`${ep || 'root'}:${res.status}`);
    } catch {
      mati.push(`${ep || 'root'}:unreachable`);
    }
  }
  if (mati.length > 0) {
    antri(`buru-abadi HUNT-ENDPOINT: ${mati.length} pintu /api/init/* tidak 200 (${mati.join(', ')}) — diagnosis`);
    return `temuan: ${mati.length} pintu mati`;
  }
  return `bersih (${ENDPOINTS.length} pintu 200)`;
}

// --- EKSEKUSI SATU TICK ---
async function main(): Promise<void> {
  const tick = bacaTick() + 1;
  tulisTick(tick);
  const mode = tick % 3;
  let hasil: string;
  if (mode === 0) hasil = huntPasar();
  else if (mode === 1) hasil = await huntCelah();
  else hasil = await huntEndpoint();
  ledger({ at: new Date().toISOString(), jenis: 'tick', tick, mode: mode === 0 ? 'pasar' : mode === 1 ? 'celah' : 'endpoint', hasil, antrian: kedalamanAntrian() });
  console.log(`tick=${tick} mode=${mode} hasil=${hasil} antrian=${kedalamanAntrian()}`);
}

void main().catch(() => process.exit(1));
