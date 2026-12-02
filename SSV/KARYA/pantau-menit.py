#!/usr/bin/env python3
# PANTAU PER MENIT — mata yang tidak pernah diam, FOKUS KOINMU (SSVUSDT saja,
# tidak melirik koin lain). Tiap siklus: harga terfresh → posisi hidup → kalau
# loss: penyebab dari data nyata → infra status. Jaringan sempit bukan izin diam.
import json, time, os, subprocess, urllib.request

BASE = '/home/z/my-project/megasountpolia/db/elsa'
OUTS = ('/home/z/my-project/scripts/pantau.jsonl', '/home/z/my-project/gayonamiko/SSV/KARYA/pantau.jsonl')
now = time.strftime('%FT%T')

def catat(bar):
    for p in OUTS:
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, 'a') as f:
            f.write(json.dumps(bar, ensure_ascii=False) + '\n')

def baca(p):
    try:
        return json.load(open(p))
    except Exception:
        return None

def harga_terfresh():
    """Sumber paling baru menang: jurnal jantung → berburu (pemburu) → candle jam."""
    calon = []
    j = baca(f'{BASE}/dompet-jantung/jurnal.json')
    if isinstance(j, list) and j and j[-1].get('harga'):
        calon.append((j[-1]['at'], j[-1]['harga'], 'jurnal-jantung'))
    try:
        baris = [json.loads(l) for l in open('/home/z/my-project/scripts/berburu.jsonl') if l.strip()]
        for b in reversed(baris):
            h = b.get('harga') or (b.get('meta') or {}).get('harga')
            if isinstance(h, (int, float)):
                calon.append((b.get('at'), h, 'pemburu'))
                break
    except Exception:
        pass
    r = baca(f'{BASE}/riwayat_jam.json')
    if isinstance(r, dict) and r.get('data'):
        cd = r['data'][-1]
        calon.append((r.get('akhir'), cd.get('c'), 'candle-jam'))
    if not calon:
        return None, None, None
    calon.sort(key=lambda x: x[0] or '', reverse=True)
    return calon[0][1], calon[0][2], calon[0][0]

def umur_jam(at):
    try:
        return round((time.time() - time.mktime(time.strptime(at[:19], '%Y-%m-%dT%H:%M:%S'))) / 3600, 1)
    except Exception:
        return None

def penyebab_loss(posisi, pnl_pct, dom):
    """Loss tanpa penyebab = penakut. Penyebab diambil dari data nyata, bukan karangan."""
    s = []
    a = dom.get('analisis') or []
    diag_terakhir = next((x for x in reversed(a) if x.get('diagnosis')), None)
    if diag_terakhir and isinstance(diag_terakhir.get('diagnosis'), list):
        s += [d[:110] for d in diag_terakhir['diagnosis'][:2]]
    sl = posisi.get('slippageMasukPct'); ds = posisi.get('dampakSendiriPct'); fm = posisi.get('feeMasuk')
    s.append(f'biaya masuk: slippage {sl}% · dampak sendiri {ds}% · fee ${fm}' if sl is not None else 'biaya masuk belum tercatat')
    lk = baca(f'{BASE}/ujian-mandiri/luka.json') or {}
    luka = lk.get('luka') or []
    if luka:
        salah_arah = sum(1 for l in luka if (l.get('vonis') == 'SELL' and (l.get('tutup') or 0) > (l.get('harga') or 0)) or (l.get('vonis') == 'BUY' and (l.get('tutup') or 0) < (l.get('harga') or 0)))
        s.append(f'pola {len(luka)} luka historis: arah salah {salah_arah}/{len(luka)} ({round(salah_arah * 100 / len(luka))}%) — vonis melawan arah harga adalah penyebab dominan')
    if (diag_terakhir or {}).get('rezim') == 'SIDEWAYS':
        s.append('rezim SIDEWAYS: arah di pasar tanpa tren = sengat dua arah — rezim diuji dulu di ujian 100, bukan dipercaya')
    return s

def main():
    bar = {'at': now, 'koin': 'SSVUSDT'}
    h, sumber, at = harga_terfresh()
    bar['harga'] = h
    bar['sumberHarga'] = f'{sumber} (umur {umur_jam(at)} jam)' if h else 'tak tersedia'
    dom = baca(f'{BASE}/dompet.json') or {}
    posisi = dom.get('posisi') or {}
    if posisi.get('arah') and h:
        ent = posisi.get('entryVwap'); arah = posisi['arah']
        pnl_pct = round(((ent - h) / ent * 100) if arah == 'SHORT' else ((h - ent) / ent * 100), 3)
        pnl_usd = round(pnl_pct / 100 * (posisi.get('notionalAwal') or 0), 2)
        bar['posisi'] = f'{arah} {posisi.get("qty")} @ {ent} · keyakinan {posisi.get("keyakinan")}% · rezim {posisi.get("rezim")}'
        bar['pnl'] = f'{pnl_pct}% ({pnl_usd:+} USD)'
        stop = posisi.get('stop'); tgt = posisi.get('target')
        if arah == 'SHORT':
            bar['jarak'] = f'SL {round((stop - h) / h * 100, 2)}% ke atas · TP {round((h - tgt) / h * 100, 2)}% ke bawah' if stop and tgt else '—'
        bar['penyebabLoss'] = penyebab_loss(posisi, pnl_pct, dom) if pnl_pct < 0 else []
    elif posisi.get('arah'):
        bar['posisi'] = f"{posisi['arah']} @ {posisi.get('entryVwap')} — harga hidup tak terjangkau (sumber sempit), jantung dompet tetap mengawal ≤60 dtk"
    else:
        bar['posisi'] = 'slot tempur kosong — menunggu keputusan jantung'
    c = subprocess.run(['curl', '-s', '-m', '5', '-o', '/dev/null', '-w', '%{http_code}', 'http://localhost:3000/api/elsa'], capture_output=True, text=True).stdout
    hidup = sum(1 for n in ('dev.sh', 'naga.sh', 'pemburu.sh', 'penjaga.py') if subprocess.run(['pgrep', '-f', n], capture_output=True).returncode == 0)
    bar['infra'] = f'server={c} · daemon {hidup}/4 hidup'
    catat(bar)
    pot = {k: v for k, v in bar.items() if k != 'penyebabLoss'}
    if bar.get('penyebabLoss'):
        pot['PENYEBAB'] = bar['penyebabLoss']
    print(json.dumps(pot, ensure_ascii=False))

if __name__ == '__main__':
    main()
