#!/usr/bin/env python3
# PENEMPAA — menempa strategi dari data nyata tiap 15 menit (futaka-5)
# "GitHub hanyalah gudang... Semua aktivitas sesungguhnya — upgrade, perombakan,
#  penguatan wawasan, penempaan keahlian — terjadi di dalam otak server-mu."
# Masukan: ingatan nadi (.zscripts/pasar-belajar.log) + buku dompet nyata.
# Keluaran: db/elsa/penempaan/rancangan.json (formula/strategi yang dilahirkan).
import json, time, os, datetime

BASE = "/home/z/my-project"
PLOG = BASE + "/.zscripts/pasar-belajar.log"
DOM = BASE + "/db/elsa/dompet.json"
OUT_DIR = BASE + "/db/elsa/penempaan"
OUT = OUT_DIR + "/rancangan.json"
PLOGOUT = BASE + "/.zscripts/penempaa.log"
PIDF = BASE + "/.zscripts/penempaa.pid"
os.makedirs(OUT_DIR, exist_ok=True)
open(PIDF, "w").write(str(os.getpid()))

def baca_json(p):
    try:
        return json.load(open(p))
    except Exception:
        return {}

def harga_f(x):
    try:
        return float(str(x).replace(",", ""))
    except Exception:
        return None

while True:
    ts = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    temuan = {"waktu": ts, "kesimpulan": [], "rancangan": []}
    try:
        lines = [l for l in open(PLOG).read().splitlines() if " harga=" in l][-240:]
        harga = [harga_f(l.split(" harga=")[1].split(" ")[0]) for l in lines]
        harga = [h for h in harga if h]
        rezim = {}
        for l in lines:
            if " rezim=" in l:
                r = l.split(" rezim=")[1].split(" |")[0].strip()
                rezim[r] = rezim.get(r, 0) + 1
        dd = None
        puncak = None
        if harga:
            hi, lo = max(harga), min(harga)
            if lo:
                temuan["kesimpulan"].append("rentang %d detak: %.3f-%.3f (amplitudo %.1f%%)" % (len(harga), lo, hi, (hi - lo) / lo * 100))
            if len(harga) >= 2 and harga[0]:
                temuan["kesimpulan"].append("arah periode: %+.2f%%" % ((harga[-1] - harga[0]) / harga[0] * 100))
        top = sorted(rezim.items(), key=lambda kv: -kv[1])[:2]
        if top:
            temuan["kesimpulan"].append("rezim dominan: " + ", ".join("%s(%d)" % (k, v) for k, v in top))
        dom = baca_json(DOM)
        kurva = dom.get("kurva") or []
        eq = [k.get("ekuitas") for k in kurva if isinstance(k.get("ekuitas"), (int, float))]
        if eq:
            puncak = max(eq)
            kini = eq[-1]
            dd = (kini - puncak) / puncak * 100 if puncak else None
            if dd is not None:
                temuan["kesimpulan"].append("ekuitas %.2f dari puncak %.2f (drawdown %.1f%%)" % (kini, puncak, dd))
        sebab = {}
        for e in (dom.get("buku") or []):
            d = e.get("diagnosis") or e.get("alasan") or ""
            if isinstance(d, list):
                d = " ".join(str(x) for x in d)
            d = str(d).strip()
            if d:
                kunci = d[:90]
                sebab[kunci] = sebab.get(kunci, 0) + 1
        if sebab:
            top2 = sorted(sebab.items(), key=lambda kv: -kv[1])[:2]
            temuan["kesimpulan"].append("sebab dominan: " + "; ".join("%s (x%d)" % (k[:70], v) for k, v in top2))
        # --- melahirkan formula dari bukti ---
        if top and top[0][1] >= max(2, int(len(lines) * 0.5)) and "JATUH" in top[0][0].upper():
            temuan["rancangan"].append("FORMULA-JATUH-TAHAN: rezim JATUH dominan — naikkan ambang keyakinan masuk LONG 15 poin, perkecil ukuran posisi 25%; bertahan dulu, memburu belakangan.")
        if dd is not None and dd <= -5 and puncak:
            temuan["rancangan"].append("FORMULA-TALI-PIING: drawdown %.1f%% — tarik stop satu ATR lebih ketat dan kurangi frekuensi entry sampai ekuitas pulih." % dd)
        if any("stop" in k.lower() for k in sebab):
            temuan["rancangan"].append("FORMULA-STOP-DULUAN: stop dihajar duluan — uji entry lebih dalam (di bawah jangkauan ATR) atau stop-waktu; jangan stop kaku yang mudah diintip.")
        if harga and len(harga) >= 60:
            amplitudo = (max(harga[-60:]) - min(harga[-60:])) / min(harga[-60:]) * 100 if min(harga[-60:]) else 0
            if amplitudo >= 3:
                temuan["rancangan"].append("FORMULA-SAPU-AMPLITUDO: amplitudo 1 jam %.1f%% — jam rahang aktif; perbesar target menjalar ikut velocity, jangan kaku." % amplitudo)
        if not temuan["rancangan"]:
            temuan["rancangan"].append("TIDAK ADA FORMULA BARU SAAT INI — data belum menuntut; lanjut mengamati, jangan berdiam.")
    except Exception as e:
        temuan["kesimpulan"].append("penempaan terganggu: %s" % str(e)[:80])
    try:
        data = baca_json(OUT)
        if not isinstance(data, dict):
            data = {}
        riwayat = data.get("riwayat") or []
        riwayat.append(temuan)
        data = {"diperbarui": ts, "riwayat": riwayat[-20:]}
        json.dump(data, open(OUT, "w"), indent=1, ensure_ascii=False)
        open(PLOGOUT, "a").write("%s | %s | rancangan:%d\n" % (ts, "; ".join(temuan["kesimpulan"][-2:])[:220], len(temuan["rancangan"])))
    except Exception:
        pass
    time.sleep(900)
