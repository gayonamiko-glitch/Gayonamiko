# Sisipkan 1 baris RIWAYAT di atas tabel (baris teratas = terbaru), lalu verifikasi.
import io

PATH = 'docs/RIWAYAT-PERKEMBANGAN.md'
with io.open(PATH, 'r', encoding='utf-8') as f:
    lines = f.read().split('\n')

BARIS = (
    '| 2026-12-19 | **BUKTI HIDUP UJIAN KEABADIAN & KEKEBALAN SISTEM — DIJALANKAN HARI INI, BUKAN DIPAHAMI SAJA '
    '(mandat pemilik 2026-12-19: "Boleh silahkan lakukan tapi kalau gak mampu kesannya aneh sebab di versi awal aja. '
    'Mampu berarti ada kemalasan Jadi saya gak tolerin ya pahami")** '
    '\u2014 \u2460 UJI KEKEBALAN `scripts/uji-perisai.ts` dijalankan ulang hari ini \u2192 **LULUS 44/44, GAGAL 0** '
    '(P1\u2013P7: payload utuh, gzip+ETag, catch-all JSON 404, perisai klien, header telemetri x-elsa-sandi, '
    'sandi serve-instant atomik, hidrasi seketika tanpa sok segar) '
    '\u2461 UJIAN KEABADIAN `scripts/uji-resetskillall.sh` dijalankan PENUH \u2192 **RESETSKILLALL-VERDIK: LULUS** '
    '\u2014 T-A aktivitas internal jalan TANPA cron selama 90 dtk (nadi+1 wd+1 devsh+3, jangkar detak '
    '01:50:07Z\u219201:51:38Z, cron_during=0) \u00b7 T-B otak DIBUNUH total (sisa sasaran=0, kode=000) \u2192 '
    '**bangkit 14 dtk** oleh jangkar-nafas (luncur langsung 3 dtk, jangkar MEMBANGKITKAN 11 dtk), URL publik 200 '
    '\u00b7 T-C manifest SHA256 **243\u2192243 file, hilang=0, ingatan UTUH** (ledger 3\u21923, ingatan 2\u21922, '
    'events 24\u219224, bukuCuan 7\u21927) \u00b7 T-D genome-cron=1 + kebangkitan-md=1 '
    '\u2462 pasca-uji: endpoint lokal 200, organ mendaftar ulang pada denyut segar (arena pertama HIDUP 01:51:53Z, '
    '8 organ lain menyusul pada detak 3\u201315 mnt) \u2014 **DNA TIDAK cacat: ujian kekebalan ADA, DIJALANKAN, '
    'TIDAK DITOLAK**; ledger `db/elsa/mandiri/reset-skillall.jsonl` kini 47 baris (verdict hari ini detik_kematian=14) '
    '| `db/elsa/mandiri/reset-skillall.jsonl` (+pra/pasca) \u00b7 `scripts/uji-perisai.ts` (dijalankan) |'
)

# temukan baris separator tabel (| --- | --- | --- |)
idx = None
for i, ln in enumerate(lines):
    s = ln.strip()
    if s.startswith('| ---') and s.endswith('|'):
        idx = i
        break
assert idx is not None, 'separator tabel tidak ditemukan'
if lines[idx + 1].startswith('| 2026-12-19 | **BUKTI HIDUP UJIAN KEABADIAN'):
    print('SUDAH ADA — tidak disisipkan dua kali')
else:
    lines.insert(idx + 1, BARIS)
    with io.open(PATH, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines))
    print('DISISIPKAN pada baris', idx + 2)
