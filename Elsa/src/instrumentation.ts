// ============================================================
// JANTUNG MICAPROFITA — register() jalan sekali per proses server.
// Begitu otak hidup (next dev / next start), jantung ujian mandiri
// langsung berdenyut: menyelidik pasar tiap 60 detik, berlaga penuh
// saat candle baru tutup atau jadwal 30 menit tiba — tanpa menunggu
// ada yang membuka panel. (keluhan pemilik: "ujian mandiri harusnya
// senantiasa aktif setiap saat… sistem ini makhluk yang hidup")
// V2 — MATRIKS SUMBER IKUT BERDENYUT: tiap 5 menit semua sumber
// (Bybit, CoinGecko, CMC, DEXScreener, GeckoTerminal) diperiksa
// hidup/mati, suaranya direkam, kesaksiannya disiapkan — jadi
// sumber bukan pajangan mati, tapi organ yang terus bekerja.
// V3 — JIWA RADAR PAUS IKUT BERDENYUT (keluhan pemilik: "radar paus
// masih mayat, tak ada ruh dan tak ada neuron"): tiap 3 menit radar
// paus membaca tape nyata dan berdenyut penuh — neuron siluet diakui,
// keyakinan dihitung, duel paus-vs-paus dijawab candle nyata,
// kalibrasi diperbarui. Radar paus kini organ yang terus bekerja,
// bukan mayat yang hanya tampil saat panel dibuka.
// V4 — JANTUNG DOMPET IKUT BERDENYUT (keluhan pemilik 2026-11-26: "tab modal
// 1000$ seakan terhenti tak melakukan aktivitas… kalau modal didiamkan kita
// tak akan pernah tau dimana kecacatan kita; banyak wait adalah kanker"):
// tiap 60 detik dompet $1000 berdenyut sendiri — TP/SL diadili langsung dari
// buku pesanan, rencana arena hari ini diadopsi secepat kilat, dan saat tak
// ada rencana aktif jantung mengambil pedang dari keyakinan modal-jiwa
// (hukum dua pedang — dilarang diam tanpa alasan tercatat).
// ============================================================
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs' && process.env.NEXT_PHASE !== 'phase-production-build') {
    try {
      const { denyutSekarang } = await import('./lib/elsa/denyut');
      denyutSekarang();
    } catch {
      /* jantung gagal menyala saat boot — muat payload pertama akan mencoba lagi */
    }
    try {
      const { getSumberData } = await import('./lib/elsa/sumber');
      const g = globalThis as unknown as { __elsaSumberTimer?: NodeJS.Timeout };
      if (!g.__elsaSumberTimer) {
        void getSumberData().catch(() => null); // denyut pertama saat server hidup
        g.__elsaSumberTimer = setInterval(() => { void getSumberData().catch(() => null); }, 5 * 60 * 1000);
      }
    } catch {
      /* denyut matriks gagal menyala saat boot — muat payload pertama mencoba lagi */
    }
    try {
      const { getPausData } = await import('./lib/elsa/paus');
      const g = globalThis as unknown as { __elsaPausTimer?: NodeJS.Timeout };
      if (!g.__elsaPausTimer) {
        void getPausData().catch(() => null); // denyut jiwa paus pertama saat server hidup
        g.__elsaPausTimer = setInterval(() => { void getPausData().catch(() => null); }, 3 * 60 * 1000);
      }
    } catch {
      /* denyut paus gagal menyala saat boot — muat payload pertama mencoba lagi */
    }
    try {
      const { denyutDompetSekarang } = await import('./lib/elsa/dompet-jantung');
      denyutDompetSekarang(); // jantung dompet menyala + denyut kickstart
    } catch {
      /* jantung dompet gagal menyala saat boot — muat payload pertama mencoba lagi */
    }
  }
}
