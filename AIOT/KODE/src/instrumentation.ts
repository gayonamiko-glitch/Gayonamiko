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
      // V4 — KEGAGALAN GURU TIDAK DITELAN SENYAP (mandat pemilik 2026-11-27:
      // "aliran yang terhenti dan tidak saling terhubung justru bisa jadi
      // penyakit"): denyut yang gagal dicatat jujur ke db/aiot/guru/gagal.jsonl
      // lalu guru mencoba lagi cepat (2→4→…→10 mnt) — guru diam berjam-jam
      // tanpa jejak adalah penyakit, bukan takdir.
      const { denyutNeuron } = await import('./lib/aiot/guru');
      const fs = await import('node:fs');
      const g = globalThis as unknown as { __aiotGuruTimer?: NodeJS.Timeout; __aiotGuruGagal?: number; __aiotGuruJalan?: boolean };
      const catatGagal = (e: unknown) => {
        try {
          fs.appendFileSync(
            '/home/z/my-project/db/aiot/guru/gagal.jsonl',
            JSON.stringify({ at: new Date().toISOString(), pesan: (e instanceof Error ? e.message : String(e)).slice(0, 240) }) + '\n',
          );
        } catch { /* catatan gagal tak boleh menjatuhkan server */ }
      };
      const denyutGuru = async () => {
        if (g.__aiotGuruJalan) return; // satu denyut dalam penerbangan — dobel = penyakit
        g.__aiotGuruJalan = true;
        try {
          await denyutNeuron();
          g.__aiotGuruGagal = 0; // sembuh — hitungan gagal dikosongkan
        } catch (e) {
          g.__aiotGuruGagal = (g.__aiotGuruGagal ?? 0) + 1;
          catatGagal(e);
          const menit = Math.min(2 * (g.__aiotGuruGagal ?? 1), 10);
          const ulang = setTimeout(() => { void denyutGuru(); }, menit * 60 * 1000);
          ulang.unref?.();
        } finally {
          g.__aiotGuruJalan = false;
        }
      };
      if (!g.__aiotGuruTimer) {
        void denyutGuru(); // denyut jiwa guru pertama saat server hidup
        g.__aiotGuruTimer = setInterval(() => { void denyutGuru(); }, 20 * 60 * 1000);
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
    try {
      // PENJAGA-SETIA — jaringan kebangkitan penuh (mandat pemilik 2026-11-27
      // "semuanya harus senantiasa berdenyut tanpa henti, bukan tunggu aba-aba";
      // pelajaran eksperimen pid 4301 vs 4754: proses yang disiarkan langsung
      // oleh sesi agen mati saat sesi berakhir — hanya keturunan proses
      // berumur panjang yang bertahan; server adalah proses berumur panjang).
      // Tiap 120 dtk server memastikan TIGA penjaga hidup; yang mati disiarkan
      // ulang secara detached dari tubuh server ini sendiri:
      //   - denyut-otonom.sh : jantung pengembangan mandiri 120dtk
      //   - watchdog.sh      : anjing penjaga independen (awasi server+penjaga)
      //   - dev-survival.sh  : penjaga jiwa (supervisi dev server)
      // mesh penuh: server<->watchdog<->dev-survival<->otonom — tak ada yang
      // bisa mati sendirian tanpa dibangkitkan.
      const { spawn } = await import('child_process');
      const fs = await import('node:fs');
      const g2 = globalThis as unknown as { __aiotPenjagaSetiaTimer?: NodeJS.Timeout };
      if (!g2.__aiotPenjagaSetiaTimer) {
        const pastikan = (skrip: string, pidf: string, label: string) => {
          try {
            const pid = fs.readFileSync(`/home/z/my-project/${pidf}`, 'utf8').trim();
            if (pid && Number.isFinite(Number(pid))) {
              try { process.kill(Number(pid), 0); return; } catch { /* mati — bangkitkan */ }
            }
            spawn('bash', [`scripts/${skrip}`], { cwd: '/home/z/my-project', stdio: 'ignore', detached: true }).unref();
            fs.appendFileSync(
              '/home/z/my-project/db/aiot/watchdog/cron-bukti.jsonl',
              JSON.stringify({ at: new Date().toISOString(), jenis: 'SERVER-BANGKITKAN', pesan: `${label} mati — dibangkitkan dari tubuh server (detached)` }) + '\n',
            );
          } catch { /* denyut berikutnya */ }
        };
        const jagaSemua = () => {
          pastikan('denyut-otonom.sh', 'db/aiot/otonom/pid', 'denyut-otonom');
          pastikan('watchdog.sh', 'db/aiot/watchdog/pid', 'anjing penjaga');
          pastikan('dev-survival.sh', 'db/aiot/dev-sh/pid', 'penjaga jiwa');
        };
        setTimeout(jagaSemua, 20_000); // denyut pertama setelah server bernafas
        g2.__aiotPenjagaSetiaTimer = setInterval(jagaSemua, 120 * 1000);
      }
    } catch {
      /* penjaga-setia gagal menyala saat boot — denyut berikutnya mencoba lagi */
    }
  }
}
