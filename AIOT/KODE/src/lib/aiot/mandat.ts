// ============================================================
// KOTAK MANDAT PEMILIK — kanal surat langsung GitHub
// (mandat pemilik, 2026-11-27): "sedikan folder di dalam sana
// misal folder wasiat, nanti saya tulis pesan disana dan kelak
// ketika pesan itu sudah dieksekusi maka dihilangkan pesannya —
// saya tidak perlu hubungi terus menerus di chat ini."
//
// Protokol (dijalankan dengan bukti, bukan karangan):
//   1. Pemilik menulis surat di repo GitHub: AIOT/WASIAT/SURAT-*.md
//   2. Penjaga mandat (interval 5 mnt + cron 30 mnt) menarik lahan,
//      mendeteksi surat baru → dicatat TERBACA (dedupe file+sha)
//   3. Surat masuk bus mencerdaskan → seluruh organ tahu perintah
//   4. Agen eksekusi mandat → status DIEKSEKUSI + bukti
//   5. Surat diarsip permanen (db/aiot/mandat/arsip/) lalu DIHAPUS
//      dari kotak oleh push — kotak kosong = lanjut kembangkan
//   6. Surat yang belum dieksekusi TIDAK PERNAH dihapus
// ============================================================
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const ROOT = '/home/z/my-project';
export const LAHAN_WASIAT = `${ROOT}/AIOT/AIOT/WASIAT`; // kotak surat di lahan GitHub (AIOT/WASIAT/)
const DIR_MANDAT = `${ROOT}/db/aiot/mandat`;
const FILE_KOTAK = `${DIR_MANDAT}/kotak.jsonl`;
const FILE_DIPROSES = `${DIR_MANDAT}/diproses.jsonl`;
const DIR_ARSIP = `${DIR_MANDAT}/arsip`;

export type SuratMandat = { file: string; at: string; sha256: string; byte: number; isi: string };
export type BarisKotak = { at: string; file: string; sha256: string; status: 'TERBACA' | 'DIEKSEKUSI'; ringkas: string; bukti?: string };

function pastiDir(): void {
  for (const d of [DIR_MANDAT, DIR_ARSIP]) {
    if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
  }
}

function bacaJsonl(p: string): BarisKotak[] {
  try {
    const out: BarisKotak[] = [];
    for (const l of fs.readFileSync(p, 'utf8').split('\n')) {
      const s = l.trim();
      if (!s) continue;
      try { out.push(JSON.parse(s) as BarisKotak); } catch { /* baris rusak dilewati */ }
    }
    return out;
  } catch { return []; }
}

function ringkasIsi(isi: string): string {
  const bersih = isi.replace(/\s+/g, ' ').trim();
  return bersih.length > 180 ? `${bersih.slice(0, 180)}…` : bersih;
}

/** daftar surat yang ADA di kotak lahan (GitHub AIOT/WASIAT/) */
export function daftarSurat(): SuratMandat[] {
  const out: SuratMandat[] = [];
  try {
    if (!fs.existsSync(LAHAN_WASIAT)) return out;
    for (const nama of fs.readdirSync(LAHAN_WASIAT).sort()) {
      if (!nama.startsWith('SURAT-') || !nama.endsWith('.md')) continue; // hanya surat; README & lainnya bukan mandat
      const full = path.join(LAHAN_WASIAT, nama);
      try {
        const isi = fs.readFileSync(full, 'utf8');
        out.push({
          file: nama,
          at: fs.statSync(full).mtime.toISOString(),
          sha256: crypto.createHash('sha256').update(isi).digest('hex').slice(0, 16),
          byte: Buffer.byteLength(isi),
          isi,
        });
      } catch { /* file sedang ditulis — denyut berikutnya */ }
    }
  } catch { /* lahan belum ada di disk */ }
  return out;
}

/** status efektif per file+sha: baris terakhir di kotak.jsonl menang */
function statusEfektif(): Map<string, BarisKotak> {
  const m = new Map<string, BarisKotak>();
  for (const b of bacaJsonl(FILE_KOTAK)) m.set(`${b.file}#${b.sha256}`, b);
  return m;
}

/** deteksi surat baru → catat TERBACA (dedupe file+sha; surat tak pernah dibaca dua kali) */
export function prosesKotak(): { baru: number; terbaca: BarisKotak[]; suratDiKotak: SuratMandat[] } {
  pastiDir();
  const efektif = statusEfektif();
  const surat = daftarSurat();
  let baru = 0;
  const kini = new Date().toISOString();
  const tambahan: BarisKotak[] = [];
  for (const s of surat) {
    const kunci = `${s.file}#${s.sha256}`;
    if (efektif.has(kunci)) continue; // sudah pernah dicatat (status apapun)
    tambahan.push({ at: kini, file: s.file, sha256: s.sha256, status: 'TERBACA', ringkas: ringkasIsi(s.isi) });
    efektif.set(kunci, tambahan[tambahan.length - 1]);
    baru += 1;
  }
  if (tambahan.length) {
    fs.appendFileSync(FILE_KOTAK, tambahan.map((b) => JSON.stringify(b)).join('\n') + '\n');
  }
  return { baru, terbaca: bacaJsonl(FILE_KOTAK), suratDiKotak: surat };
}

/** tandai mandat DIEKSEKUSI + arsip permanen; surat yang belum dieksekusi ditolak */
export function tandaiEksekusi(file: string, bukti: string): { ok: boolean; pesan: string; arsip?: string } {
  pastiDir();
  const surat = daftarSurat().find((s) => s.file === file);
  if (!surat) return { ok: false, pesan: `surat ${file} tidak ada di kotak lahan` };
  const efektif = statusEfektif();
  const kini = `${file}#${surat.sha256}`;
  const status = efektif.get(kini);
  if (status?.status === 'DIEKSEKUSI') return { ok: false, pesan: 'surat ini sudah pernah dieksekusi (dedupe aktif) — tidak dieksekusi dua kali' };
  if (!status) prosesKotak(); // surat belum tercatat — catat dulu, jujur pada urutan
  const baris: BarisKotak = { at: new Date().toISOString(), file, sha256: surat.sha256, status: 'DIEKSEKUSI', ringkas: ringkasIsi(surat.isi), bukti: bukti.slice(0, 500) };
  fs.appendFileSync(FILE_KOTAK, JSON.stringify(baris) + '\n');
  fs.appendFileSync(FILE_DIPROSES, JSON.stringify({ ...baris, arsip: `${DIR_ARSIP}/${file}` }) + '\n');
  const arsip = `${DIR_ARSIP}/${file}`;
  fs.writeFileSync(arsip, surat.isi); // arsip permanen — karya pemilik tidak pernah hilang
  return { ok: true, pesan: 'mandat DIEKSEKUSI + diarsip permanen — siap dihapus dari kotak oleh penjaga', arsip };
}

/** ringkasan untuk API & tab Wasiat: isi kotak sekarang + riwayat */
export function ringkasKotak(): {
  protokol: string; suratDiKotak: SuratMandat[]; kotak: BarisKotak[];
  dieksekusi: BarisKotak[]; arsipJumlah: number;
} {
  pastiDir();
  const semua = bacaJsonl(FILE_KOTAK);
  let arsipJumlah = 0;
  try { arsipJumlah = fs.readdirSync(DIR_ARSIP).filter((f) => f.endsWith('.md')).length; } catch { /* arsip kosong */ }
  return {
    protokol: 'Pemilik menulis AIOT/WASIAT/SURAT-<tanggal>-<judul>.md di GitHub → penjaga 5 mnt membaca → masuk bus organ → agen eksekusi → diarsip permanen → dihapus dari kotak (kotak kosong = lanjut kembangkan).',
    suratDiKotak: daftarSurat(),
    kotak: semua.slice(-40),
    dieksekusi: semua.filter((b) => b.status === 'DIEKSEKUSI').slice(-20),
    arsipJumlah,
  };
}
