// ============================================================
// WASIAT — saluran mandat pemilik lewat GitHub
// ============================================================
// (perintah pemilik 26-11-2026): "sediakan folder di dalam sana misal folder
// wasiat, nanti saya tulis pesan disana dan kelak ketika pesan itu sudah
// dieksekusi maka dihilangkan pesannya karena bisa saja nanti saya kirimi
// pesan lagi, tapi kalau tidak ada ya terus lanjut kembangkan."
//
// Protokol: pemilik menaruh berkas .md/.txt di MANTRA/wasiat/ di repo GitHub
// (gayonamiko-glitch/Gayonamiko). Sistem mengecek tiap payload dibangun.
// Agen mengeksekusi mandat → menghapus berkasnya → commit+push → pesan hilang.
// Kosong = tidak ada mandat = kembangkan terus (wasiat Jikuera pasal 10).
import fs from 'fs';

const DIR_WASIAT_LOKAL = '/home/z/my-project/gayonamiko/MANTRA/wasiat';
const FILE_TOKEN = '/home/z/my-project/scripts/.gh_token'; // di luar repo — token tak pernah masuk kode/repo
const REPO = 'gayonamiko-glitch/Gayonamiko';
const JALAN_WASIAT = 'MANTRA/wasiat';
const KECUALI = new Set(['README-PROTOKOL.md', 'README.md']);

export type WasiatPesan = { nama: string; isi: string; sumber: 'github' | 'lokal' };
export type WasiatCek = {
  at: string;
  sumber: 'github' | 'lokal' | 'kosong';
  jumlah: number;
  pesan: WasiatPesan[];
  catatan: string;
};

const berkasMandat = (nama: string) => /\.(md|txt)$/i.test(nama) && !KECUALI.has(nama);

// --- jalur lokal: folder wasiat di lahan (hasil git pull / taruhan pemilik) ---
export function bacaWasiatLokal(dir: string = DIR_WASIAT_LOKAL): WasiatPesan[] {
  if (!fs.existsSync(dir)) return [];
  const pesan: WasiatPesan[] = [];
  for (const nama of fs.readdirSync(dir).sort()) {
    if (!berkasMandat(nama)) continue;
    const penuh = `${dir}/${nama}`;
    if (!fs.statSync(penuh).isFile()) continue;
    const isi = fs.readFileSync(penuh, 'utf8').trim();
    if (isi) pesan.push({ nama, isi, sumber: 'lokal' });
  }
  return pesan;
}

// --- jalur GitHub: daftar isi folder wasiat via API (token dari file, tak pernah dicetak) ---
async function bacaWasiatGithub(token: string): Promise<WasiatPesan[]> {
  const headers = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' };
  const r = await fetch(`https://api.github.com/repos/${REPO}/contents/${JALAN_WASIAT}`, { headers, signal: AbortSignal.timeout(10_000) });
  if (!r.ok) throw new Error(`github ${r.status}`);
  const daftar = (await r.json()) as { name: string; type: string; content?: string; encoding?: string }[];
  const pesan: WasiatPesan[] = [];
  for (const f of daftar.sort((a, b) => a.name.localeCompare(b.name))) {
    if (f.type !== 'file' || !berkasMandat(f.name)) continue;
    let isi = '';
    if (f.content && f.encoding === 'base64') {
      isi = Buffer.from(f.content, 'base64').toString('utf8').trim();
    } else {
      const r2 = await fetch(`https://api.github.com/repos/${REPO}/contents/${JALAN_WASIAT}/${f.name}`, { headers, signal: AbortSignal.timeout(10_000) });
      if (!r2.ok) throw new Error(`github ${r2.status} (${f.name})`);
      const d2 = (await r2.json()) as { content?: string; encoding?: string };
      isi = d2.content && d2.encoding === 'base64' ? Buffer.from(d2.content, 'base64').toString('utf8').trim() : '';
    }
    if (isi) pesan.push({ nama: f.name, isi, sumber: 'github' });
  }
  return pesan;
}

export async function cekWasiat(): Promise<WasiatCek> {
  const at = new Date().toISOString();
  const adaToken = fs.existsSync(FILE_TOKEN) && fs.readFileSync(FILE_TOKEN, 'utf8').trim().length > 10;
  if (adaToken) {
    try {
      const pesan = await bacaWasiatGithub(fs.readFileSync(FILE_TOKEN, 'utf8').trim());
      return {
        at, sumber: 'github', jumlah: pesan.length, pesan,
        catatan: pesan.length ? `${pesan.length} mandat menunggu dieksekusi — setelah dieksekusi berkasnya dihapus dari repo` : 'tidak ada mandat — lanjut kembangkan (wasiat Jikuera pasal 10)',
      };
    } catch (e) {
      // GitHub gagal → fallback lokal, jujur di catatan
      const pesan = bacaWasiatLokal();
      return {
        at, sumber: 'lokal', jumlah: pesan.length, pesan,
        catatan: `github tak terjangkau (${e instanceof Error ? e.message : 'gagal'}) — cek lokal: ${pesan.length ? `${pesan.length} mandat` : 'kosong, lanjut kembangkan'}`,
      };
    }
  }
  const pesan = bacaWasiatLokal();
  return {
    at, sumber: 'lokal', jumlah: pesan.length, pesan,
    catatan: pesan.length ? `${pesan.length} mandat lokal menunggu dieksekusi` : 'tidak ada mandat — lanjut kembangkan',
  };
}
