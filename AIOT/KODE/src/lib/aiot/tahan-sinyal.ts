// ============================================================
// AUTOMATA REPAIR — LAPISAN KLIEN: LAYAR TIDAK PERNAH KOSONG
// Ujian nyata pemilik 2026-12-01: sinyal 15 kb/detik, kunjungan preview =
// blank dan loading lama. Penyebab: fetch no-store + state awal null =
// layar menunggu jaringan, jaringan lambat = layar kosong lama.
//
// Hukum baru: DATA SISA (stale) DILUKIS DULU dari localStorage dalam
// hitungan milidetik — tanpa jaringan. Jaringan hanya menyegarkan, bukan
// satu-satunya sumber kehidupan layar. Sinyal mati sekalipun, pemilik
// tetap membaca informasi penting terakhir. "Seharusnya kamu mampu
// bertahan dan tetap memberikan informasi tanpa ketinggalan" — ini
// mekanismenya.
// ============================================================

const AWALAN = 'automata-sisa:';

interface KotakSisa<K> {
  at: string;
  data: K;
}

export function bacaSisa<K>(kunci: string): { data: K; at: string; umurMenit: number } | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(AWALAN + kunci);
    if (!raw) return null;
    const kotak = JSON.parse(raw) as KotakSisa<K>;
    const t = Date.parse(kotak.at);
    const umurMenit = Number.isFinite(t) ? Math.max(0, Math.round((Date.now() - t) / 60000)) : -1;
    return { data: kotak.data, at: kotak.at, umurMenit };
  } catch {
    return null;
  }
}

export function simpanSisa<K>(kunci: string, data: K): void {
  if (typeof window === 'undefined') return;
  try {
    const kotak: KotakSisa<K> = { at: new Date().toISOString(), data };
    window.localStorage.setItem(AWALAN + kunci, JSON.stringify(kotak));
  } catch {
    /* penuh = diamkan; sisa terakhir tetap berlaku di layar */
  }
}

// ambilTahan: fetch yang tahan sinyal lemah.
// - sukses  : simpan sisa, kembalikan data
// - error   : kembalikan null — data sisa di layar TIDAK dihapus;
//             kegagalan jaringan tidak boleh mengosongkan layar.
export async function ambilTahan<K>(kunci: string, url: string, init?: RequestInit): Promise<K | null> {
  try {
    const r = await fetch(url, init);
    const j = (await r.json()) as K & { error?: string };
    if (j && typeof j === 'object' && 'error' in j && j.error) return null;
    simpanSisa(kunci, j);
    return j;
  } catch {
    return null;
  }
}
