#!/usr/bin/env python3
# ============================================================
# PATCH ACE 38 — V308 KORBAN UPGRADE (upgrade.ts)
# Vonis pemilik: "upgrade yang tidak merobek adalah upgrade yang berbohong."
# Karena itu setiap pembangunan neuron dicatat apa yang DIMUSNAHKAN dari
# versi lama (komposisi ingatan bergeser, ingatan terkuat digantikan), dan
# kalau TIDAK ADA yang berubah — diakui jujur sebagai GANTI-KULIT.
# ============================================================
import os

ROOT = '/home/z/my-project/megasountpolia'
stats = {'applied': 0, 'already': 0, 'miss': []}

def apply(fp, reps):
    path = os.path.join(ROOT, fp)
    with open(path, encoding='utf-8') as f:
        s = f.read()
    for old, new in reps:
        if new in s:
            stats['already'] += 1
        elif old in s:
            s = s.replace(old, new)
            stats['applied'] += 1
        else:
            stats['miss'].append(f'{fp} :: {old[:72]}')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)

UPG = [
# 1) tipe UpgradeData += korban
("""  neuronSampel: ({ kunci: string } & NeuronEntry)[];
  umpanBalik: DominoEvent[];
};""",
 """  neuronSampel: ({ kunci: string } & NeuronEntry)[];
  umpanBalik: DominoEvent[];
  korban: { status: 'MERobek' | 'GANTI-KULIT'; dibunuh: string[]; vonis: string }; // V308 — upgrade tanpa korban = bohong
};"""),

# 2) hitung korban sebelum return bacaUpgradeData
("""  return {
    at: new Date().toISOString(),
    neuron,
    segar: !!neuron && neuron.sourceJumlah === pel.length,
    pelajaranJumlah: pel.length,
    nV0: nV(0), nV1: nV(1), nV2: nV(2), nV3: nV(3),
    neuronSampel: sampel,
    umpanBalik: bacaUp<DominoEvent[]>('domino.json', []).slice(0, 12),
  };
}""",
 """  // V308 KORBAN UPGRADE — upgrade yang tidak merobek adalah upgrade yang
  // berbohong. Snapshot dipadu dengan snapshot lama: apa yang DIMUSNAHKAN
  // dari versi lama dicatat satu per satu; tanpa perubahan = ganti kulit.
  const korban = (() => {
    const snapshot = { at: new Date().toISOString(), pelajaranJumlah: pel.length, nV: [nV(0), nV(1), nV(2), nV(3)] as number[], terkuat: sampel[0]?.kunci ?? null };
    const prev = bacaUp<typeof snapshot>('korban.json', snapshot);
    const dibunuh: string[] = [];
    if (snapshot.terkuat && prev.terkuat && snapshot.terkuat !== prev.terkuat) dibunuh.push(`jalur ingatan terkuat lama [${prev.terkuat}] DIMUSNAHKAN dari singgasananya — digantikan [${snapshot.terkuat}] yang terbukti lebih tajam`);
    for (let v = 0; v <= 3; v++) {
      if (prev.nV[v] !== snapshot.nV[v]) dibunuh.push(`komposisi ingatan v${v}: ${prev.nV[v]} → ${snapshot.nV[v]} — versi lama yang ${prev.nV[v]}x itu tidak lagi duduk sama di dewan`);
    }
    const status: 'MERobek' | 'GANTI-KULIT' = dibunuh.length ? 'MERobek' : 'GANTI-KULIT';
    const vonis = dibunuh.length
      ? `UPGRADE INI MERobek: ${dibunuh.length} bagian versi lama dimusnahkan (${dibunuh[0]}) — yang baru lahir dari luka validasi, bukan dari kata-kata motivasi.`
      : prev.at && prev.at !== snapshot.at
        ? 'GANTI KULIT: tidak ada satu pun bagian versi lama yang dimusnahkan sesi ini — ini bukan upgrade, ini perawatan. Diakui jujur: tulang yang sama masih dipakai; merobek harus menunggu bukti, bukan mood.'
        : 'pengadilan korban baru berdiri — snapshot versi lama tercatat; upgrade berikutnya diadili: merobek atau mengaku ganti kulit';
    try { fs.mkdirSync(DIR_UP, { recursive: true }); fs.writeFileSync(`${DIR_UP}/korban.json`, JSON.stringify(snapshot, null, 1)); } catch { /* tulis menyusul */ }
    return { status, dibunuh, vonis };
  })();
  return {
    at: new Date().toISOString(),
    neuron,
    segar: !!neuron && neuron.sourceJumlah === pel.length,
    pelajaranJumlah: pel.length,
    nV0: nV(0), nV1: nV(1), nV2: nV(2), nV3: nV(3),
    neuronSampel: sampel,
    umpanBalik: bacaUp<DominoEvent[]>('domino.json', []).slice(0, 12),
    korban,
  };
}"""),
]
apply('src/lib/elsa/upgrade.ts', UPG)

print('=== PATCH 38 (V308 korban upgrade) ===')
for k, v in stats.items():
    if k != 'miss':
        print(f'{k}: {v}')
for m in stats['miss']:
    print('MISS:', m)
