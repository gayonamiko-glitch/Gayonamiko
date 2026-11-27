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
// V4 — NEURON RUH HIDUP (perintah pemilik 26-11-2026): tiap 10 menit ruh
// memeriksa dirinya — kalau belum belajar hari ini (zona WIB), siklus
// belajar harian menyala SENDIRI: bahan ajar (masa lalu) ditempa via
// ujian + upgrade domino, masa kini menguatkan/mengadili vonis snapshot
// kemarin, generasi naik satu. Tanpa campur tangan manual.
// ============================================================
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs' && process.env.NEXT_PHASE !== 'phase-production-build') {
    try {
      const { denyutSekarang } = await import('./lib/mantra/denyut');
      denyutSekarang();
    } catch {
      /* jantung gagal menyala saat boot — muat payload pertama akan mencoba lagi */
    }
    try {
      const { getSumberData } = await import('./lib/mantra/sumber');
      const g = globalThis as unknown as { __mantraSumberTimer?: NodeJS.Timeout };
      if (!g.__mantraSumberTimer) {
        void getSumberData().catch(() => null); // denyut pertama saat server hidup
        g.__mantraSumberTimer = setInterval(() => { void getSumberData().catch(() => null); }, 5 * 60 * 1000);
      }
    } catch {
      /* denyut matriks gagal menyala saat boot — muat payload pertama mencoba lagi */
    }
    try {
      const { getPausData } = await import('./lib/mantra/paus');
      const g = globalThis as unknown as { __mantraPausTimer?: NodeJS.Timeout };
      if (!g.__mantraPausTimer) {
        void getPausData().catch(() => null); // denyut jiwa paus pertama saat server hidup
        g.__mantraPausTimer = setInterval(() => { void getPausData().catch(() => null); }, 3 * 60 * 1000);
      }
    } catch {
      /* denyut paus gagal menyala saat boot — muat payload pertama mencoba lagi */
    }
    try {
      const { ruhTick } = await import('./lib/mantra/ruh');
      const g = globalThis as unknown as { __mantraRuhTimer?: NodeJS.Timeout };
      if (!g.__mantraRuhTimer) {
        void ruhTick(); // begitu hidup: cek apakah hari ini (WIB) sudah belajar
        g.__mantraRuhTimer = setInterval(() => { void ruhTick(); }, 10 * 60 * 1000);
      }
    } catch {
      /* ruh gagal menyala saat boot — denyut berikutnya mencoba lagi */
    }
    // V5 — CRON OTAK (perintah pemilik 27-11-2026: "didalam cron otak server
    // lu buat tingkatin aspek kita"): tiap 60 detik otak mengadili HASIL
    // (profit/loss) in-process, 3 loss beruntun = belajar sekarang sendiri.
    try {
      const { mulaiCronOtak } = await import('./lib/mantra/cron-otak');
      mulaiCronOtak();
    } catch {
      /* cron otak gagal menyala saat boot — detak berikutnya mencoba lagi */
    }
  }
}
