#!/usr/bin/env python3
# ============================================================
# PROBE KOORDINAT TEMPUR (mandat pemilik 2026-12-27) — CDP headless:
# klik tab GRAVITAS + PETA WAKTU, ambil innerText, pastikan organ
# KOORDINAT TEMPUR tampil dengan titik nyata (bukan kosong/error).
# ============================================================
import asyncio, json, subprocess, time, urllib.request, re
import websockets

CHROME = "/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome"
PORT = 9448

async def cdp(ws, method, params=None, timeout_s=90):
    msg = {"id": next(cdp.i), "method": method, "params": params or {}}
    await ws.send(json.dumps(msg))
    while True:
        raw = await asyncio.wait_for(ws.recv(), timeout=timeout_s)
        r = json.loads(raw)
        if r.get("id") == msg["id"]:
            return r.get("result", {})
cdp.i = iter(range(1, 10**8))

async def evalx(ws, expr):
    r = await cdp(ws, "Runtime.evaluate", {"expression": expr, "returnByValue": True})
    return r.get("result", {}).get("value")

async def cek_tab(ws, label, marka, tunggu=6):
    klik = await evalx(ws, "(()=>{const b=Array.from(document.querySelectorAll('button')).find(x=>x.textContent.trim()==='%s'||x.textContent.includes('%s'));if(b){b.click();return true}return false})()" % (label, label))
    await asyncio.sleep(tunggu)
    teks = (await evalx(ws, "document.body.innerText.slice(0, 90000)")) or ""
    ada = [m for m in marka if m in teks]
    gagal_marka = [g for g in ["GRAVITAS gagal dimuat", "peta gagal dimuat", "undefined", "NaN"] if g in teks]
    return klik, ada, gagal_marka, teks

async def main():
    proc = subprocess.Popen([CHROME, "--headless=new", "--remote-debugging-port=%d" % PORT,
        "--no-sandbox", "--disable-gpu", "--user-data-dir=/tmp/chrome-elsa-koordinat",
        "--window-size=1400,2400", "about:blank"],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(5)
    try:
        req = urllib.request.Request(f"http://127.0.0.1:{PORT}/json/new?about:blank", method="PUT")
        target = json.load(urllib.request.urlopen(req))
        async with websockets.connect(target["webSocketDebuggerUrl"], max_size=30 * 10**6) as ws:
            await cdp(ws, "Page.enable"); await cdp(ws, "Runtime.enable")
            await cdp(ws, "Page.addScriptToEvaluateOnNewDocument", {"source": "try{window.sessionStorage.setItem('micaprofita-gerbang-lolos','1')}catch(e){}"})
            await cdp(ws, "Page.navigate", {"url": "http://127.0.0.1:3000/"})
            await asyncio.sleep(8)
            ok = await evalx(ws, "!!Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('GRAVITAS'))")
            if not ok:
                print("GAGAL: arena tidak hidup"); proc.kill(); return

            # ---- tab GRAVITAS ----
            klik, ada, gagal, teks = await cek_tab(ws, "GRAVITAS", ["KOORDINAT TEMPUR", "kuadran", "GARIS BIAYA PAUS", "K-JARAK", "PAUS"])
            print("GRAVITAS: klik=%s | marka=%s | masalah=%s" % (klik, ada, gagal or "tidak ada"))
            if "KOORDINAT TEMPUR" in teks:
                i = teks.find("KOORDINAT TEMPUR")
                potongan = teks[i:i+1200]
                print("--- potongan gravitas ---")
                print(potongan[:900])
                open("/tmp/probe-koordinat-gravitas.txt", "w").write(teks)

            # ---- tab PETA WAKTU ----
            klik2, ada2, gagal2, teks2 = await cek_tab(ws, "Peta Waktu", ["KOORDINAT TEMPUR", "kuadran medan", "ETA terukur"])
            print("\nPETA WAKTU: klik=%s | marka=%s | masalah=%s" % (klik2, ada2, gagal2 or "tidak ada"))
            if "KOORDINAT TEMPUR" in teks2:
                i2 = teks2.find("KOORDINAT TEMPUR")
                print("--- potongan peta ---")
                print(teks2[i2:i2+700])
                open("/tmp/probe-koordinat-peta.txt", "w").write(teks2)

            lulus = klik and "KOORDINAT TEMPUR" in teks and not gagal and klik2 and "KOORDINAT TEMPUR" in teks2 and not gagal2
            print("\nVERDIK:", "LULUS — organ koordinat tampil di dua tab" if lulus else "GAGAL")
    finally:
        proc.kill()

asyncio.run(main())
