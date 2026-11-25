// ============================================================
// JANTUNG MICAPROFITA — register() jalan sekali per proses server.
// Begitu otak hidup (next dev / next start), jantung ujian mandiri
// langsung berdenyut: menyelidik pasar tiap 60 detik, berlaga penuh
// saat candle baru tutup atau jadwal 30 menit tiba — tanpa menunggu
// ada yang membuka panel. (keluhan pemilik: "ujian mandiri harusnya
// senantiasa aktif setiap saat… sistem ini makhluk yang hidup")
// ============================================================
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs' && process.env.NEXT_PHASE !== 'phase-production-build') {
    try {
      const { denyutSekarang } = await import('./lib/elsa/denyut');
      denyutSekarang();
    } catch {
      /* jantung gagal menyala saat boot — muat payload pertama akan mencoba lagi */
    }
  }
}
