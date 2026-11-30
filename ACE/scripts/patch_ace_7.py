#!/usr/bin/env python3
# ============================================================
# PATCH ACE 7 — FUNDAMEN MODAL: AMIGDALA MODAL
#  - modal.ts: hitungAmigdalaModal() — luka modal dari 1077 hari riwayat
#    ACE nyata (episode −15%+), ukuran tempur saran DARI ODDS (bukan rasa
#    takut), deteksi MODAL TAKUT, doktrin suntikan v2/v3.
#  - page.tsx: kartu "modal dipaksa bertarung" di tab Fundamen Modal.
# ============================================================
import os

ROOT = '/home/z/my-project/megasountpolia'
stats = {'applied': 0, 'already': 0, 'miss': []}

def apply(fp, reps):
    path = os.path.join(ROOT, fp)
    with open(path, encoding='utf-8') as f:
        s = f.read()
    for old, new in reps:
        if old in s:
            s = s.replace(old, new)
            stats['applied'] += 1
        elif new in s:
            stats['already'] += 1
        else:
            stats['miss'].append(f'{fp} :: {old[:72]}')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)

AMIGDALA_FN = """
// ---------------- AMIGDALA MODAL (V302) — modal dipaksa bertarung ----------------
// Hukum pemilik: modal yang hanya DIJAGA adalah modal setengah mati — ia harus
// dipaksa bertarung, terluka, lalu tumbuh lebih ganas. Rugi bukan alasan diam:
// dana habis = SUNTIKAN v2/v3; yang permanen adalah pelajaran tiap luka.
// Luka di sini diukur dari riwayat harga ACE NYATA (episode penurunan dari
// puncak ≥ 15% yang pernah dilalui koin ini) — bukan dikarang.
export type AmigdalaModal = {
  at: string;
  luka: { n: number; terdalamPct: number; terdalamHari: string; ket: string };
  ukuranSaran: number; ukuranDasar: string;
  modalTakut: boolean; modalTakutKet: string;
  ferocityKet: string;
  doktrin: string[];
};

export function hitungAmigdalaModal(vonis: string, skor: number): AmigdalaModal {
  let closes: number[] = [];
  let hari: string[] = [];
  try {
    const j = JSON.parse(fs.readFileSync('/home/z/my-project/db/elsa/riwayat_harian.json', 'utf8')) as { candles?: { t: number; c: number }[] };
    const cs = (j.candles ?? []).filter((c) => Number.isFinite(Number(c.c)) && Number(c.c) > 0);
    closes = cs.map((c) => Number(c.c));
    hari = cs.map((c) => new Date(Number(c.t)).toISOString().slice(0, 10));
  } catch { /* riwayat belum ada — luka dilaporkan nol + jujur */ }
  let nLuka = 0; let dalamEpisode = false; let terdalam = 0; let terdalamHari = '—';
  let peak = closes[0] ?? 0;
  for (let i = 0; i < closes.length; i++) {
    const c = closes[i];
    if (c >= peak) { peak = c; dalamEpisode = false; continue; }
    const dd = ((peak - c) / peak) * 100;
    if (dd >= 15 && !dalamEpisode) { nLuka += 1; dalamEpisode = true; }
    if (dalamEpisode && dd > terdalam) { terdalam = dd; terdalamHari = hari[i] ?? '—'; }
    if (dalamEpisode && c >= peak * 0.95) dalamEpisode = false; // pulih — episode ditutup
  }
  const ukuranSaran = skor >= 70 ? 1.0 : skor >= 55 ? 0.75 : skor >= 40 ? 0.55 : 0.4;
  const ukuranDasar = ukuranSaran === 1.0 ? 'ALL-IN — odds memihak (skor ' + skor + ')' : `ukuran ${(ukuranSaran * 100).toFixed(0)}% — ukuran dari ODDS, bukan dari rasa takut (skor ${skor})`;
  const bullish = vonis === 'PUMP_NYATA' || vonis === 'AKUMULASI' || vonis === 'BUNUH_SHORT';
  const modalTakut = bullish && ukuranSaran < 0.75;
  const modalTakutKet = modalTakut
    ? `MODAL TAKUT TERDETEKSI: vonis ${vonis} (skor ${skor}) tapi ukuran saran hanya ${(ukuranSaran * 100).toFixed(0)}% — modal yang takut adalah modal setengah mati; naikkan ukuran pelan-pelan, bukan diam`
    : 'modal tidak sedang menggelandang — ukuran mengikuti odds';
  return {
    at: new Date().toISOString(),
    luka: {
      n: nLuka, terdalamPct: Math.round(terdalam * 10) / 10, terdalamHari,
      ket: closes.length ? `${nLuka} episode luka ≥15% dari ${closes.length} hari riwayat ACE nyata — modal pasar ini SUDAH terluka dan tetap hidup; pelajaran lebih mahal dari saldo` : 'riwayat belum terbaca — luka menyusul (jujur)',
    },
    ukuranSaran, ukuranDasar,
    modalTakut, modalTakutKet,
    ferocityKet: 'ferocity = duduk di medan saat odds layak, bukan menunggu kepastian yang tidak pernah datang — TOLAK/WAIT sudah dihapus (V302)',
    doktrin: [
      'suntikan v2/v3: rugi sebanyak apa pun bukan alasan diam — dana habis = suntikan baru; yang permanen adalah pelajaran tiap luka',
      'tiap entry diperlakukan uang NYATA ($1000 menggeser buku di pasar sungguhan — slippage & dampak diukur dari orderbook)',
      'modal yang takut = modal setengah mati; modal yang bertarung = modal yang belajar membunuh dan tidak dibunuh',
    ],
  };
}
"""

MODAL = [
("export type ModalData = {\n  at: string;",
 AMIGDALA_FN + "\nexport type ModalData = {\n  at: string;\n  amigdalaModal: AmigdalaModal;"),

("  return {\n    vonis: d.vonis.vonis, pedang: d.vonis.pedang, skor: d.vonis.skor, drivePct: d.drive.pct, driveLabel: d.drive.label,",
 "  return {\n    amigdalaModal: hitungAmigdalaModal(d.vonis.vonis, d.vonis.skor),\n    vonis: d.vonis.vonis, pedang: d.vonis.pedang, skor: d.vonis.skor, drivePct: d.drive.pct, driveLabel: d.drive.label,"),
]
apply('src/lib/elsa/modal.ts', MODAL)

# pastikan fs diimpor di modal.ts
def ensure_fs():
    path = os.path.join(ROOT, 'src/lib/elsa/modal.ts')
    with open(path, encoding='utf-8') as f:
        s = f.read()
    if 'import fs' not in s and "from 'fs'" not in s:
        s = s.replace('export type AmigdalaModal', "import fs from 'fs';\n\nexport type AmigdalaModal", 1)
        with open(path, 'w', encoding='utf-8') as f:
            f.write(s)
        stats['applied'] += 1

ensure_fs()

# ---------------- page.tsx: kartu amigdala modal ----------------
PAGE = [
("""                return (
                  <div className="space-y-4">
                    {/* banner vonis jebakan vs pump — HUKUM DUA PEDANG (keluhan pemilik""",
"""                return (
                  <div className="space-y-4">
                    {/* ===== AMIGDALA MODAL (V302) — modal dipaksa bertarung ===== */}
                    {m.amigdalaModal && (() => {
                      const am = m.amigdalaModal;
                      return (
                        <Kartu className="border-rose-500/40">
                          <JudulKecil warna="text-rose-300">amigdala modal — MODAL DIPAKSA BERTARUNG (dijaga sampai mati = bukan senjata)</JudulKecil>
                          <div className="grid gap-2 sm:grid-cols-3">
                            <div className="rounded-lg border border-rose-500/30 bg-black/30 p-3">
                              <div className="text-[11px] text-neutral-400">luka yang sudah dilalui modal</div>
                              <div className="text-2xl font-black text-rose-300">{am.luka.n} episode</div>
                              <div className="text-[10px] text-neutral-500">terdalam −{am.luka.terdalamPct}% ({am.luka.terdalamHari}) · {am.luka.ket}</div>
                            </div>
                            <div className="rounded-lg border border-emerald-500/30 bg-black/30 p-3">
                              <div className="text-[11px] text-neutral-400">ukuran tempur saran (dari ODDS)</div>
                              <div className="text-2xl font-black text-emerald-300">{(am.ukuranSaran * 100).toFixed(0)}%</div>
                              <div className="text-[10px] text-neutral-500">{am.ukuranDasar}</div>
                            </div>
                            <div className={`rounded-lg border p-3 ${am.modalTakut ? 'border-rose-500/50 bg-rose-500/10' : 'border-white/10 bg-black/30'}`}>
                              <div className="text-[11px] text-neutral-400">deteksi modal takut</div>
                              <div className={`text-xl font-black ${am.modalTakut ? 'text-rose-300' : 'text-neutral-100'}`}>{am.modalTakut ? 'SETENGAH MATI' : 'SIAP TEMPUR'}</div>
                              <div className="text-[10px] text-neutral-500">{am.modalTakutKet}</div>
                            </div>
                          </div>
                          <p className="mt-2 text-[12px] leading-relaxed text-neutral-200">{am.ferocityKet}</p>
                          <ul className="mt-1 space-y-0.5 text-[11px] text-neutral-400">
                            {am.doktrin.map((t) => <li key={t}>· {t}</li>)}
                          </ul>
                        </Kartu>
                      );
                    })()}
                    {/* banner vonis jebakan vs pump — HUKUM DUA PEDANG (keluhan pemilik"""),
]
apply('src/app/page.tsx', PAGE)

print('=== PATCH 7 (AMIGDALA MODAL) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
