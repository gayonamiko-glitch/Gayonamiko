#!/usr/bin/env python3
# MARKET PULSE — penggali pasar per siklus: harga real, P&L, penyebab
# gerak/loss, arah tekanan. FOKUS SATU KOIN: MANTRAUSDT — hukum fokus.
# Data = payload asli otak (bukan sumber luar) supaya studi dan keputusan
# selalu dari buku yang sama. Bukti: .zscripts/market-pulse.log
import json, time, os, urllib.request

URL = "http://localhost:3000/api/mantra"
STATE = "/home/z/my-project/.zscripts/market-pulse-state.json"
LOG = "/home/z/my-project/.zscripts/market-pulse.log"


def ambil():
    with urllib.request.urlopen(URL, timeout=25) as r:
        return json.load(r)


def main():
    t = time.strftime("%F %T")
    try:
        d = ambil()
    except Exception as e:
        with open(LOG, "a") as f:
            f.write(f"[{t}] pulse: server tak terjangkau ({e}) — watchdog yang membangunkan\n")
        return
    m = d.get("meta") or {}
    dom = d.get("dompet") or {}
    price = m.get("harga")
    chg = m.get("perubahan24j")
    ek = dom.get("ekuitas")
    pnl = dom.get("pnlBersihPct")
    pos = dom.get("posisi")
    posisi = pos.get("arah") if isinstance(pos, dict) else pos
    sel = d.get("pilihan") or {}

    prev = {}
    if os.path.exists(STATE):
        try:
            prev = json.load(open(STATE))
        except Exception:
            prev = {}

    delta = None
    gap = None
    if isinstance(price, (int, float)) and isinstance(prev.get("harga"), (int, float)):
        delta = round(price - prev["harga"], 8)
        gap = max(0, int(time.time() - prev.get("ts", time.time())))

    # penalaran sebab: arah tick vs arah posisi → untung terukur atau tekanan/loss
    sebab = "tick-pertama"
    if delta is not None and posisi in ("LONG", "SHORT"):
        untung = (delta > 0) if posisi == "LONG" else (delta < 0)
        sebab = f"tick {'+' if delta >= 0 else ''}{delta} vs posisi {posisi} → {'untung-terukur' if untung else 'tekanan/loss'} (gap {gap}s)"

    json.dump({"ts": time.time(), "harga": price, "ekuitas": ek, "pnl": pnl, "posisi": posisi}, open(STATE, "w"))
    with open(LOG, "a") as f:
        f.write(
            f"[{t}] pulse: harga=${price} delta={delta} chg24j={chg}% "
            f"ekuitas=${ek} pnl={pnl}% posisi={posisi} vonis={sel.get('arah')} {sel.get('keyakinan')}% | {sebab}\n"
        )


if __name__ == "__main__":
    main()
