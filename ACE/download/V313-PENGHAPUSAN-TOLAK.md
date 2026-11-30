# V313 — PENGHAPUSAN TOLAK: ARENA SELALU EKSEKUSI + TAB-TAB DIHIDUPKAN

Perintah pemilik (30-11-2026): TOLAK/WAIT = pengecutan = DIHARAMKAN TOTAL.
Dua jalur: membunuh atau dibunuh. Menonton = pecundang. Rugi berapa pun
diberi suntikan v2/v3. Eksekusi = cikal-bakal kemampuan.

## Koreksi Slot Tempur — TOLAK mati sampai akar (terverifikasi)

Akar penyakit ditemukan di 4 produsen; semuanya dibongkar:
1. `cariKeputusan` (ujian.ts): bukti "jaga modal"/seri → kini memilih sisi
   BUY/SELL bukti-terbaik; tanpa bukti eksekusi → otak hidup menari.
2. `konsultasiKonteksOnly` (ujian.ts): sama — dosa-lama TOLAK dibongkar ke
   sisi terbaik; fallback "TIDAK_ADA_BUKTI_EKSEKUSI — otak berdiri sendiri
   dan TETAP MENARI".
3. `tempaPelajaran` (ujian.ts): dilarang menempa TOLAK — dua sisi jebakan
   pun ditempa sebagai eksekusi sisi luka-minimal.
4. `evaluasiSoal` (ujian.ts): pelajaran TOLAK lama + GUARD dibongkar → otak
   hidup selalu memilih sisi; fallback exception pun fail-open (BUY).

**Bukti hidup**: run segar yang dipicu langsung menulis 103 jawaban ke
`db/elsa/ujian/hasil_terakhir.json` — **BUY 62 + SELL 41, NOL TOLAK**.
Sisa label TOLAK di payload = sejarah neuron/umpanBalik, kini dilabel jujur
"dosa-lama (V313: selalu eksekusi)" di UI — luka diakui, bukan dihapus.

## Empat tab dihidupkan (bukan lagi ruang dingin)

- **Arena Hari Ini**: amigdala kini berkata dua-jalur dengan nyawa nyata:
  "DUA JALUR: MEMBUNUH ATAU DIBUNUH — nyawa $X (Y% modal) di ujung pedang,
  menang mutlak +$Z … yang menonton adalah pecundang".
- **Radar anti-kecolongan**: 8 neuron lapisan berdenyut nyata (n menyala,
  terakhir menyala, status MENYALA/SIAGA/BELUM PERNAH) — dicatat permanen
  di `db/elsa/ignisi_neuron.json`; semua jujur "BELUM PERNAH MENYALA" saat
  lahir — neuron butuh medan, bukan hiasan.
- **Peta Waktu**: zona gelap waktu dari ~200 candle 1j ACE sendiri — jam UTC
  tergelap saat lahir: **18:00 (gerak rata 4.37%, 3 ledak >3%)**, 00:00 (4.03%),
  23:00 (4.55%) — jam di mana pasar paling sering menipu.
- **Fundamen Modal**: luka-perang = tanda jasa (15 luka tercatat, terburuk
  −$54.50) + "modal hidup: suntikan v1 berjalan · 80 slot tertutup di buku
  perang — modal bukan benda mati; modal takut = setengah mati".
- **Ujian Mandiri**: TOLAK dibongkar di sumber (bukti 103/103 eksekusi);
  luka-kelas & pengadilan tetap memaklumi TANPA keringanan.

## Bukti teknis

patch_ace_45.py: ujian.ts 5 anchor + konsultasi 2 anchor (inline fix) +
arena.ts 3 anchor + page.tsx 6 anchor + 3 komponen baru. Build hijau
(2 perbaikan escape `&gt;`). Server 200. Commit V313 di-push ke lahan ACE.
