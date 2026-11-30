#!/usr/bin/env python3
# NADI PASAR — denyut tiap 60 DETIK (futaka-4: "harus ada yang setiap menit memantau pasar")
# Fokus mutlak: SNXX/USDT (koinmu) — tidak melirik koin lain.
# Tugas tiap detak: harga/rezim/dompet -> ingatan pasar; loss baru -> sebabnya dibedah;
# server tak merespons -> ditandai (watchdog 5-menit yang membangkitkan).
import json, urllib.request, datetime, time, os

BASE = "/home/z/my-project"
LOG = BASE + "/.zscripts/pasar-belajar.log"
PIDF = BASE + "/.zscripts/nadi-pasar.pid"
BUKU_STAMP = BASE + "/.zscripts/nadi-buku-terakhir.txt"

open(PIDF, "w").write(str(os.getpid()))

def baca_json(path):
    try:
        return json.load(open(path))
    except Exception:
        return {}

last_buku = 0
try:
    last_buku = int(open(BUKU_STAMP).read().strip())
except Exception:
    pass

while True:
    ts = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    try:
        with urllib.request.urlopen("http://localhost:3000/api/elsa", timeout=10) as r:
            d = json.load(r)
        m = d.get("meta", {})
        rez = m.get("rezim")
        rez = rez.get("rezim", "?") if isinstance(rez, dict) else rez
        harga = m.get("harga", "?")
        ubah = m.get("perubahan24j", "?")
        p = None
        try:
            p = float(str(harga).replace(",", ""))
        except Exception:
            pass
        dom = baca_json(BASE + "/db/elsa/dompet.json")
        sal = dom.get("saldo", "?")
        delta = ""
        try:
            for l in reversed(open(LOG).read().splitlines()):
                if " harga=" in l:
                    prev = float(l.split(" harga=")[1].split(" ")[0])
                    if p and prev > 0:
                        delta = " delta=%+.2f%%" % ((p - prev) / prev * 100)
                    break
        except Exception:
            pass
        ekstra = ""
        buku = dom.get("buku") or []
        if buku:
            bid = buku[-1].get("id", 0)
            if isinstance(bid, int) and bid > last_buku:
                e = buku[-1]
                diag = e.get("diagnosis") or e.get("alasan") or ""
                if isinstance(diag, list):
                    diag = "; ".join(str(x) for x in diag[:2])
                ekstra = " | KEJADIAN_BARU id=%s jenis=%s arah=%s sebab=%s" % (
                    bid, e.get("jenis", "?"), e.get("arah", "-"), str(diag)[:180])
                last_buku = bid
                open(BUKU_STAMP, "w").write(str(bid))
        row = "%s(minut) | harga=%s | ubah24j=%s | rezim=%s | dompet=%s%s%s\n" % (
            ts, harga, ubah, rez if rez else "?", sal, delta, ekstra)
    except Exception as e:
        row = "%s(minut) | SERVER TAK TERBACA (%s) — ditandai; watchdog 5-menit yang membangkitkan\n" % (ts, str(e)[:60])
    try:
        open(LOG, "a").write(row)
    except Exception:
        pass
    time.sleep(60)
