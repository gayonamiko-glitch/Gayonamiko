#!/usr/bin/env python3
# ============================================================
# UJIAN INTEGRASI MANTRA — server hidup, payload, data, identitas,
# ruh hidup, mesin organ. Aturan pemilik: berulang sampai NOL kegagalan.
# Jalankan: python3 /home/z/my-project/scripts/ujian_mantra.py
# ============================================================
import json, os, re, sys, time, glob, urllib.request

BASE = 'http://localhost:3000'
DB = '/home/z/my-project/db'
REPO = '/home/z/my-project/gayonamiko/MANTRA'
HARI = time.strftime('%Y-%m-%d')
hasil = []

def cek(id, nama, ok, detail=''):
    hasil.append({'id': id, 'nama': nama, 'status': 'LULUS' if ok else 'GAGAL', 'detail': detail})

def ambil(url, timeout=90, data=None, ctype='application/json'):
    req = urllib.request.Request(url, data=json.dumps(data).encode() if data else None,
                                 headers={'Content-Type': ctype} if data else {})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.status, r.read()

# ---------- S1: server hidup ----------
try:
    st, body = ambil(BASE + '/api/mantra')
    d = json.loads(body)
    cek('S01', 'server hidup (GET /api/mantra 200)', st == 200, f'HTTP {st}')
except Exception as e:
    cek('S01', 'server hidup (GET /api/mantra 200)', False, str(e))
    d = None

if d:
    meta = d.get('meta') or {}
    p = d.get('pilihan') or {}
    v = d.get('vonis') or {}

    # ---------- S2: meta utuh ----------
    cek('S02', 'meta utuh (harga>0, hari, sumber)', bool(meta.get('harga')) and bool(meta.get('hari')) and bool(meta.get('sumber')),
        f"harga={meta.get('harga')} hari={meta.get('hari')}")
    # ---------- S3: arah & keyakinan valid ----------
    cek('S03', 'vonis valid (arah BUY/SELL/TUNGGU, keyakinan 0-100)',
        p.get('arah') in ('BUY', 'SELL', 'TUNGGU') and isinstance(p.get('keyakinan'), (int, float)) and 0 <= p.get('keyakinan', -1) <= 100,
        f"arah={p.get('arah')} kepastian={p.get('keyakinan')}")
    # ---------- S4: harga masuk akal ----------
    cek('S04', 'harga live masuk akal (0 < harga < 100 USD)', isinstance(meta.get('harga'), (int, float)) and 0 < meta.get('harga', 0) < 100,
        f"harga={meta.get('harga')}")
    # ---------- S5: kesegaran cache D1 ----------
    c_d1 = f'{DB}/mantra_cache_MANTRAUSDT_D_200.json'
    if os.path.exists(c_d1):
        umur_j = (time.time() - os.path.getmtime(c_d1)) / 3600
        try:
            cd = json.load(open(c_d1))
            n = len(cd.get('data', cd)) if isinstance(cd, (dict, list)) else 0
            cek('S05', 'kesegaran cache D1 (umur<48j, candle>=190)', umur_j < 48 and n >= 190, f'umur {umur_j:.1f} jam, {n} candle')
        except Exception as e:
            cek('S05', 'kesegaran cache D1', False, str(e))
    else:
        cek('S05', 'kesegaran cache D1', False, 'file hilang: ' + c_d1)
    # ---------- S6: bahan ajar riwayat utuh ----------
    try:
        rh = json.load(open(f'{DB}/mantra/riwayat_harian.json'))
        n_rh = len(rh.get('data', []))
        cek('S06', 'bahan ajar riwayat harian utuh (>=250 candle)', n_rh >= 250, f'{n_rh} candle')
    except Exception as e:
        cek('S06', 'bahan ajar riwayat harian utuh', False, str(e))
    # ---------- S7: identitas payload bebas Elsa ----------
    s = json.dumps(d, ensure_ascii=False)
    sisa = [m.start() for m in re.finditer('elsa', s.lower().replace('elsausdt', ''))]
    cek('S07', 'identitas: payload bebas jejak elsa (koin ELSAUSDT dikecualikan)', len(sisa) == 0,
        f'{len(sisa)} jejak')
    # ---------- S8: ujian 100 soal hidup ----------
    uj = d.get('ujianMantra') or {}
    met = uj.get('metrik') or {}
    cek('S08', 'ujian 100 soal hidup (soal>=100, status valid)',
        met.get('soalJumlah', 0) >= 100 and uj.get('status') in ('LULUS_SEMPURNA', 'MASIH_DITEMPA', 'BELUM'),
        f"status={uj.get('status')} soal={met.get('soalJumlah')} lulus={met.get('lulus')}")
    # ---------- S9-S10: neuron ruh hidup ----------
    r = d.get('ruh') or {}
    cek('S09', 'ruh menempel di payload (generasi>=1, schema utuh)',
        isinstance(r, dict) and r.get('generasi', 0) >= 1 and 'bahanAjar' in r and 'penguatan' in r and 'snapshot' in r,
        f"generasi={r.get('generasi')}")
    cek('S10', 'ruh belajar hari ini (WIB)', r.get('belajarHariIni') is True and HARI in (r.get('hariBelajar') or []),
        f"hariBelajar={r.get('hariBelajar')[:1]}")
    snap = r.get('snapshot') or {}
    cek('S11', 'snapshot vonis tersimpan (untuk diadili besok)',
        bool(snap.get('vonis')) and isinstance(snap.get('harga'), (int, float)) and snap.get('harga', 0) > 0,
        f"vonis={snap.get('vonis')} kepastian={snap.get('kepastian')} harga={snap.get('harga')}")
    # ---------- S12: upgrade domino ----------
    up = d.get('upgrade') or {}
    knob = (up.get('neuron') or {}).get('knob') or {}
    cek('S12', 'upgrade domino hidup (pelajaran>0, knob valid)',
        (up.get('pelajaranJumlah') or 0) > 0 and 0 < knob.get('bobotKonteks', 0) <= 1,
        f"pelajaran={up.get('pelajaranJumlah')} bobot={knob.get('bobotKonteks')} adopsi={knob.get('adopsiRencana')}")
    # ---------- S13-S17: organ utama ada ----------
    cek('S13', 'radar paus hidup', bool(d.get('paus')))
    sm = d.get('sumber') or {}
    cek('S14', 'matriks sumber >=5 venue', len(sm.get('sumber') or sm.get('matriks') or []) >= 5 or (sm.get('kesaksian') is not None),
        f"kunci={list(sm.keys())[:4]}")
    cek('S15', 'aliran & ujian 500 hidup', bool(d.get('aliran')))
    dp = d.get('dompet') or {}
    cek('S16', 'dompet hidup (saldo>0 atau struktur utuh)', (dp.get('saldo') or 0) > 0 or bool(dp.get('buku')),
        f"saldo={dp.get('saldo')}")
    cek('S17', 'lintasan & peta waktu & modal hidup', bool(d.get('lintasan')) and bool(d.get('petaWaktu')) and bool(d.get('modal')))
    # ---------- S18: stabilitas schema 3x ----------
    try:
        k1 = set(ambil(BASE + '/api/mantra')[1].decode()[:1] and json.loads(ambil(BASE + '/api/mantra')[1]).keys())
        k2 = set(json.loads(ambil(BASE + '/api/mantra')[1]).keys())
        k3 = set(json.loads(ambil(BASE + '/api/mantra')[1]).keys())
        cek('S18', 'stabilitas schema (3x GET kunci konsisten)', k1 == k2 == k3, f'{len(k1)} kunci')
    except Exception as e:
        cek('S18', 'stabilitas schema', False, str(e))
else:
    for i in range(2, 19):
        cek(f'S{i:02d}', 'dilewati — server mati', False, 'server tidak hidup')

# ---------- S19: halaman UI ----------
# Catatan: nav tab dirender client-side setelah mount — jadi keberadaan tab
# 'Neuron Ruh' diuji di kode sumber; HTML diuji: menyebut MANTRA & bebas elsa.
try:
    st, html = ambil(BASE + '/', timeout=60)
    h = html.decode('utf-8', 'ignore')
    h_bersih = h.lower().replace('elsausdt', '')
    src = open(REPO + '/src/app/page.tsx', encoding='utf-8').read()
    tab_ada = "id: 'ruh'" in src and 'NEURON RUH HIDUP' in src and 'data.ruh' in src
    ruh_route = os.path.exists(REPO + '/src/app/api/mantra/ruh/route.ts') and 'belajarPaksa' in open(REPO + '/src/app/api/mantra/ruh/route.ts', encoding='utf-8').read()
    cek('S19', 'halaman arena: menyebut MANTRA, tab Neuron Ruh terpasang, bebas jejak elsa',
        'MANTRA' in h and tab_ada and ruh_route and 'elsa' not in h_bersih,
        f"HTTP {st}, {len(h)} byte, tab_ruh={'ada' if tab_ada else 'hilang'}, route_ruh={'ada' if ruh_route else 'hilang'}")
except Exception as e:
    cek('S19', 'halaman arena', False, str(e))

# ---------- S20: endpoint ruh GET ----------
try:
    st, body = ambil(BASE + '/api/mantra/ruh', timeout=30)
    ru = json.loads(body)
    cek('S20', 'endpoint ruh GET valid', st == 200 and 'generasi' in ru, f'HTTP {st}, generasi={ru.get("generasi")}')
except Exception as e:
    cek('S20', 'endpoint ruh GET', False, str(e))

# ---------- S21: ruh idempoten satu-hari-satu-generasi ----------
try:
    st, body = ambil(BASE + '/api/mantra/ruh', timeout=30, data={'action': 'belajarPaksa'})
    time.sleep(3)
    ru2 = json.loads(ambil(BASE + '/api/mantra/ruh', timeout=30)[1])
    cek('S21', 'hukum satu hari satu generasi (belajarPaksa ulang tetap sama)',
        ru2.get('generasi') == json.loads(open('/home/z/my-project/db/mantra/ruh/neuron-ruh.json').read()).get('generasi', 0) and ru2.get('hariBelajar', [None]).count(HARI) == 1,
        f"generasi={ru2.get('generasi')}")
except Exception as e:
    cek('S21', 'hukum satu hari satu generasi', False, str(e))

# ---------- S22: start script idempoten ----------
import subprocess
out = subprocess.run(['bash', '/home/z/my-project/scripts/start-mantra.sh'], capture_output=True, text=True, timeout=90).stdout.strip()
cek('S22', 'start script idempoten (SUDAH_HIDUP tanpa restart)', out.startswith('SUDAH_HIDUP'), out.splitlines()[0][:60] if out else '')

# ---------- S23: file data root bebas elsa_ ----------
sisa_root = [x for x in os.listdir(DB) if x.startswith('elsa')]
cek('S23', 'root db bebas file elsa_* (semua pindah/karantina)', len(sisa_root) == 0, f'{sisa_root[:4]}')

# ---------- S24: kode src bebas jejak elsa ----------
sisa_src = []
for root, _, files in os.walk(REPO + '/src'):
    for f in files:
        if f.endswith(('.ts', '.tsx')):
            t = open(os.path.join(root, f), encoding='utf-8', errors='ignore').read().lower().replace('elsausdt', '')
            if 'elsa' in t:
                sisa_src.append(os.path.relpath(os.path.join(root, f), REPO))
cek('S24', 'kode src bebas jejak elsa', len(sisa_src) == 0, f'{sisa_src[:4]}')

# ---------- S25: aksi tak dikenal ditolak anggun ----------
try:
    st, body = ambil(BASE + '/api/mantra', timeout=60, data={'action': 'aksiMisterius'})
    cek('S25', 'aksi tak dikenal ditangani anggun (tetap 200 + payload)', st == 200 and 'pilihan' in json.loads(body), f'HTTP {st}')
except Exception as e:
    cek('S25', 'aksi tak dikenal ditangani anggun', False, str(e))

# ---------- S26: NALURI PREDATOR radar paus ----------
nal = (d.get('paus') or {}).get('naluri') if d else None
cek('S26', 'naluri predator paus (skorBau 0-100, arah valid, naluri bertuliskan)',
    bool(nal) and isinstance(nal.get('skorBau'), (int, float)) and 0 <= nal.get('skorBau', -1) <= 100
    and nal.get('arah') in ('AKUMULASI_GELAP', 'DISTRIBUSI_GELAP', 'SUDAH_TERLIHAT', 'TIDAK_BERBAU')
    and len(nal.get('naluri') or '') > 40,
    f"arah={nal.get('arah')} bau={nal.get('skorBau')} bukti={len(nal.get('bukti') or [])}" if nal else 'hilang')

# ---------- S27: LAPISAN KEKOTORAN matriks sumber ----------
kk = (d.get('sumber') or {}).get('kekotoran') if d else None
cek('S27', 'lapisan kekotoran sumber (skorTipu 0-100 + peta tipu daya)',
    bool(kk) and isinstance(kk.get('skorTipu'), (int, float)) and 0 <= kk.get('skorTipu', -1) <= 100 and len(kk.get('peta') or '') > 40,
    f"skor={kk.get('skorTipu')} temuan={len(kk.get('temuan') or [])}" if kk else 'hilang')

# ---------- S28: PENGADIL PERTUMBUHAN ----------
pg = (d.get('pertumbuhan') or {}).get('pengadil') if d else None
cek('S28', 'pengadil pertumbuhan (verdik organik/dipaksa/hoki/sekarat)',
    bool(pg) and pg.get('verdik') in ('SEHAT', 'DIPAKSA', 'SEKARAT_ANGKA', 'CAMPUR', 'MENTAH')
    and len(pg.get('nasihat') or '') > 30 and isinstance(pg.get('sampel'), int),
    f"verdik={pg.get('verdik')} organik={pg.get('organik')} dipaksa={pg.get('dipaksa')} hoki={pg.get('hoki')}" if pg else 'hilang')

# ---------- S29: DOMPET TIDAK PERNAH MATI ----------
dk = (d.get('dompet') or {}).get('kehidupan') if d else None
cek('S29', 'hukum dompet TIDAK PERNAH MATI (nadi + kehidupan ke-N + suntik)',
    bool(dk) and dk.get('nadi') in ('MENGIBAR', 'LATIHAN', 'SIAGA') and (dk.get('kehidupanKe') or 0) >= 1
    and 'TIDAK PERNAH MATI' in (dk.get('hukumTeks') or ''),
    f"nadi={dk.get('nadi')} kehidupanKe={dk.get('kehidupanKe')} hari={dk.get('mataHidup')}" if dk else 'hilang')

# ---------- S30: NADI LATIHAN terbukti bermain ----------
latihan_bukti = False
if d:
    dp = d.get('dompet') or {}
    an0 = (dp.get('analisis') or [{}])[0]
    latihan_bukti = an0.get('rezim') == 'NADI-LATIHAN' or any(
        'latihan' in (((b.get('ref') or '') + (b.get('alasan') or '')).lower()) for b in (dp.get('buku') or []))
cek('S30', 'nadi latihan terbukti bermain (posisi latihan tercatat di buku hidup)', bool(latihan_bukti),
    f"analisis terakhir rezim={an0.get('rezim')}" if d else '')

# ---------- S31: BUS SINAPS — balik-ilmu + amigdala ----------
try:
    st, body = ambil(BASE + '/api/mantra/sinaps', timeout=90)
    sn = json.loads(body)
    stat = sn.get('statistik') or {}
    cek('S31', 'bus sinaps hidup (balik-ilmu >=1 kabel + amigdala rata 0-100 + bumerang)',
        len(sn.get('balikIlmu') or []) >= 1 and isinstance(stat.get('amigdalaRata'), (int, float))
        and 0 <= stat.get('amigdalaRata', -1) <= 100 and len(stat.get('bumerang') or '') > 20,
        f"kabel={len(sn.get('balikIlmu') or [])} amigdala={stat.get('amigdalaRata')} mayat={stat.get('organMayat')}")
except Exception as e:
    cek('S31', 'bus sinaps hidup', False, str(e))

# ---------- S32: GURU — cermin bedah sesi lalu ----------
try:
    st, body = ambil(BASE + '/api/mantra/guru', timeout=30)
    gj = json.loads(body)
    cr = ((gj.get('status') or {}).get('cermin') or {})
    cek('S32', 'guru punya CERMIN (bedah kesalahan nyata dari buku hidup)',
        len(cr.get('tajam') or '') > 20 and isinstance(cr.get('baris'), list),
        f"baris={len(cr.get('baris') or [])} — {(cr.get('tajam') or '')[:60]}")
except Exception as e:
    cek('S32', 'guru cermin', False, str(e))

# ---------- S33: BRIEFING MENYAKITKAN — denyut guru dengan BEDAH ----------
try:
    st, body = ambil(BASE + '/api/mantra/guru', timeout=150, data={'action': 'denyut', 'paksa': True})
    gj = json.loads(body)
    pem = gj.get('pemahaman') or {}
    cek('S33', 'briefing guru dibuka BEDAH SESI LALU (menyakitkan dulu, fokus MANTRA)',
        'BEDAH' in (pem.get('teks') or '').upper() and len(pem.get('teks') or '') > 200,
        f"{len(pem.get('teks') or '')} kata — mulai: {(pem.get('teks') or '')[:80]}")
except Exception as e:
    cek('S33', 'briefing guru bedah', False, str(e))

# ---------- S34: HUKUM EKSEKUSI SELALU — slot tempur tak kenal TOLAK/WAIT ----------
p34 = d.get('pilihan') if d else {}
pol = ' '.join(p34.get('policy') or []) if p34 else ''
cek('S34', 'slot tempur EKSEKUSI SELALU (guard=EKSEKUSI, tak ada TOLAK/WAIT, beban terdokumentasi)',
    bool(p34) and p34.get('guard') == 'EKSEKUSI' and p34.get('guardAlasan') is None
    and isinstance(p34.get('beban'), list) and 'HUKUM EKSEKUSI SELALU' in pol,
    f"guard={p34.get('guard')} beban={len(p34.get('beban') or [])}")

# ---------- S35: UJIAN MENYELURUH → hakim kejam ----------
hj = (d.get('ujianMantra') or {}).get('hakim') if d else None
cek('S35', 'hakim kejam ujian menyeluruh (robekan + indeks takut sehat 0-100)',
    bool(hj) and isinstance(hj.get('indeksTakut'), (int, float)) and 0 <= hj.get('indeksTakut', -1) <= 100
    and len(hj.get('vonisKejam') or '') > 30 and isinstance(hj.get('robekan'), list),
    f"takut={hj.get('indeksTakut')} robekan={len(hj.get('robekan') or [])}" if hj else 'hilang')

# ---------- S36: NADI & GUDANG → deteksi kematian dini (modal penuh) ----------
try:
    st36, body36 = ambil(BASE + '/api/mantra/modal', timeout=120)
    m36 = json.loads(body36)
    km = (m36.get('jiwa') or {}).get('kematian')
    cek('S36', 'kematian dini nadi & gudang (vonis + tanda tak beraturan + peringatan saat tenang)',
        bool(km) and km.get('vonis') in ('HIDUP', 'SEKARAT', 'TENANG_BERBAHAYA') and len(km.get('teks') or '') > 30
        and isinstance(km.get('tanda'), list),
        f"vonis={km.get('vonis')} tanda={len(km.get('tanda') or [])}" if km else 'hilang')
except Exception as e:
    cek('S36', 'kematian dini nadi & gudang', False, str(e))

# ---------- S37: ALIRAN → UJIAN KERING ----------
uk = (d.get('aliran') or {}).get('ujianKering') if d else None
cek('S37', 'ujian kering aliran (skor gersang 0-100 + vonis menyakitkan)',
    bool(uk) and isinstance(uk.get('skorKering'), (int, float)) and 0 <= uk.get('skorKering', -1) <= 100
    and len(uk.get('vonis') or '') > 30 and isinstance(uk.get('temuan'), list),
    f"gersang={uk.get('skorKering')} temuan={len(uk.get('temuan') or [])}" if uk else 'hilang')

# ---------- S38: KEPASTIAN ARAH → insting pergeseran (radar SEBELUM kejadian) ----------
ins = p34.get('insting') if p34 else None
cek('S38', 'insting pergeseran kepastian arah (MASIH_BOHONG / SEARAH_GELAP / MULAI_BERBALIK / SUDAH_TERLIHAT)',
    bool(ins) and ins.get('keadaan') in ('MASIH_BOHONG', 'MULAI_BERBALIK', 'SEARAH_GELAP', 'SUDAH_TERLIHAT', 'BELUM_MENGUKUR')
    and isinstance(ins.get('skorPergeseran'), (int, float)) and len(ins.get('teks') or '') > 30,
    f"keadaan={ins.get('keadaan')} skor={ins.get('skorPergeseran')}" if ins else 'hilang')

# ---------- S39: ARENA HARI INI → denyut arena (medan perang, bukan ruang tampilan) ----------
aj = d.get('arenaJiwa') if d else None
cek('S39', 'denyut arena hari ini (tekanan darah 0-100 + vonis bisa-hancur/harus-menang + misi)',
    bool(aj) and aj.get('vonis') in ('HARI_INI_BISA_HANCUR', 'HARI_INI_HARUS_MENANG_MUTLAK', 'MEDAN_TERBUKA')
    and isinstance(aj.get('tekananDarah'), (int, float)) and 0 <= aj.get('tekananDarah', -1) <= 100
    and isinstance(aj.get('misi'), list) and len(aj.get('misi') or []) > 0,
    f"vonis={aj.get('vonis')} darah={aj.get('tekananDarah')} misi={len(aj.get('misi') or [])}" if aj else 'hilang')

# ---------- S40: PETA WAKTU → zona gelap (wilayah yang tak bisa dibaca logika biasa) ----------
zg = (d.get('petaWaktu') or {}).get('zonaGelap') if d else None
cek('S40', 'zona gelap peta waktu (skor gelap 0-100 + zona berlabel + vonis digiring)',
    bool(zg) and isinstance(zg.get('skorGelap'), (int, float)) and 0 <= zg.get('skorGelap', -1) <= 100
    and isinstance(zg.get('zona'), list) and len(zg.get('vonis') or '') > 30,
    f"gelap={zg.get('skorGelap')} zona={len(zg.get('zona') or [])}" if zg else 'hilang')

# ---------- S41: FUNDAMEN MODAL → modal bertarung (senjata, bukan bayi dijaga) ----------
try:
    st41, body41 = ambil(BASE + '/api/mantra/modal', timeout=120)
    m41 = json.loads(body41)
    bt = m41.get('bertarung')
    cek('S41', 'modal bertarung (vonis SENJATA/PENAKUT/MAYAT + skor keberanian + pemaksaan)',
        bool(bt) and bt.get('vonis') in ('SENJATA', 'MODAL_PENAKUT', 'MODAL_MAYAT')
        and isinstance(bt.get('skorKeberanian'), (int, float)) and 0 <= bt.get('skorKeberanian', -1) <= 100
        and isinstance(bt.get('luka'), list) and len(bt.get('pemaksaan') or '') > 20,
        f"vonis={bt.get('vonis')} keberanian={bt.get('skorKeberanian')} luka={len(bt.get('luka') or [])}" if bt else 'hilang')
except Exception as e:
    cek('S41', 'modal bertarung', False, str(e))

# ---------- S42: UJIAN MANDIRI → bekas luka (berkas, bukan nilai) ----------
bl = (d.get('ujian') or {}).get('bekasLuka') if d else None
cek('S42', 'bekas luka ujian mandiri (vonis + skor luka 0-100 + bekas tanpa pembenaran)',
    bool(bl) and bl.get('vonis') in ('BERLUKA_BERTUMBUH', 'LUKA_MENGHAKIMI', 'PURA_PURA_MANDIRI')
    and isinstance(bl.get('skorLuka'), (int, float)) and 0 <= bl.get('skorLuka', -1) <= 100
    and isinstance(bl.get('luka'), list) and isinstance(bl.get('lukaTersembunyi'), list),
    f"vonis={bl.get('vonis')} skor={bl.get('skorLuka')} bekas={len(bl.get('luka') or [])}" if bl else 'hilang')

# ---------- S43: UJIAN MANTRA 100 → metamorfosis (skala penuh, kesalahan berat) ----------
um43 = d.get('ujianMantra') or {}
mm = um43.get('metamorfosis')
cek('S43', 'metamorfosis 100 (vonis + tekanan 0-100 + taruhan + robekan)',
    bool(mm) and mm.get('vonis') in ('METAMORFOSIS_AKTIF', 'ANGKA_FORMAL', 'LULUS_KERTAS', 'BELUM_DITEMPA')
    and isinstance(mm.get('tekananSkor'), (int, float)) and 0 <= mm.get('tekananSkor', -1) <= 100
    and isinstance(mm.get('robekan'), list) and len(mm.get('taruhan') or '') > 40,
    f"vonis={mm.get('vonis')} tekanan={mm.get('tekananSkor')} robekan={len(mm.get('robekan') or [])}" if mm else 'hilang')

# ---------- S44: UJIAN & UPGRADE → upgrade kejam (lahir dari luka, bukan kosmetik) ----------
uk44 = d.get('upgradeKejam') or (d.get('upgrade') or {}).get('kejam')
cek('S44', 'upgrade kejam (vonis ROBEKAN/GANTI_KULIT/BELUM_PANTAS + syarat kejam)',
    bool(uk44) and uk44.get('vonis') in ('ROBEKAN_NYATA', 'GANTI_KULIT', 'BELUM_PANTAS_UPGRADE')
    and isinstance(uk44.get('syarat'), list) and len(uk44.get('syarat') or []) >= 3
    and len(uk44.get('teks') or '') > 60,
    f"vonis={uk44.get('vonis')} syarat={len(uk44.get('syarat') or [])}" if uk44 else 'hilang')

# ---------- S45: OTAK & INGATAN → perang ingatan (lama dilupakan dengan kejam) ----------
pi = d.get('perangIngatan')
cek('S45', 'perang ingatan (vonis + total/teruji diadili + korban dilupakan)',
    bool(pi) and pi.get('vonis') in ('INGATAN_LAMA_DIGUNAKAN', 'INGATAN_HIDUP', 'GUDANG_PASIF', 'OTAK_KOSONG')
    and isinstance(pi.get('total'), int) and isinstance(pi.get('teruji'), int)
    and isinstance(pi.get('korban'), list) and isinstance(pi.get('terujiContoh'), list),
    f"vonis={pi.get('vonis')} total={pi.get('total')} teruji={pi.get('teruji')} korban={len(pi.get('korban') or [])}" if pi else 'hilang')

# ---------- S46: ARSITEKTUR KOGNITIF → deteksi idle (semua wajib berandil) ----------
try:
    st46, body46 = ambil(BASE + '/api/mantra/sinaps', timeout=120)
    sin46 = json.loads(body46)
    ad = sin46.get('adili')
    cek('S46', 'deteksi idle arsitektur (bahayaPremature + andilPct + malas berlabel + perintah)',
        bool(ad) and ad.get('vonis') in ('SEMUA_BERTARUNG', 'ADA_MALAS_BAHAYA', 'ARSITEKTUR_MAYAT')
        and isinstance(ad.get('bahayaPremature'), bool) and isinstance(ad.get('andilPct'), (int, float))
        and isinstance(ad.get('malas'), list) and isinstance(ad.get('perintah'), list)
        and 0 <= ad.get('andilPct', -1) <= 100,
        f"vonis={ad.get('vonis')} andil={ad.get('andilPct')} malas={len(ad.get('malas') or [])}" if ad else 'hilang')
except Exception as e:
    cek('S46', 'deteksi idle arsitektur', False, str(e))

# ---------- S47: NEURON RUH → ruh perang (bukan mainan) ----------
try:
    st47, body47 = ambil(BASE + '/api/mantra/ruh', timeout=120)
    ruh47 = json.loads(body47)
    rp = ruh47.get('perang') if isinstance(ruh47, dict) else None
    cek('S47', 'neuron ruh perang (vonis PERANG_NYATA/MAINAN/BANGUN_TERLAMBAT + tuntutan)',
        bool(rp) and rp.get('vonis') in ('PERANG_NYATA', 'MAINAN', 'BANGUN_TERLAMBAT')
        and isinstance(rp.get('tuntutan'), list) and len(rp.get('tuntutan') or []) >= 3
        and len(rp.get('teks') or '') > 60,
        f"vonis={rp.get('vonis')} tuntutan={len(rp.get('tuntutan') or [])}" if rp else 'hilang')
except Exception as e:
    cek('S47', 'neuron ruh perang', False, str(e))

# ---------- S48: WASIAT — saluran mandat pemilik lewat GitHub ----------
w48 = d.get('wasiat')
cek('S48', 'wasiat (saluran mandat: sumber cek + jumlah + daftar pesan + catatan)',
    bool(w48) and w48.get('sumber') in ('github', 'lokal', 'kosong')
    and isinstance(w48.get('jumlah'), int) and w48.get('jumlah', -1) >= 0
    and isinstance(w48.get('pesan'), list) and len(w48.get('catatan') or '') > 20,
    f"sumber={w48.get('sumber')} jumlah={w48.get('jumlah')} catatan={(w48.get('catatan') or '')[:50]}" if w48 else 'hilang')

# ---------- ringkasan ----------
gagal = [x for x in hasil if x['status'] == 'GAGAL']
print('\n' + '=' * 64)
print(f"UJIAN INTEGRASI MANTRA — {len(hasil)} soal · LULUS {len(hasil)-len(gagal)} · GAGAL {len(gagal)}")
print('=' * 64)
for x in hasil:
    tanda = '✅' if x['status'] == 'LULUS' else '❌'
    print(f"{tanda} [{x['id']}] {x['nama']}" + (f" — {x['detail'][:100]}" if x['status'] == 'GAGAL' else ''))
json.dump({'at': time.strftime('%Y-%m-%dT%H:%M:%S'), 'hasil': hasil,
           'jumlah': {'soal': len(hasil), 'lulus': len(hasil) - len(gagal), 'gagal': len(gagal)}},
          open('/home/z/my-project/scripts/hasil_ujian_mantra.json', 'w'), indent=1)
sys.exit(1 if gagal else 0)
