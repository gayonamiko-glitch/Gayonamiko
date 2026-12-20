import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  // 2026-12-15 — OOM berulang: Turbopack membengkak >1.4GB RSS saat kompilasi
  // halaman raksasa → OOM killer bunuh next-server → crash loop. Batas memori
  // turbo 900MB paksa GC agresif sebelum kernel menembak (sandbox 4GB dibagi
  // penambang + browser + penjaga).
  // V21b — 900→600MB (bukti 14:00:36Z: saat kompilasi boot baru RAM sistem
  // 97% → kernel menembak next-server di tengah kompilasi → PORT KOSONG →
  // pengguna menatap halaman mati). Tenant tetap kotak ini: platform python
  // 211MB + chrome ~450MB + penambang ~400MB + runtime ~340MB ≈ 1,4GB —
  // sisanya harus cukup untuk heap node 1024MB + turbo + OS. Cache persisten
  // membuat kompilasi besar jarang; batas 600MB hanya membuat GC lebih rajin
  // saat kompilasi — kualitas analisis nol sentuhan.
  turbopackMemoryLimit: 600 * 1024 * 1024,
  // V21c — CACHE PERSISTEN DILEPAS (uji A/B terukur 2026-12-20 14:06-14:15Z):
  // dengan flag ON, tiap boot turbopack menjalankan "filesystem cache
  // database compaction in 10.0s" — badai IO+RAM di detik-detik paling rapuh
  // — dan kompilasi "/" TETAP 17.4s tiap boot (cache lintas-proses tak
  // mempercepat rute raksasa; hanya rute kecil yang pulih ke 1.8µs). Hasil:
  // RAM menyentuh 94% saat boot, kernel menembak server SEHAT (bukti:
  // dev.log hangat 8-28ms lalu proses lenyap tanpa galat). Netto negatif di
  // kotak 4GB → flag dilepas, cache 2.0GB dibuang, boot kembali ramping.
  // Pemanas halaman (instrumentation V20) tetap membayar satu-satunya
  // kompilasi saat kotak sepi; entri hangat tetap 22-330ms.
  // (Bukti awal V21: GET / 200 in 15.4s compile 15.1s · 19.1s · 9.5s;
  // dua kompilasi per boot 18.5s+9.1s ditertakkan lewat /db/ di .gitignore
  // — watcher tak lagi banjir event tulisan organ.)
};

export default nextConfig;
