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
  // V21 — CACHE KOMPILASI PERSISTEN (keluhan pemilik 2026-12-20 sore: "paling
  // crash besar, load delay lama untuk masuk ke laman utama"). Bukti dev.log:
  //   GET / 200 in 15.4s (compile: 15.1s) · 19.1s (18.9s) · 9.5s (9.4s)
  // — render hanya 70-284ms; sisanya SEMUA kompilasi dingin. Sandbox ELSA
  // didaur ulang antar aktivitas: SEMUA proses mati, platform boot ulang
  // `next dev` tanpa cache → setiap daur ulang pengguna pertama menanggung
  // 9-19 dtk kompilasi halaman 13.318 baris, lalu saat RAM ketat (bukti
  // 13:52Z: RSS server 1.639 MB, RAM sisa 444 MB) proses mati di tengah
  // kompilasi → 502 → lingkaran mati yang sama berulang.
  // Fix resmi Next 16.1.1 (config-schema.js:299): cache kompilasi dev
  // ditulis ke disk (.next) dan dipakai ulang antar proses — daur ulang
  // berikutnya menyaji halaman dalam hitungan detik, bukan puluhan detik.
  // Spike RSS kompilasi ikut turun → jendela mati mengecil. Analisis tidak
  // disentuh sama sekali: nol perubahan logika, nol penurunan kualitas.
  experimental: {
    turbopackFileSystemCacheForDev: true,
  },
};

export default nextConfig;
