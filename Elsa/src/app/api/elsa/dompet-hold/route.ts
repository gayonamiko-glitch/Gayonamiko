// ============================================================
// MICAPROFITA-ELSA · API DOMPET HOLD TOKEN (dompet-hold-v2 + dompet-sikap-v1 + dompet-arus-v1)
// GET /api/elsa/dompet-hold
// Daftar dompet penyimpan ELSA (Base 0x29cc…bdca) tertinggi → terendah,
// lengkap holding · %supply · VALUE · estimasi harga beli rata-rata
// + ARUS: sejak kapan mereka mengumpulkan, masih menambah atau melepas
//   sedikit demi sedikit (puntiran), rezim akumulasi vs distribusi —
//   dihitung hidup tiap permintaan dari riwayat-saldo.jsonl (snapshot
//   perubahan 60 dtk + anchor 24 jam; tanpa interpolasi, tanpa karangan).
// Sumber: penambang (scripts/dompet-hold-penambang.mjs) menambang
// Blockscout lewat sesi browser → db/elsa/dompet-hold.json; route ini
// menghitung ulang VALUE dengan harga venue SEKARANG (fresh selalu).
// PINTU DEPAN MULTI-SUMBER (pintu-depan-v1, perintah pemilik
// 2026-12-24): dulu harga = venue pertama (bybit menang sendirian),
// volume 24j = satu pihak (bybit cadangan / blockscout mati) → pintu
// depan robek saat satu pihak cacat. Kini harga = median venue live
// + saksi, volume = jumlah semua sumber terverifikasi (venue ×3 +
// DEX on-chain per kontrak) + saksi CoinGecko, holder = sumber ganda
// + ledger gerak — semua diadu silang, umur tampil, tidak ada satu
// sumber dipercaya sendirian. Rincian di src/lib/elsa/pintu-depan.ts.
// ============================================================
import { NextResponse } from 'next/server';
import fs from 'node:fs';
import { sajiTahanan } from '@/lib/elsa/saji-swr';
import { hitungSikap } from '@/lib/elsa/dompet-sikap';
import { hitungArus, type BarisRiwayat } from '@/lib/elsa/dompet-arus';
import { himpunPintuDepan, type PintuDepan } from '@/lib/elsa/pintu-depan';

export const dynamic = 'force-dynamic';

const DB = '/home/z/my-project/db/elsa/dompet-hold.json';
const RIWAYAT = '/home/z/my-project/db/elsa/dompet-hold/riwayat-saldo.jsonl';

// riwayat dibaca penuh hanya saat berkas berubah — heartbeat 30 dtk tetap murah
let cacheRiwayat: { baris: BarisRiwayat[]; mtime: number; ukuran: number } | null = null;
function bacaRiwayat(): BarisRiwayat[] {
  try {
    const st = fs.statSync(RIWAYAT);
    if (cacheRiwayat && cacheRiwayat.mtime === st.mtimeMs && cacheRiwayat.ukuran === st.size) return cacheRiwayat.baris;
    const isi = fs.readFileSync(RIWAYAT, 'utf8');
    const baris: BarisRiwayat[] = [];
    for (const l of isi.split('\n')) {
      if (!l.trim()) continue;
      try {
        const j = JSON.parse(l) as { at: number; f?: Record<string, number>; c?: Record<string, number> };
        if (typeof j.at === 'number' && (j.f || j.c)) baris.push(j);
      } catch { /* baris rusak dilewati — sejarah tak boleh gagal seluruhnya */ }
    }
    cacheRiwayat = { baris, mtime: st.mtimeMs, ukuran: st.size };
    return baris;
  } catch { return []; }
}

// (hargaVenue lama dihapus — kini hidup di src/lib/elsa/pintu-depan.ts:
//  median 3 venue + volume multi-sumber + DEX on-chain + saksi CG)

// SAJI-SWR (mandat kecepatan 2026-12-20): hitung sikap+arus 100 dompet
// + ticker venue terukur 0,3s per klik, payload ~230KB mentah — kini
// segar <45 dtk langsung memori; basi = saji seketika + hitung ulang
// di latar; gzip + ETag/304 (klik ulang tab sama = 0 byte).
export async function GET(req: Request) {
  try {
    return await sajiTahanan(req, 'dompet-hold', 45_000, async () => {
      return await hitungDompetHold();
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : 'dompet-hold gagal — penambang belum menulis cache' },
      { status: 503 },
    );
  }
}

async function hitungDompetHold(): Promise<Record<string, unknown>> {
    const raw = fs.readFileSync(DB, 'utf8');
    const cache = JSON.parse(raw) as {
      at: string; kontrak: string; rantai: string; hargaKini?: number | null; hargaSumber: string;
      supplyToken: number; holdersTotal: number | null; volume24j: number | null;
      holdersSumber?: string | null; holdersStatus?: string | null;
      volumeSumber?: string | null; volumeUmur?: number | null;
      nDompetTertambah: number; tercakupPctSupply: number | null; nilaiTotalTerpantau: number;
      top10PctSupply: number; nAvgBuy: number; nUntung: number; nRugi: number;
      holderUmur: number; costUmur: number; kejujuran: string[];
      wallets: {
        peringkat: number; alamat: string; alamatPendek: string; label: string | null; jenis: string;
        holding: number; pctSupply: number | null; nilaiUsd: number | null;
        avgBuy: number | null; avgBuyN: number; avgBuySumber: string; uPnlPct: number | null; costAt?: number;
        pertamaElsaAt?: number | null; pertamaElsaBawah?: number | null; pertamaAktivitasAt?: number | null;
        pertamaElsaNilai?: number | null; pertamaElsaSumber?: string;
        masuk24j?: number | null; keluar24j?: number | null; masuk7h?: number | null; keluar7h?: number | null;
        flowSumber?: string | null;
      }[];
    };
    // PINTU DEPAN MULTI-SUMBER: harga = median venue live (bukan venue
    // pertama menang), volume = jumlah sumber terverifikasi, semua
    // diadu silang. Gagal total → jatuh ke cache penambang BERLABEL.
    let pintu: PintuDepan | null = null;
    try { pintu = await himpunPintuDepan(); } catch { /* pintu gagal → cache berlabel */ }
    const sumber = pintu?.harga.sumber.filter((s) => s.terverifikasi && s.nilai != null) ?? [];
    const hargaKini = pintu?.harga.kini ?? (sumber.length ? sumber[0].nilai! : cache.hargaKini ?? null);
    const hargaSumber = sumber.length
      ? sumber.map((s) => `${s.nama} $${s.nilai}`).join(' · ')
        + (pintu?.harga.sebaranPct != null ? ` — selaras ${pintu.harga.sebaranPct.toFixed(2)}%` : '')
        + (pintu?.harga.saksiCoinGecko ? ` · saksi coingecko $${pintu.harga.saksiCoinGecko}` : '')
      : (cache.hargaSumber ?? 'harga cache penambang (venue live tak terbaca)');
    const volumeAgg = pintu?.volume.totalTerverifikasi ?? null;
    const volumeLabel = pintu
      ? `multi-sumber: ${pintu.volume.sumber.map((s) => `${s.nama} ${s.nilai ? '$' + Math.round(s.nilai).toLocaleString('en-US') : '—'}`).join(' · ')}`
      : cache.volumeSumber ?? null;

    const wallets = cache.wallets.map((w) => {
      const nilai = hargaKini ? w.holding * hargaKini : w.nilaiUsd;
      const pnl = w.avgBuy && hargaKini ? ((hargaKini - w.avgBuy) / w.avgBuy) * 100 : w.uPnlPct;
      return { ...w, nilaiUsd: nilai, uPnlPct: pnl };
    });
    const volumeUntukOtak = volumeAgg ?? cache.volume24j ?? null;
    // OTAK SIKAP HOLDER (dompet-sikap-v1, hukum 28) — dihitung ulang tiap permintaan
    const sikap = hitungSikap(wallets, hargaKini, volumeUntukOtak, cache.supplyToken);
    // OTAK ARUS DOMPET (dompet-arus-v1, 2026-12-15) — pola waktu akumulasi/distribusi
    const arus = hitungArus(bacaRiwayat(), wallets, cache.supplyToken, volumeUntukOtak);
    const walletsSikap = wallets.map((w) => {
      const s = sikap.perDompet[w.alamat.toLowerCase()];
      const t = arus.perDompet[w.alamat.toLowerCase()];
      return {
        ...w,
        sikap: s?.kunci ?? null, sikapNama: s?.nama ?? null,
        tren: t?.tren ?? null, trenNama: t?.trenNama ?? null,
        deltaArus: t?.delta ?? null, deltaArusPct: t?.deltaPct ?? null,
        jendelaArus: t?.jendela ?? null, jendelaArusHari: t?.jendelaHari ?? null,
        nTurunBerturut: t?.nTurunBerturut ?? 0, bleed: t?.bleed ?? false,
        arusAlasan: t?.alasan ?? null,
        umurPertamaHari: w.pertamaElsaAt ? (Date.now() - w.pertamaElsaAt) / 86400e3 : null,
        umurPertamaBawahHari: w.pertamaElsaBawah ? (Date.now() - w.pertamaElsaBawah) / 86400e3 : null,
        umurAktivitasHari: w.pertamaAktivitasAt ? (Date.now() - w.pertamaAktivitasAt) / 86400e3 : null,
      };
    });
    const nilaiTotal = wallets.reduce((s, w) => s + (w.nilaiUsd ?? 0), 0);
    // PINTU DEPAN JUJUR (perintah pemilik 2026-12-24): umur & sumber tiap angka
    // ikut payload — angka beku tidak boleh menyamar hidup di gerbang.
    const holderUmurMs = cache.holderUmur ?? 0;
    const holdersStatus = cache.holdersStatus ?? (holderUmurMs > 0 && holderUmurMs <= 15 * 60e3 ? 'HIDUP' : holderUmurMs > 0 ? 'USANG' : 'NULL');
    return {
      at: cache.at, disegarkan: new Date().toISOString(),
      simbol: 'ELSAUSDT', kontrak: cache.kontrak, rantai: cache.rantai,
      hargaKini, hargaSumber,
      supplyToken: cache.supplyToken, holdersTotal: cache.holdersTotal, volume24j: volumeAgg ?? cache.volume24j,
      holdersSumber: cache.holdersSumber ?? null, holdersStatus,
      holderUmur: holderUmurMs,
      volumeSumber: volumeLabel, volumeUmur: volumeAgg ? (pintu?.volume.umurMs ?? 0) : (cache.volumeUmur ?? holderUmurMs),
      pintuDepan: pintu,
      nDompetTertambah: cache.nDompetTertambah, tercakupPctSupply: cache.tercakupPctSupply,
      top10PctSupply: cache.top10PctSupply, nilaiTotalTerpantau: nilaiTotal,
      nAvgBuy: wallets.filter((w) => w.avgBuy).length,
      nUntung: wallets.filter((w) => (w.uPnlPct ?? 0) >= 0 && w.avgBuy).length,
      nRugi: wallets.filter((w) => (w.uPnlPct ?? 0) < 0 && w.avgBuy).length,
      holderUmur: cache.holderUmur, costUmur: cache.costUmur,
      sikap,
      arus,
      wallets: walletsSikap, kejujuran: cache.kejujuran,
    } as Record<string, unknown>;
}

