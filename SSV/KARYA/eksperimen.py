#!/usr/bin/env python3
# EKSPERIMEN — penempaan strategi DI DALAM OTAK, bukan di GitHub.
# 4 kandidat formula × 23.993 candle jam SSVUSDT (data nyata di disk),
# biaya realistis (fee+slippage), verdict LAHIR/MATI hanya dari angka.
# Takut rugi pada simulasi = bodoh: justru rugilah di sini supaya tahu.
import json, time, os, statistics

BASE = '/home/z/my-project/megasountpolia/db/elsa'
OUT = '/home/z/my-project/scripts/formula-eksperimen.jsonl'
PENGETAHUAN = '/home/z/my-project/scripts/pengetahuan.jsonl'
FEE = 0.001 + 0.0005  # 0.1% fee + 0.05% slippage per sisi (sengaja keras)

def atr(d, i, n=14):
    lo = max(0, i - n)
    trs = []
    for j in range(lo + 1, i + 1):
        tr = max(d[j]['h'] - d[j]['l'], abs(d[j]['h'] - d[j - 1]['c']), abs(d[j]['l'] - d[j - 1]['c']))
        trs.append(tr)
    return sum(trs) / len(trs) if trs else 0

def sma(vals, i, n):
    if i + 1 < n:
        return None
    return sum(vals[i - n + 1:i + 1]) / n

def jalankan(nama, sinyal):
    """sinyal(i) -> +1 long, -1 short, 0 flat. Posisi dipegang sampai sinyal berubah.
    PnL per trade dikurangi biaya 2×FEE. Semua dari candle nyata."""
    d = sinyal['data']; pos = 0; masuk = 0.0; trades = []; pnl = 0.0
    for i in range(len(d)):
        s = sinyal['fn'](d, i)
        if s != pos:
            if pos != 0:
                keluar = d[i]['c']
                r = ((keluar - masuk) / masuk if pos == 1 else (masuk - keluar) / masuk) - 2 * FEE
                pnl += r; trades.append(r)
            pos = s
            masuk = d[i]['c']
    win = sum(1 for t in trades if t > 0)
    # max drawdown dari kurva equity kumulatif
    eq = 0.0; puncak = 0.0; dd = 0.0
    for t in trades:
        eq += t; puncak = max(puncak, eq); dd = max(dd, puncak - eq)
    hasil = {
        'nama': nama, 'trades': len(trades),
        'winrate': round(100 * win / len(trades), 1) if trades else 0,
        'totalPnlPct': round(100 * pnl, 2),
        'avgTradePct': round(100 * sum(trades) / len(trades), 3) if trades else 0,
        'maxDD': round(100 * dd, 2),
    }
    hasil['vonis'] = 'LAHIR' if (hasil['totalPnlPct'] > 0 and hasil['trades'] >= 30) else 'MATI'
    return hasil

def main():
    d = json.load(open(f'{BASE}/riwayat_jam.json'))['data']
    c = [x['c'] for x in d]; v = [x['v'] for x in d]
    atrs = [atr(d, i) for i in range(len(d))]
    vs20 = [sma(v, i, 20) for i in range(len(d))]
    cs20 = [sma(c, i, 20) for i in range(len(d))]
    hh24 = [max(x['h'] for x in d[max(0, i - 24):i]) if i >= 24 else None for i in range(len(d))]
    ll24 = [min(x['l'] for x in d[max(0, i - 24):i]) if i >= 24 else None for i in range(len(d))]

    def momen(dd_, i):
        if i < 4 or vs20[i] is None: return 0
        if c[i] > c[i - 3] and v[i] > 1.2 * vs20[i]: return 1
        if c[i] < c[i - 3] and v[i] > 1.2 * vs20[i]: return -1
        return 0
    def reversal(dd_, i):
        if cs20[i] is None or atrs[i] == 0: return 0
        if c[i] < cs20[i] - 2 * atrs[i]: return 1
        if c[i] > cs20[i] + 2 * atrs[i]: return -1
        return 0
    def breakout(dd_, i):
        if hh24[i] is None: return 0
        if c[i] > hh24[i]: return 1
        if c[i] < ll24[i]: return -1
        return 0
    def surge(dd_, i):
        if vs20[i] is None: return 0
        if v[i] > 3 * vs20[i]: return 1 if c[i] > d[i]['o'] else -1
        return 0

    hasil = [jalankan(n, {'fn': f, 'data': d}) for n, f in
             (('MOMEN-3H', momen), ('REVERSAL-ATR', reversal), ('BREAKOUT-24H', breakout), ('VOLUME-SURGE', surge))]

    # ITERASI-2: biji dari penempaan perdana — REVERSAL-ATR winrate tertinggi (arah benar,
    # exit salah). Tempa 3 varian manajemen exit: TP/SL asimetri, swing ke mean, maks-umur.
    def jalankan_manajemen(nama, tp_mult, sl_mult, maks_umur=96):
        pos = 0; masuk = 0.0; tgt = stp = 0.0; umur = 0; trades = []; pnl = 0.0
        for i in range(len(d)):
            if pos == 0:
                if cs20[i] is None or atrs[i] == 0: continue
                if c[i] < cs20[i] - 2 * atrs[i]:
                    pos = 1; masuk = c[i]; tgt = masuk + tp_mult * atrs[i]; stp = masuk - sl_mult * atrs[i]; umur = 0
                elif c[i] > cs20[i] + 2 * atrs[i]:
                    pos = -1; masuk = c[i]; tgt = masuk - tp_mult * atrs[i]; stp = masuk + sl_mult * atrs[i]; umur = 0
            else:
                umur += 1
                keluar = None
                if pos == 1:
                    if d[i]['l'] <= stp: keluar = stp          # stop dicek dulu — konservatif
                    elif tp_mult and d[i]['h'] >= tgt: keluar = tgt
                else:
                    if d[i]['h'] >= stp: keluar = stp
                    elif tp_mult and d[i]['l'] >= tgt: keluar = tgt
                if keluar is None and (umur >= maks_umur or (tp_mult == 0 and ((pos == 1 and c[i] >= cs20[i]) or (pos == -1 and c[i] <= cs20[i])))):
                    keluar = d[i]['c']
                if keluar is not None:
                    r = ((keluar - masuk) / masuk if pos == 1 else (masuk - keluar) / masuk) - 2 * FEE
                    pnl += r; trades.append(r); pos = 0
        win = sum(1 for t in trades if t > 0)
        eq = puncak = dd = 0.0
        for t in trades:
            eq += t; puncak = max(puncak, eq); dd = max(dd, puncak - eq)
        h2 = {'nama': nama, 'trades': len(trades),
              'winrate': round(100 * win / len(trades), 1) if trades else 0,
              'totalPnlPct': round(100 * pnl, 2),
              'avgTradePct': round(100 * sum(trades) / len(trades), 3) if trades else 0,
              'maxDD': round(100 * dd, 2)}
        h2['vonis'] = 'LAHIR' if (h2['totalPnlPct'] > 0 and h2['trades'] >= 30) else 'MATI'
        return h2

    hasil += [
        jalankan_manajemen('REV-ATR-ASIMETRI', 1.5, 2.5),   # TP 1.5 ATR, SL 2.5 ATR
        jalankan_manajemen('REV-ATR-SWING', 0, 2.5),         # tanpa TP — tahan sampai harga kembali ke SMA20
        jalankan_manajemen('REV-ATR-90-48', 2.0, 2.0, 48),   # TP=SL 2 ATR, umur maks 48 bar
    ]
    lahir = [h for h in hasil if h['vonis'] == 'LAHIR']
    terbaik = max(lahir, key=lambda h: h['totalPnlPct']) if lahir else max(hasil, key=lambda h: h['winrate'])
    # data candle belum bertambah + kandidat sama → hasil pasti kembar, jangan busukkan log
    try:
        terakhir = json.loads(open(OUT).read().strip().splitlines()[-1])
        if terakhir.get('candle') == len(d) and terakhir.get('terbaik') == terbaik['nama'] and len(terakhir.get('hasil', [])) == len(hasil):
            print('EKSPERIMEN: data tetap (candle', len(d), ') — tanpa duplikat, siklus berikutnya menggali lagi')
            return
    except Exception:
        pass
    bar = {'ts': time.strftime('%F %T'), 'candle': len(d), 'hasil': hasil,
           'terbaik': terbaik['nama'], 'nLahir': len(lahir)}
    with open(OUT, 'a') as f:
        f.write(json.dumps(bar, ensure_ascii=False) + '\n')
    biji = max(hasil, key=lambda h: h['winrate'])
    # insight jujur ke pengetahuan otak: biji (winrate tertinggi) + vonis + angka
    with open(PENGETAHUAN, 'a') as f:
        f.write(json.dumps({'ts': bar['ts'], 'jenis': 'formula-kandidat',
                            'isi': f"penempaan {len(d)} candle: {len(hasil)} kandidat, {len(lahir)} LAHIR; biji {biji['nama']} winrate {biji['winrate']}% net {biji['totalPnlPct']}% — {'arah benar, manajemen exit yang menentukan hidup-mati' if biji['winrate'] > 50 and biji['totalPnlPct'] <= 0 else 'angka bicara'}",
                            'nama': terbaik['nama'], 'nLahir': len(lahir),
                            **{k: terbaik[k] for k in ('trades', 'winrate', 'totalPnlPct', 'vonis')}}, ensure_ascii=False) + '\n')
    print('EKSPERIMEN', json.dumps(hasil, ensure_ascii=False))

if __name__ == '__main__':
    main()
