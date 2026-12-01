#!/usr/bin/env python3
# SIKLUS BERBURU — tidak pernah menunggu: sumber eksternal sempit (Bybit 403)
# → gali vena LOKAL (db/elsa); sumber hidup → panen 3+ temuan berbasis angka.
# exit 0 = panen penuh · exit 5 = berburu lokal (eksternal sempit) · exit 20 = gagal total
import json, time, urllib.request, os

LOG = '/home/z/my-project/gayonamiko/SSV/KARYA/berburu.jsonl'
os.makedirs(os.path.dirname(LOG), exist_ok=True)
now = time.strftime('%FT%T')

def catat(jenis, data):
    baris = {'at': now, 'jenis': jenis, **data}
    with open(LOG, 'a') as f:
        f.write(json.dumps(baris, ensure_ascii=False) + '\n')
    return baris

def ambil(url, timeout=90):
    req = urllib.request.Request(url, headers={'User-Agent': 'penjaga-micaprotifa/1'})
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode())

def berburu_lokal(alasan):
    # TIDAK MENUNGGU: sementara eksternal sempit, gali vena lokal yang nyata
    temuan = []
    try:
        k = json.load(open('/home/z/my-project/megasountpolia/db/elsa/kl.json'))
        hist = k.get('hist') or k.get('kl') or []
        temuan.append(f'KL lokal: {len(hist)} entri keputusan tersimpan')
    except Exception:
        pass
    try:
        d = json.load(open('/home/z/my-project/megasountpolia/db/elsa/ujian-mandiri/daftar.json'))
        salah = sum(1 for e in d if not e.get('benar'))
        temuan.append(f'ujian mandiri lokal: {len(d)} soal, {salah} salah ({100 - round(salah * 100 / max(len(d), 1))}% benar)')
    except Exception:
        pass
    try:
        b = json.load(open('/home/z/my-project/megasountpolia/db/elsa/dompet/buku.json'))
        n_buka = sum(1 for e in (b if isinstance(b, list) else b.get('buku', [])) if e.get('jenis') == 'BUKA')
        temuan.append(f'buku dompet lokal: {n_buka} slot tempur dibuka sepanjang umur')
    except Exception:
        pass
    if not temuan:
        temuan.append('vena lokal sempit — semua gudang dicoba, data nyata menunggu denyut berikutnya')
    catat('berburu-lokal', {'alasan': alasan, 'temuan': temuan})
    print(json.dumps({'at': now, 'jenis': 'berburu-lokal', 'temuan': temuan}, ensure_ascii=False))
    return 5

def main():
    try:
        d = ambil('http://localhost:3000/api/elsa')
    except Exception as e:
        if '403' in str(e) or '500' in str(e):
            return berburu_lokal(f'sumber eksternal sempit ({str(e)[:60]}) — backoff + lanjut vena lokal')
        return berburu_lokal(f'payload tak terjangkau ({str(e)[:60]})')
    if not isinstance(d, dict) or len(d.keys()) < 10:
        return berburu_lokal('payload serong (<10 kunci)')

    temuan = []
    # 1) DOMPET $1000 — status tempur nyata
    dp = d.get('dompet') or {}
    if isinstance(dp, dict):
        skalar = {k: v for k, v in dp.items() if isinstance(v, (int, float)) and k not in ('ts',)}
        if skalar:
            temuan.append('dompet: ' + ' · '.join(f'{k}={v}' for k, v in list(skalar.items())[:6]))
    # 2) PRANGKOS darah hari ini
    pk = d.get('prangkos') or {}
    if pk.get('darahHariIni') is not None:
        temuan.append(f"prangkos: darah ${pk.get('darahHariIni')}/{pk.get('jendelaDarahUsd')} · medan{'TUTUP' if pk.get('medanTutup') else 'terbuka'}")
    # 3) AMIGDALA + KL + PAUS
    a = d.get('amigdala') or {}
    if a.get('bpm'):
        temuan.append(f"amigdala {a.get('bpm')} BPM · negara {a.get('negara', '?')}")
    kl = d.get('kl') or {}
    if isinstance(kl, dict) and (kl.get('hist') or kl.get('kl')):
        temuan.append(f"KL: {len(kl.get('hist') or kl.get('kl'))} keputusan teradili")
    p = d.get('paus') or {}
    if isinstance(p, dict) and p.get('denyutKe'):
        temuan.append(f"paus denyut ke-{p.get('denyutKe')}")
    if not temuan:
        temuan.append('payload hidup — temuan spesifik mengikuti denyut berikutnya')
    catat('berburu-penuh', {'temuan': temuan[:6]})
    print(json.dumps({'at': now, 'jenis': 'berburu-penuh', 'temuan': temuan[:6]}, ensure_ascii=False))
    return 0

if __name__ == '__main__':
    raise SystemExit(main())
