#!/usr/bin/env python3
# Patch B — ignisi.ts: NEURON IGNISI (radar yang belajar dari medan nyata)
import os

ROOT = '/home/z/my-project/megasountpolia'

def rep(path, old, new, count=1):
    p = os.path.join(ROOT, path)
    s = open(p, encoding='utf-8').read()
    assert old in s, f'NOT FOUND in {path}: {old[:90]!r}'
    s = s.replace(old, new, count)
    open(p, 'w', encoding='utf-8').write(s)
    print(f'OK  {path} :: {old[:60]!r}')

I = 'src/lib/elsa/ignisi.ts'

# 1) IgnisiData type — tambah neuron
rep(I, """  metrik: { volZ: number; velocityPct: number; cvdUsd: number; cvdUsd30m: number;
    oiDelta1jPct: number | null; fundingRata: number | null; rotasiGatePct: number | null;
    jarakEmaMenitPct: number; driftMenitPct: number };
};""", """  metrik: { volZ: number; velocityPct: number; cvdUsd: number; cvdUsd30m: number;
    oiDelta1jPct: number | null; fundingRata: number | null; rotasiGatePct: number | null;
    jarakEmaMenitPct: number; driftMenitPct: number };
  neuron: NeuronIgnisi;
};

// NEURON IGNISI — radar yang BELAJAR: tiap lapisan yang menyala meninggalkan
// JANJI (arah + harga); 60–180 menit kemudian harga nyata mengadilinya
// (BENAR/SALAH/LALAI). Akurasi per lapisan memodulasi BAR lapisan itu:
// lapisan sering bohong diberi bar tinggi (sulit menyala), lapisan jujur bar
// rendah (makin cepat menyala). Radar yang tadinya malnutrisi kini bertumbuh
// tiap denyut — tanpa neuron, radar hanya pola mati yang diulang.
export type NeuronIgnisi = {
  at: string; denyutKe: number; janjiAktif: number; hukum: string;
  baris: { id: string; nama: string; tembak: number; benar: number; salah: number; lalai: number;
    akurasiPct: number | null; rataPct: number | null; bar: number; barNaik: boolean }[];
};""")

# 2) injeksi neuron setelah lapisan dibangun
rep(I, """  const lapisan = [l1, l2, l3, l4, l5, l6, l7, l8];
  const aktifArr = lapisan.filter((x) => x.aktif);""", """  const lapisan = [l1, l2, l3, l4, l5, l6, l7, l8];

  // ---- NEURON IGNISI: adili janji lama, modulasi bar, catat janji baru ----
  const neuron = (() => {
    const FILE = '/home/z/my-project/db/elsa/ignisi-neuron.json';
    type Baris = { id: string; nama: string; tembak: number; benar: number; salah: number; lalai: number; netPct: number; bar: number };
    type St = { at: string; denyutKe: number; janji: { t: number; id: string; nama: string; arah: string; harga: number }[]; baris: Record<string, Baris> };
    let st: St = { at: '', denyutKe: 0, janji: [], baris: {} };
    try {
      const j = JSON.parse(fs.readFileSync(FILE, 'utf8')) as St;
      if (j && j.baris) st = { at: j.at ?? '', denyutKe: j.denyutKe ?? 0, janji: j.janji ?? [], baris: j.baris };
    } catch { /* neuron lahir baru — denyut pertama */ }
    const skrg = Date.now();
    // 1) adili janji lama dengan harga nyata kini
    const masih: typeof st.janji = [];
    for (const p of st.janji) {
      const umur = (skrg - p.t) / 60000;
      if (umur < 60) { masih.push(p); continue; } // belum matang — diadili denyut berikutnya
      const b = st.baris[p.id] ?? { id: p.id, nama: p.nama, tembak: 0, benar: 0, salah: 0, lalai: 0, netPct: 0, bar: 0 };
      if (umur > 180) { b.lalai += 1; st.baris[p.id] = b; continue; } // janji hangus — lapisan terlalu lambat, dicatat lalai
      const pct = harga > 0 ? (harga / p.harga - 1) * 100 : 0;
      const naik = pct >= 0.25; const turun = pct <= -0.25;
      if (p.arah === 'NAIK' && naik) { b.benar += 1; b.netPct += pct; }
      else if (p.arah === 'TURUN' && turun) { b.benar += 1; b.netPct += -pct; }
      else if (p.arah === 'NAIK' && turun) { b.salah += 1; b.netPct += -pct; }
      else if (p.arah === 'TURUN' && naik) { b.salah += 1; b.netPct += pct; }
      else masih.push(p); // harga nyaris datar — belum bisa diadili
      st.baris[p.id] = b;
    }
    // 2) bar adaptif: butuh ≥3 penghakiman sebelum bar mulai bergerak
    const barOf = (id: string, nama: string): Baris => {
      const b = st.baris[id] ?? { id, nama, tembak: 0, benar: 0, salah: 0, lalai: 0, netPct: 0, bar: 0 };
      const n = b.benar + b.salah;
      if (n >= 3) {
        const akurasi = b.benar / n;
        b.bar = Math.max(0.36, Math.min(0.74, 0.5 + (0.55 - akurasi) * 0.5));
      }
      st.baris[id] = b;
      return b;
    };
    // 3) gerbang bar: lapisan sering bohong ditahan; lapisan jujur leluasa
    for (const x of lapisan) {
      const b = barOf(x.id, x.nama);
      if (x.aktif && x.kekuatan < b.bar) {
        x.aktif = false;
        x.arah = '—' as ArahIgnisi;
        x.kekuatan = 0;
        x.bukti = `${x.bukti} — BAR NEURON menahan lapisan ini (rekam jejak nyata ${Math.round(((b.benar) / Math.max(1, b.benar + b.salah)) * 100)}% dari ${b.benar + b.salah} penghakiman; bar ${b.bar.toFixed(2)})`;
      }
    }
    // 4) catat janji baru dari lapisan yang tetap menyala
    for (const x of lapisan) {
      if (x.aktif && x.arah !== '—') {
        const b = barOf(x.id, x.nama);
        b.tembak += 1;
        st.baris[x.id] = b;
        masih.push({ t: skrg, id: x.id, nama: x.nama, arah: x.arah, harga });
      }
    }
    st.janji = masih.slice(-24);
    st.denyutKe = k.denyutKe; st.at = new Date().toISOString();
    try {
      fs.mkdirSync('/home/z/my-project/db/elsa', { recursive: true });
      fs.writeFileSync(FILE, JSON.stringify(st));
    } catch { /* disk gagal — denyut tetap jalan */ }
    const baris = lapisan.map((x) => {
      const b = st.baris[x.id]!;
      const n = b.benar + b.salah;
      return { id: x.id, nama: x.nama, tembak: b.tembak, benar: b.benar, salah: b.salah, lalai: b.lalai,
        akurasiPct: n ? Math.round((b.benar / n) * 100) : null,
        rataPct: b.benar ? Math.round((b.netPct / b.benar) * 100) / 100 : null,
        bar: Math.round(b.bar * 100) / 100, barNaik: n >= 3 };
    });
    return { at: st.at, denyutKe: st.denyutKe, janjiAktif: masih.length,
      hukum: 'NEURON IGNISI: tiap lapisan yang menyala meninggalkan JANJI (arah + harga); 60–180 menit kemudian harga nyata mengadilinya BENAR/SALAH. Lapisan sering bohong diberi bar lebih tinggi (sulit menyala), lapisan jujur bar lebih rendah (makin cepat menyala) — radar malnutrisi kini bertumbuh tiap denyut.',
      baris };
  })();

  const aktifArr = lapisan.filter((x) => x.aktif);""")

# 3) data object — masukkan neuron
rep(I, """      rotasiGatePct: rotasiGatePct === null ? null : Math.round(rotasiGatePct),
      jarakEmaMenitPct: Math.round(jarakEmaMenitPct * 100) / 100,
      driftMenitPct: Math.round(driftMenitPct * 100) / 100,
    },
  };
  tulis(k, data);""", """      rotasiGatePct: rotasiGatePct === null ? null : Math.round(rotasiGatePct),
      jarakEmaMenitPct: Math.round(jarakEmaMenitPct * 100) / 100,
      driftMenitPct: Math.round(driftMenitPct * 100) / 100,
    },
    neuron,
  };
  tulis(k, data);""")

# 4) fallback object — neuron kosong yang jujur
rep(I, """      cerita: 'radar belum pernah berdenyut',
      titikButa: ['radar belum menyala — semua celah terbuka'],
      metrik: { volZ: 0, velocityPct: 0, cvdUsd: 0, cvdUsd30m: 0, oiDelta1jPct: null, fundingRata: null, rotasiGatePct: null, jarakEmaMenitPct: 0, driftMenitPct: 0 },
    } as IgnisiData);""", """      cerita: 'radar belum pernah berdenyut',
      titikButa: ['radar belum menyala — semua celah terbuka'],
      metrik: { volZ: 0, velocityPct: 0, cvdUsd: 0, cvdUsd30m: 0, oiDelta1jPct: null, fundingRata: null, rotasiGatePct: null, jarakEmaMenitPct: 0, driftMenitPct: 0 },
      neuron: { at: '', denyutKe: 0, janjiAktif: 0, hukum: 'neuron belum berdenyut — penghakiman pertama menyusul', baris: [] },
    } as IgnisiData);""")

# 5) HUKUM KERAS → TEMPUR SELALU (larangan = gergaman, bukan penolakan)
rep(I, "      laranganShort, laranganLong,", "      laranganShort, laranganLong, // V302: bukan penolakan — sinyal penggeras sizing & stop di dompet")

print('patchB selesai: ignisi.ts — NEURON hidup')
