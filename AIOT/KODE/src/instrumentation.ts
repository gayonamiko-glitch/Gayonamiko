// ============================================================
// JANTUNG MICAPROFITA — register() jalan sekali per proses server.
// Begitu otak hidup (next dev / next start), jantung ujian mandiri
// langsung berdenyut: menyelidik pasar tiap 60 detik, berlaga penuh
// saat candle baru tutup atau jadwal 30 menit tiba — tanpa menunggu
// ada yang membuka panel. (keluhan pemilik: "ujian mandiri harusnya
// senantiasa aktif setiap saat… sistem ini makhluk yang hidup")
// V2 — MATRIKS SUMBER IKUT BERDENYUT: tiap 5 menit semua sumber
// (Gate.io, CoinGecko, CMC, DEXScreener, GeckoTerminal) diperiksa
// hidup/mati, suaranya direkam, kesaksiannya disiapkan — jadi
// sumber bukan pajangan mati, tapi organ yang terus bekerja.
// V3 — JIWA RADAR PAUS IKUT BERDENYUT (keluhan pemilik: "radar paus
// masih mayat, tak ada ruh dan tak ada neuron"): tiap 3 menit radar
// paus membaca tape nyata dan berdenyut penuh — neuron siluet diakui,
// keyakinan dihitung, duel paus-vs-paus dijawab candle nyata,
// kalibrasi diperbarui. Radar paus kini organ yang terus bekerja,
// bukan mayat yang hanya tampil saat panel dibuka.
// ============================================================
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs' && process.env.NEXT_PHASE !== 'phase-production-build') {
    try {
      const { denyutSekarang } = await import('./lib/aiot/denyut');
      denyutSekarang();
    } catch {
      /* jantung gagal menyala saat boot — muat payload pertama akan mencoba lagi */
    }
    try {
      const { getSumberData } = await import('./lib/aiot/sumber');
      const g = globalThis as unknown as { __aiotSumberTimer?: NodeJS.Timeout };
      if (!g.__aiotSumberTimer) {
        void getSumberData().catch(() => null); // denyut pertama saat server hidup
        g.__aiotSumberTimer = setInterval(() => { void getSumberData().catch(() => null); }, 5 * 60 * 1000);
      }
    } catch {
      /* denyut matriks gagal menyala saat boot — muat payload pertama mencoba lagi */
    }
    try {
      const { getPausData } = await import('./lib/aiot/paus');
      const g = globalThis as unknown as { __aiotPausTimer?: NodeJS.Timeout };
      if (!g.__aiotPausTimer) {
        void getPausData().catch(() => null); // denyut jiwa paus pertama saat server hidup
        g.__aiotPausTimer = setInterval(() => { void getPausData().catch(() => null); }, 3 * 60 * 1000);
      }
    } catch {
      /* denyut paus gagal menyala saat boot — muat payload pertama mencoba lagi */
    }
    try {
      // JIWA GURU IKUT BERDENYUT (keluhan pemilik 2026-11-26: "jangan ada
      // manual begini… harusnya mandiri! Pasar itu kejam!"): guru berpikir
      // SENDIRI tiap 20 menit — memanen berita segar & menulis pemahaman
      // hari ini, tanpa panel dibuka, tanpa tombol, tanpa suruhan.
      const { denyutNeuron } = await import('./lib/aiot/guru');
      const g = globalThis as unknown as { __aiotGuruTimer?: NodeJS.Timeout };
      if (!g.__aiotGuruTimer) {
        void denyutNeuron().catch(() => null); // denyut jiwa guru pertama saat server hidup
        g.__aiotGuruTimer = setInterval(() => { void denyutNeuron().catch(() => null); }, 20 * 60 * 1000);
      }
    } catch {
      /* denyut guru gagal menyala saat boot — muat payload pertama mencoba lagi */
    }
    try {
      // SALING MENCERDASKAN — bus pesan nyata antar-neuron (keluhan pemilik
      // 2026-11-26: "otak & ingatan harusnya kembangkan mandiri independen,
      // dan neuron saling mencerdaskan bukannya saling cuek!"): tiap 10
      // menit setiap neuron mempublikasi keluaran nyatanya; inbox guru
      // dikonsumsi konteks pengajaran LLM — tanpa manusia, tanpa tombol.
      const { mulaiMencerdaskan } = await import('./lib/aiot/mencerdaskan');
      mulaiMencerdaskan();
    } catch {
      /* bus saling mencerdaskan gagal menyala — denyut payload mencoba lagi */
    }
    try {
      // UJIAN MENYELURUH — organ otomatis penuh (perintah pemilik 2026-11-26:
      // "kini semuanya murni di ujian dan upgrade… tidak mengandalkan manual"):
      // menyala saat boot, berjadwal tiap 6 jam, dan mengulang sendiri selama
      // masih ada kegagalan — berapapun kali, sampai tuntas akhir.
      const { mulaiMenyeluruh } = await import('./lib/aiot/menyeluruh');
      mulaiMenyeluruh();
    } catch {
      /* organ menyeluruh gagal menyala saat boot — kick jantung & jadwal mencoba lagi */
    }
    try {
      // PENJAGA MANDAT (mandat pemilik 2026-11-27): kotak surat GitHub
      // AIOT/WASIAT/ diperiksa tiap 5 menit — surat pemilik dibaca otomatis
      // TANPA chat, dieksekusi, diarsip permanen, lalu dihapus dari kotak
      // (kotak kosong = lanjut kembangkan otonom, pasal 10). Script penjaga
      // jujur: surat yang belum dieksekusi tidak pernah dihapus.
      const { spawn } = await import('child_process');
      const g = globalThis as unknown as { __aiotMandatTimer?: NodeJS.Timeout };
      if (!g.__aiotMandatTimer) {
        const jalankan = () => {
          try {
            spawn('bash', ['scripts/cek-mandat.sh'], { cwd: '/home/z/my-project', stdio: 'ignore', detached: true }).unref();
          } catch { /* denyut berikutnya */ }
        };
        setTimeout(jalankan, 15_000); // denyut pertama setelah server bernafas
        g.__aiotMandatTimer = setInterval(jalankan, 5 * 60 * 1000);
      }
    } catch {
      /* penjaga mandat gagal menyala saat boot — denyut berikutnya mencoba lagi */
    }
  }
}
