#!/usr/bin/env python3
# ============================================================
# UJI SEMUA TAB (perintah pemilik 2026-12-02):
# "periksa setiap tab pastikan mereka aktif tidak ada yang gak aktif ...
#  Ujikan semua tab nya!"
# Ujian menilai KONDISI RENDER NYATA tiap tab — bukan asumsi:
#   - tab payload : field yang membuka tab di page.tsx harus non-null + isi
#   - tab fetch   : endpoint-nya 200 + muatan tak kosong
# Keputusan AKTIF/MATI dicetak per tab + ditulis bukti JSONL jujur.
# ============================================================
import json, os, urllib.request, datetime, sys

BASE = 'http://localhost:3000'
DB = '/home/z/my-project/db/aiot'
NOW = datetime.datetime.now(datetime.timezone.utc)

def ambil(path, timeout=120):
    try:
        with urllib.request.urlopen(BASE + path, timeout=timeout) as r:
            return r.status, json.loads(r.read())
    except Exception as e:
        return None, {'error': str(e)}

def umur_menit(iso):
    try:
        t = datetime.datetime.fromisoformat(iso.replace('Z', '+00:00'))
        return (NOW - t).total_seconds() / 60
    except Exception:
        return None

status, p = ambil('/api/aiot')
hasil = []

def catat(tab, aktif, alasan):
    hasil.append({'tab': tab, 'aktif': aktif, 'alasan': alasan})

def nn(v):
    return v is not None

if status != 200 or not isinstance(p, dict) or p.get('error'):
    for t in ['arena','dompet','peta','arah','aliran','paus','sumber','ujian','ujianaiot','menyeluruh','tumbuh','briefing','upgrade','otak','nadi']:
        catat(t, False, f'payload utama gagal: status={status}')
else:
    meta, pil, von = p.get('meta'), p.get('pilihan'), p.get('vonis')
    chart = p.get('chart') or []
    catat('arena', nn(meta) and nn(pil) and len(chart) > 0, f'meta={nn(meta)} pilihan={nn(pil)} chart={len(chart)} candle')
    dom = p.get('dompet') or {}
    catat('dompet', nn(p.get('dompet')) and nn(dom.get('saldo')), f"saldo={dom.get('saldo')}")
    pw = p.get('petaWaktu') or {}
    kaki = pw.get('kaki') or []
    catat('peta', nn(p.get('petaWaktu')) and (len(kaki) > 0 or nn(pw.get('kakiTurun'))),
          f"arah={pw.get('arahDominan')} kaki={len(kaki)} kakiTurun={'ada' if pw.get('kakiTurun') else 'tidak'} at={pw.get('at')}")
    catat('arah', nn(von) and nn(pil), f"vonis arah={von.get('arah') if nn(von) else None} kepastian={von.get('kepastian') if nn(von) else None}")
    al = p.get('aliran') or {}
    catat('aliran', nn(p.get('aliran')) and nn(al.get('vonis')), f"vonis={'ada' if al.get('vonis') else 'kosong'} oi={al.get('oi')}")
    catat('paus', nn(p.get('paus')), f"paus at={(p.get('paus') or {}).get('at')}")
    catat('sumber', nn(p.get('sumber')), f"sumber at={(p.get('sumber') or {}).get('at')}")
    catat('ujian', nn(p.get('ujian')), 'ujian non-null' if nn(p.get('ujian')) else 'null')
    catat('ujianaiot', nn(p.get('ujianAIOT')), 'ujianAIOT non-null' if nn(p.get('ujianAIOT')) else 'null')
    catat('menyeluruh', nn(p.get('menyeLuruh')), 'menyeLuruh non-null' if nn(p.get('menyeLuruh')) else 'null')
    catat('tumbuh', nn(p.get('pertumbuhan')), 'pertumbuhan non-null' if nn(p.get('pertumbuhan')) else 'null')
    catat('briefing', nn(meta) and nn(pil) and nn(von), f'meta={nn(meta)} pilihan={nn(pil)} vonis={nn(von)}')
    catat('upgrade', nn(p.get('genome')), 'genome non-null' if nn(p.get('genome')) else 'null')
    catat('otak', nn(p.get('ingatan')) and nn(p.get('ledger')), f"ingatan={nn(p.get('ingatan'))} ledger={nn(p.get('ledger'))}")
    catat('nadi', nn(meta), 'meta non-null' if nn(meta) else 'null')

# tab fetch sendiri
def uji_fetch(tab, path, cek):
    s, j = ambil(path)
    ok, alasan = cek(s, j)
    catat(tab, ok, alasan)

uji_fetch('parabolik', '/api/aiot/peta-parabolik', lambda s, j: (
    s == 200 and nn(j.get('praduga')), f'status={s} praduga={"ada" if j.get("praduga") else "kosong"}'))
uji_fetch('modal', '/api/aiot/modal', lambda s, j: (
    s == 200 and nn(j.get('funding')) and nn(j.get('oi')), f"status={s} funding={'ada' if j.get('funding') else 'kosong'} oi={'ada' if j.get('oi') else 'kosong'}"))
uji_fetch('dompethold', '/api/aiot/dompet-hold', lambda s, j: (
    s == 200 and len(j.get('dompet') or []) > 0 and nn(j.get('totalPemegang')),
    f"status={s} dompet={len(j.get('dompet') or [])} totalPemegang={j.get('totalPemegang')} sapuAt={j.get('sapuAt')}"))
uji_fetch('wallstreet', '/api/aiot/wallstreet', lambda s, j: (
    s == 200 and (nn(j.get('sensor')) or nn(j.get('tempur'))), f'status={s} keys={list(j.keys())[:8]}'))
uji_fetch('radarroso', '/api/aiot/radar-roso', lambda s, j: (
    s == 200 and nn(j.get('agenda')) and nn(j.get('arus')), f'status={s} agenda={j.get("agenda", {}).get("verdict")} arah={j.get("arus", {}).get("arah")}'))
uji_fetch('guru', '/api/aiot/guru', lambda s, j: (
    s == 200 and (j.get('status') or {}).get('hidup') is True, f'status={s} hidup={(j.get("status") or {}).get("hidup")}'))
uji_fetch('wasiat', '/api/aiot/wasiat', lambda s, j: (s == 200, f'status={s} versi={j.get("versi") if isinstance(j, dict) else "?"}'))
uji_fetch('mozaik', '/api/aiot/sinaps', lambda s, j: (s == 200 and len(j) > 0, f'status={s} keys={len(j) if isinstance(j, dict) else "?"}'))
catat('wiki', True, 'konten statis ENSIKLOPEDIA (tanpa jaringan)')

# organ & kesegaran
try:
    keadaan = json.load(open(f'{DB}/automata/keadaan.json'))
    telat = keadaan.get('dataTelatDaftar') or []
    catat('ORGAN', keadaan.get('organHidup') == keadaan.get('organTotal') and not telat,
          f"organ={keadaan.get('organHidup')}/{keadaan.get('organTotal')} telat={telat}")
except Exception as e:
    catat('ORGAN', False, f'keadaan.json gagal dibaca: {e}')

print('=' * 72)
print(f'UJI SEMUA TAB — {NOW.isoformat(timespec="seconds")}')
print('=' * 72)
mati = 0
for h in hasil:
    tand = 'AKTIF ' if h['aktif'] else 'MATI!!'
    if not h['aktif']:
        mati += 1
    print(f"[{tand}] {h['tab']:12s} {h['alasan']}")
print('=' * 72)
print(f'KEPUTUSAN: {len(hasil) - mati}/{len(hasil)} tab AKTIF, {mati} mati')

# bukti jujur JSONL
bukti = {'at': NOW.isoformat(timespec='seconds'), 'jenis': 'UJI-TAB-SEMUA',
         'aktif': len(hasil) - mati, 'total': len(hasil), 'matiDaftar': [h['tab'] for h in hasil if not h['aktif']],
         'rincian': hasil}
with open(f'{DB}/watchdog/uji-tab.jsonl', 'a') as f:
    f.write(json.dumps(bukti, ensure_ascii=False) + '\n')
sys.exit(0 if mati == 0 else 1)
