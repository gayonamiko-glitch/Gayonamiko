#!/usr/bin/env python3
# ============================================================
# SNXX/USDT deployment — data generator.
# 1) riwayat_harian.json  <- Bybit linear SNXXUSDT kline D (full listing history)
# 2) riwayat_jam.json     <- Bybit linear SNXXUSDT kline 60 (paginated)
# 3) riwayat_btc.json     <- Bybit spot BTCUSDT kline D (iklim, refresh)
# 4) ujian/soal_set.json  <- deterministic same algorithm (SEED 20261124, MIN_WIN 70,
#    HOR 5), N = min(100, available candidates) — grows +1 soal per new daily candle
# 5) honest reset of runtime buffers (sesi, ronde, hasil, daftar, tape, dompet)
# ============================================================
import json, time, urllib.request, datetime

BYBIT = "https://api.bybit.com/v5/market"
SNXX = "SNXXUSDT"
SEED = 20261124
MIN_WIN = 70
HOR = 5
N_SOAL = 100

def get(url, tries=4):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"accept": "application/json"})
            with urllib.request.urlopen(req, timeout=25) as r:
                return json.loads(r.read().decode())
        except Exception as e:
            if i == tries - 1:
                raise
            time.sleep(1.5 * (i + 1))

def klines(category, symbol, interval, limit, end=None, start=None):
    u = f"{BYBIT}/kline?category={category}&symbol={symbol}&interval={interval}&limit={limit}"
    if end: u += f"&end={end}"
    if start: u += f"&start={start}"
    j = get(u)
    if j.get("retCode") != 0:
        raise RuntimeError(f"bybit retCode {j.get('retCode')}: {j.get('retMsg')}")
    rows = j["result"].get("list", [])
    return [{"t": int(r[0]), "o": float(r[1]), "h": float(r[2]), "l": float(r[3]), "c": float(r[4]),
             "v": float(r[5]), "qv": float(r[6]) if len(r) > 6 else 0.0} for r in rows]

def hari(t):
    return datetime.datetime.utcfromtimestamp(t / 1000).strftime("%Y-%m-%d")

def lcg(seed):
    s = seed & 0xFFFFFFFF
    while True:
        s = (s * 1664525 + 1013904223) & 0xFFFFFFFF
        yield s / 2 ** 32

print("1) SNXX daily (linear)...")
d = klines("linear", SNXX, "D", 1000)
d.sort(key=lambda c: c["t"])
print(f"   {len(d)} daily candles: {hari(d[0]['t'])} .. {hari(d[-1]['t'])}")
json.dump({"data": d}, open("/home/z/my-project/db/elsa/riwayat_harian.json", "w"), separators=(",", ":"))

print("2) SNXX hourly (linear), paginated...")
allh, end = [], int(time.time() * 1000)
for page in range(8):
    chunk = klines("linear", SNXX, "60", 1000, end=end)
    if not chunk:
        break
    allh.extend(chunk)
    oldest = min(c["t"] for c in chunk)
    if len(chunk) < 1000 or page == 7:
        break
    end = oldest - 1
allh.sort(key=lambda c: c["t"])
# dedup
seen, hh = set(), []
for c in allh:
    if c["t"] not in seen:
        seen.add(c["t"]); hh.append(c)
print(f"   {len(hh)} hourly candles: {hari(hh[0]['t'])} .. {hari(hh[-1]['t'])}")
json.dump({"at": datetime.datetime.utcnow().isoformat() + "Z", "simbol": SNXX, "interval": "60",
           "jumlah": len(hh), "awal": datetime.datetime.utcfromtimestamp(hh[0]["t"] / 1000).isoformat() + ".000Z",
           "akhir": datetime.datetime.utcfromtimestamp(hh[-1]["t"] / 1000).isoformat() + ".000Z",
           "data": hh}, open("/home/z/my-project/db/elsa/riwayat_jam.json", "w"), separators=(",", ":"))

print("3) BTC daily (spot, iklim)...")
b = klines("spot", "BTCUSDT", "D", 1000)
b.sort(key=lambda c: c["t"])
print(f"   {len(b)} candles: {hari(b[0]['t'])} .. {hari(b[-1]['t'])}")
json.dump({"data": b}, open("/home/z/my-project/db/elsa/riwayat_btc.json", "w"), separators=(",", ":"))

print("4) soal_set.json (deterministik, hukum tumbuh)...")
akhir_idx = len(d) - 2
jumlah_kandidat = akhir_idx - MIN_WIN + 1
n = min(N_SOAL, jumlah_kandidat)
rng = lcg(SEED)
dipilih = set()
step = jumlah_kandidat / n
for k in range(n):
    idx = min(akhir_idx, max(MIN_WIN, int(MIN_WIN + k * step + next(rng) * step)))
    tries = 0
    while idx in dipilih and tries < jumlah_kandidat:
        idx = akhir_idx if idx >= akhir_idx else idx + 1
        tries += 1
    dipilih.add(idx)
soal = [{"id": i + 1, "idx": idx, "hari": hari(d[idx]["t"]), "t": d[idx]["t"], "harga": d[idx]["c"]}
        for i, idx in enumerate(sorted(dipilih))]
json.dump({"seed": SEED, "nSoal": len(soal), "nCandle": len(d), "horizon": HOR, "minWin": MIN_WIN,
           "awal": hari(d[MIN_WIN]["t"]), "akhir": hari(d[akhir_idx]["t"]), "soal": soal, "tumbuhRiwayat": []},
          open("/home/z/my-project/db/elsa/ujian/soal_set.json", "w"), separators=(",", ":"))
print(f"   {len(soal)} soal (menumbuh +1/candle harian menuju 100): {soal[0]['hari']} .. {soal[-1]['hari']}")

print("5) reset runtime buffers (honest fresh start for SNXX)...")
now = datetime.datetime.utcnow().isoformat() + "Z"
json.dump([], open("/home/z/my-project/db/elsa/ujian/sesi.json", "w"))
json.dump([], open("/home/z/my-project/db/elsa/ujian/riwayat_ronde.json", "w"))
json.dump(None, open("/home/z/my-project/db/elsa/ujian/hasil_terakhir.json", "w"))
json.dump([], open("/home/z/my-project/db/elsa/ujian-mandiri/daftar.json", "w"))
json.dump({"v": 1, "cetakan": []}, open("/home/z/my-project/db/elsa/paus/tape.json", "w"))
json.dump({"saldo": 1000, "posisi": None, "totalSetoran": 1000, "topupKe": 1,
           "buku": [{"id": 1, "at": now, "jenis": "SETORAN", "arah": "—",
                     "alasan": "MODAL AWAL dompet $1000 — pasang baru untuk aset SNXX/USDT", "nominal": 1000,
                     "saldoSetelah": 1000}],
           "kurva": []}, open("/home/z/my-project/db/elsa/dompet.json", "w"), ensure_ascii=False)
print("   done.")
