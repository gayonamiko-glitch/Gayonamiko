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

// PELEBUR SISA (ujian pemilik 2026-12-02: "periksa setiap tab pastikan mereka
// aktif — kaya kasus Peta Waktu gak aktif"). Celah lama: payload fresh yang
// kehilangan SATU otak (mis. petaWaktu null sekejap) menimpa sisa dan tab yang
// tadi hidup tampil "belum aktif" — padahal data kemarin masih ada.
// Hukum baru: field fresh yang null DIWARISI dari sisa terbaik terakhir;
// field fresh yang terisi selalu menang (data paling segar). Layar tak
// pernah mundur ke keadaan mati setelah pernah hidup.
export function gabungSisa<T extends Record<string, unknown>>(sisa: T | null | undefined, fresh: T): T {
  if (!sisa || typeof sisa !== 'object') return fresh;
  const hasil: Record<string, unknown> = { ...fresh };
  const sisaRec = sisa as Record<string, unknown>;
  const warisan: string[] = [];
  for (const k of Object.keys(sisaRec)) {
    const f = (fresh as Record<string, unknown>)[k];
    const s = sisaRec[k];
    const freshLembar = f === null || f === undefined;
    const sisaHidup = s !== null && s !== undefined;
    if (freshLembar && sisaHidup) {
      hasil[k] = s;
      warisan.push(k);
    }
  }
  if (warisan.length) {
    // kejujuran: warisan sisa dicatat di log — timestamp per seksi tetap
    // menandai umur data sebenarnya, bukan pura-pura segar
    console.info(`[SISA] ${warisan.length} field diwarisi sisa: ${warisan.slice(0, 8).join(', ')}${warisan.length > 8 ? '…' : ''}`);
  }
  return hasil as T;
}
