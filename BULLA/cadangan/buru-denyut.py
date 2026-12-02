#!/usr/bin/env python3
# BURU DENYUT — satu siklus perburuan (dipanggil berulang oleh buru-terus.sh, tiap 60 dtk)
# Hukum pemilik: tidak pernah menunggu — selesai → lanjut → selesai → lanjut.
# 1) paksa semua organ menghitung (arena + sinaps + nadi + slot tempur dieksekusi)
# 2) berburu data pasar langsung dari sumber publik (MEXC, tanpa kunci)
# 3) catat jurnal buru bergulir (maks 5000 baris) — bukti tidak pernah tidur
import json, pathlib, urllib.request, datetime

ROOT = pathlib.Path('/home/z/my-project')
JURNAL = ROOT / 'db/elsa/buru/buru.jsonl'
PINTU = 'http://localhost:3000'

TUNDUK = ROOT / 'db/elsa/buru/tunduk.json'

def catat_tunduk(status: int, retry_after: int):
    """LEDGER TUNDUK (V315) — setiap 429/409 dicatat: limit hanyalah angin, bukan tembok.
    Hormati Retry-After SEKEJAP SAJA, lalu langsung kembali berburu."""
    try:
        TUNDUK.parent.mkdir(parents=True, exist_ok=True)
        entri = []
        if TUNDUK.exists():
            try:
                entri = json.loads(TUNDUK.read_text()).get('entri', [])
            except Exception:
                entri = []
        entri.append({'at': datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'), 'status': status, 'retryAfter': retry_after})
        TUNDUK.write_text(json.dumps({'entri': entri[-200:]}, ensure_ascii=False))
    except Exception:
        pass

def aman(url: str, timeout: int = 8):
    try:
        with urllib.request.urlopen(url, timeout=timeout) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        # JANGAN TUNDUK TANPA CATAT — 429/409 = angin, bukan tembok
        retry = e.headers.get('Retry-After') if e.headers else None
        try:
            retry_s = int(float(retry)) if retry else 1
        except Exception:
            retry_s = 1
        if e.code in (429, 409):
            catat_tunduk(e.code, retry_s)
        return None
    except Exception:
        return None

def satu_siklus() -> str:
    kini = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')
    t0 = datetime.datetime.now()
    arena = aman(f'{PINTU}/api/elsa')
    latensi_ms = int((datetime.datetime.now() - t0).total_seconds() * 1000)
    slot = ekuitas = '-'
    if arena:
        v = arena.get('vonis') or {}
        slot = f"{v.get('vonis','-')} {v.get('kepastian','-')}%"
        ekuitas = (arena.get('dompet') or {}).get('ekuitas') or '-'
    aman(f'{PINTU}/api/elsa/sinaps')   # arsitektur kognitif menghitung + mencatat denyut organ
    aman(f'{PINTU}/api/elsa/nadi')     # nadi menggali gudang
    aman(f'{PINTU}/api/elsa/parabolik')  # otak praduga-v1 — peta parabolik BULLA dihitung ulang tiap siklus
    aman(f'{PINTU}/api/elsa/wallstreet')  # tab wall street — kacamata pasar segar tiap siklus
    # perburuan pasar langsung dari sumber (bukan menunggu)
    t24 = aman('https://api.mexc.com/api/v3/ticker/24hr?symbol=BULLAUSDT')
    pasar = '-'
    if t24 and t24.get('lastPrice'):
        pasar = f"harga={t24['lastPrice']} ubah24j={t24.get('priceChangePercent','-')}% vol24j=${(float(t24.get('quoteVolume',0))/1e6):.2f}jt"
    # belajar per siklus: laba/rugi vs siklus lalu + perkiraan penyebab (gerak harga) + infra
    delta_pl = sebab = '-'
    harga_kini = float(t24['lastPrice']) if t24 and t24.get('lastPrice') else None
    try:
        if JURNAL.exists():
            baris_lama = [l for l in JURNAL.read_text().splitlines() if l.strip()]
            if baris_lama:
                d_lama = json.loads(baris_lama[-1])
                ek_lama = d_lama.get('ekuitas')
                if isinstance(ekuitas, (int, float)) and isinstance(ek_lama, (int, float)):
                    delta_pl = f"{ekuitas - ek_lama:+.2f}"
                h_lama = d_lama.get('harga')
                if harga_kini and isinstance(h_lama, (int, float)):
                    sebab = f"harga {h_lama}→{harga_kini} ({(100*(harga_kini-h_lama)/h_lama):+.2f}%)"
    except Exception:
        pass
    baris = {'at': kini, 'slot': slot, 'ekuitas': ekuitas, 'pl': delta_pl,
             'sebab': sebab, 'latensi_ms': latensi_ms, 'pasar': pasar}
    if harga_kini:
        baris['harga'] = harga_kini
    JURNAL.parent.mkdir(parents=True, exist_ok=True)
    with JURNAL.open('a') as f:
        f.write(json.dumps(baris, ensure_ascii=False) + '\n')
    # gulir: simpan 5000 baris terakhir
    lines = JURNAL.read_text().splitlines()
    if len(lines) > 5000:
        JURNAL.write_text('\n'.join(lines[-5000:]) + '\n')
    return f"slot={slot} ekuitas={ekuitas} pl={delta_pl} ({sebab}) lat={latensi_ms}ms · {pasar}"

if __name__ == '__main__':
    print(satu_siklus())
