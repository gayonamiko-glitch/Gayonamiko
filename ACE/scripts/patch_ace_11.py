#!/usr/bin/env python3
# ============================================================
# PATCH ACE 11 — V304 PAUS: SISTEM SARAF PREDATOR
# Radar kini MENGADILI DIRINYA SENDIRI tiap denyut:
#   - tiap sinyal senyap/pola dicatat SEBELUM harga bergerak
#   - PREDATOR-DINI-MENANG / DINI-SALAH / BANGKAI-DINGIN (BUTA) / RAMALAN-LEBIH
#   - ketepatan dini diukur — bukan klaim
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

ENGINE = '''
// ============================================================
// V5 — SISTEM SARAF PREDATOR (keluhan pemilik 2026-11-28: "radar paus
// mayat yang meninabobokan: saat ia finally menampilkan whale, bangkai
// pasar sudah lama dingin"). Perlakuannya berubah: radar kini MENGADILI
// DIRINYA SENDIRI tiap denyut — tiap sinyal senyap/pola dicatat SEBELUM
// harga bergerak, lalu dijawab medan:
//   PREDATOR-DINI-MENANG — harga bergerak ≥1% SEARAH dalam ≤4 jam
//   PREDATOR-DINI-SALAH  — harga bergerak ≥1% LAWANAN (meninabobokan ke arah salah)
//   BANGKAI-DINGIN (BUTA) — harga bergerak ≥1,5% tanpa SATU PUN sinyal hidup sebelumnya
//   RAMALAN-LEBIH        — sinyal bernada tapi 4 jam tak terjadi apa-apa (paranoia kosong)
// Ketepatan dini + jumlah BUTA = umur kematian radar, diukur — bukan klaim.
// ============================================================
type PrediksiAktif = { at: string; arah: 'NAIK' | 'TURUN'; skor: number; harga: number };
type ParanoiaButir = { at: string; jenis: 'DINI-MENANG' | 'DINI-SALAH' | 'BUTA' | 'RAMALAN-LEBIH'; teks: string };
type ParanoiaLedger = { v: 1; prediksi: PrediksiAktif | null; hargaCek: number; hargaCekAt: string; butir: ParanoiaButir[]; hitung: { menang: number; salah: number; buta: number; drama: number } };
export type ParanoiaData = { at: string; prediksi: PrediksiAktif | null; hitung: { menang: number; salah: number; buta: number; drama: number }; akurasiDini: number | null; vonis: string; butir: ParanoiaButir[] };
const FILE_PARANOIA = '/home/z/my-project/db/elsa/paus/sinyal-ledger.json';
function bacaParanoia(): ParanoiaLedger {
  try {
    const j = JSON.parse(fs.readFileSync(FILE_PARANOIA, 'utf8')) as ParanoiaLedger;
    if (j && j.v === 1 && j.hitung) return j;
  } catch { /* ledger baru */ }
  return { v: 1, prediksi: null, hargaCek: 0, hargaCekAt: '', butir: [], hitung: { menang: 0, salah: 0, buta: 0, drama: 0 } };
}
function tulisParanoia(st: ParanoiaLedger): void {
  try {
    fs.mkdirSync('/home/z/my-project/db/elsa/paus', { recursive: true });
    fs.writeFileSync(FILE_PARANOIA, JSON.stringify(st));
  } catch { /* abai — denyut berikutnya menulis lagi */ }
}
function denyutParanoia(harga: number, senyap: SenyapData, pola: PausData['pola']): ParanoiaData {
  const st = bacaParanoia();
  const kini = Date.now();
  const butirBaru: ParanoiaButir[] = [];
  const catat = (jenis: ParanoiaButir['jenis'], teks: string) => butirBaru.push({ at: new Date(kini).toISOString(), jenis, teks });
  // 1) selesaikan prediksi yang berjalan — inilah pengadilan umur sinyal
  if (st.prediksi) {
    const umur = Math.max(0, Math.round((kini - Date.parse(st.prediksi.at)) / 60000));
    const movePct = st.prediksi.harga > 0 ? Math.round((harga / st.prediksi.harga - 1) * 10000) / 100 : 0;
    const searah = st.prediksi.arah === 'NAIK' ? movePct : -movePct;
    if (searah >= 1.0) {
      st.hitung.menang += 1;
      catat('DINI-MENANG', `sinyal ${st.prediksi.arah} (skor ${st.prediksi.skor}) lahir ${umur} mnt lalu @${st.prediksi.harga.toPrecision(6)} — harga kini ${movePct >= 0 ? '+' : ''}${movePct.toFixed(2)}%: radar hidup ${umur} menit SEBELUM goyang, bukan datang saat bangkai dingin`);
      st.prediksi = null;
    } else if (searah <= -1.0) {
      st.hitung.salah += 1;
      catat('DINI-SALAH', `sinyal ${st.prediksi.arah} (skor ${st.prediksi.skor}) lahir ${umur} mnt lalu — harga justru ${movePct >= 0 ? '+' : ''}${movePct.toFixed(2)}% LAWAN: radar meninabobokan ke arah salah — dihitung & didemot`);
      st.prediksi = null;
    } else if (umur >= 240) {
      st.hitung.drama += 1;
      catat('RAMALAN-LEBIH', `sinyal ${st.prediksi.arah} (skor ${st.prediksi.skor}) umur ${umur} mnt — harga cuma ${movePct >= 0 ? '+' : ''}${movePct.toFixed(2)}% dalam 4 jam: paranoia kosong dihitung jujur agar sinyal tidak bisa menggelembung sendiri`);
      st.prediksi = null;
    }
  }
  // 2) BUTA — gerakan besar yang terjadi tanpa satu pun sinyal hidup sebelumnya
  if (st.hargaCek > 0) {
    const swingPct = Math.round((harga / st.hargaCek - 1) * 10000) / 100;
    if (Math.abs(swingPct) >= 1.5) {
      const arahGerak = swingPct > 0 ? 'NAIK' : 'TURUN';
      const tertutup = st.prediksi && st.prediksi.arah === arahGerak;
      if (!tertutup) {
        st.hitung.buta += 1;
        catat('BUTA', `harga ${swingPct >= 0 ? '+' : ''}${swingPct.toFixed(2)}% ${arahGerak} tanpa SATU PUN sinyal hidup sebelumnya — persis "bangkai pasar sudah dingin saat whale tampil": bangkai dingin ke-${st.hitung.buta} dicatat sebagai umur kematian radar`);
      }
    }
  }
  st.hargaCek = harga;
  st.hargaCekAt = new Date(kini).toISOString();
  // 3) prediksi baru — dari senyap (skor ≥15, arah ≠ NETRAL) atau pola searah kuat
  if (!st.prediksi) {
    const arahSenyap: 'NAIK' | 'TURUN' | null = senyap.skor >= 15 && senyap.arahDominan !== 'NETRAL' ? senyap.arahDominan : null;
    const arahPola: 'NAIK' | 'TURUN' | null = pola
      ? (pola.nama.includes('SERANGAN GANDA') || pola.nama.includes('DISTRIBUSI') ? 'TURUN' : pola.nama.includes('AKUMULASI') ? 'NAIK' : null)
      : null;
    const arah = arahSenyap ?? arahPola;
    if (arah) st.prediksi = { at: new Date(kini).toISOString(), arah, skor: Math.max(senyap.skor, pola ? 15 : 0), harga };
  }
  st.butir.unshift(...butirBaru);
  if (st.butir.length > 60) st.butir = st.butir.slice(0, 50);
  tulisParanoia(st);
  const din = st.hitung.menang + st.hitung.salah;
  const akurasiDini = din > 0 ? Math.round((st.hitung.menang / din) * 100) : null;
  const umurPred = st.prediksi ? Math.max(0, Math.round((kini - Date.parse(st.prediksi.at)) / 60000)) : 0;
  const vonis = st.prediksi
    ? `PREDIKSI HIDUP: ${st.prediksi.arah} (skor ${st.prediksi.skor}) @${st.prediksi.harga.toPrecision(6)}, umur ${umurPred} mnt — diadili medan ≤4 jam (≥1% searah = PREDATOR-DINI; lawanan = MENINABOBOKAN; diam = RAMALAN-LEBIH). Rekam jejak dini: ${akurasiDini === null ? 'belum cukup vonis' : `${akurasiDini}% (${st.hitung.menang} menang / ${st.hitung.salah} salah)`}, ${st.hitung.buta} bangkai dingin pernah terjadi TANPA peringatan${akurasiDini !== null && akurasiDini < 50 ? ' — KETEPATAN RENDAH: jangan percaya sinyalnya buta; ikuti hanya dengan bukti & stop' : ''}`
    : `tidak ada prediksi hidup — radar tidak menebak tanpa bukti (paranoia tanpa arah juga kebohongan). Rekam jejak dini: ${akurasiDini === null ? 'belum cukup vonis' : `${akurasiDini}% (${st.hitung.menang} menang / ${st.hitung.salah} salah)`}, ${st.hitung.buta} bangkai dingin, ${st.hitung.drama} ramalan berlebihan — semua diukur, tidak ada yang disembunyikan`;
  return { at: new Date(kini).toISOString(), prediksi: st.prediksi, hitung: st.hitung, akurasiDini, vonis, butir: st.butir };
}
'''

PAUS = [
("  senyap: SenyapData; // V4 — lapisan deteksi paus masuk tanpa diketahui\n  vonis: string[];",
 "  senyap: SenyapData; // V4 — lapisan deteksi paus masuk tanpa diketahui\n  paranoia: ParanoiaData; // V5 — sistem saraf predator: audit umur sinyal (PREDATOR-DINI / BANGKAI-DINGIN / BUTA)\n  vonis: string[];"),

("// ---------------- inti radar ----------------",
 ENGINE + "\n// ---------------- inti radar ----------------"),

("  // ---- 4) AUDIT DANA GILA-GILAAN (100 juta USD? MUNGKIN atau TIDAK?) ----",
 """  // ---- 3b) V5 SISTEM SARAF PREDATOR — tiap sinyal dicatat sebelum goyang & diadili ----
  let paranoia: ParanoiaData;
  try {
    paranoia = denyutParanoia(harga, senyap, pola);
  } catch (e) {
    paranoia = {
      at: new Date(now).toISOString(), prediksi: null,
      hitung: { menang: 0, salah: 0, buta: 0, drama: 0 }, akurasiDini: null,
      vonis: `pengadilan sinyal gagal denyut ini (${e instanceof Error ? e.message.slice(0, 60) : '—'}) — dicoba lagi denyut berikutnya; dilarang melaporkan "aman" tanpa pengadilan`,
      butir: [],
    };
  }

  // ---- 4) AUDIT DANA GILA-GILAAN (100 juta USD? MUNGKIN atau TIDAK?) ----"""),

("  if (senyap.skor >= 15) vonis.push(`SENYAP (skor ${senyap.skor}/100, condong ${senyap.arahDominan}): ${senyap.vonis}`);",
 "  if (senyap.skor >= 15) vonis.push(`SENYAP (skor ${senyap.skor}/100, condong ${senyap.arahDominan}): ${senyap.vonis}`);\n  vonis.push(`SISTEM SARAF PREDATOR: ${paranoia.vonis}`);"),

("    senyap, // V4 — lapisan deteksi paus masuk tanpa diketahui (kecolongan ditutup)\n    vonis, jujur,",
 "    senyap, // V4 — lapisan deteksi paus masuk tanpa diketahui (kecolongan ditutup)\n    paranoia, // V5 — sistem saraf predator: radar mengadili umur sinyalnya sendiri\n    vonis, jujur,"),
]
apply('src/lib/elsa/paus.ts', PAUS)

print('=== PATCH 11 (V304 PAUS paranoia) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
