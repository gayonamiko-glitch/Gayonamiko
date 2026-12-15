#!/usr/bin/env python3
# ============================================================
# VERIFIKASI VISUAL PETA PARABOLIK — driver CDP minimal milik sendiri
# (tidak menyentuh browser sadap: chromium terpisah, profil terpisah)
#  1. buka http://127.0.0.1:3000/ → tunggu arena hidup
#  2. klik tab "Peta Parabolik" via Runtime.evaluate (temukan tombol dgn teks)
#  3. tunggu kartu NADI HIDUP + peta jalur masuk + audit formula terbaca
#  4. tangkap 3 layar: atas (leg+jalur), tengah (audit formula), bawah (tangga)
# ============================================================
import asyncio, base64, json, subprocess, time, urllib.request
import websockets

CHROME = "/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome"
PORT = 9444
OUT = "/tmp/render"

async def cdp(ws, method, params=None, sid=None):
    msg = {"id": next(cdp.i), "method": method, "params": params or {}}
    if sid: msg["sessionId"] = sid
    await ws.send(json.dumps(msg))
    while True:
        raw = json.loads(await ws.recv())
        if raw.get("id") == msg["id"]:
            return raw.get("result", {})
cdp.i = iter(range(1, 10**9))

async def wait_eval(ws, sid, expr, timeout_s=60, interval=1.0):
    akhir = time.time() + timeout_s
    while time.time() < akhir:
        r = await cdp(ws, "Runtime.evaluate", {"expression": expr, "returnByValue": True}, sid)
        if r.get("result", {}).get("value"):
            return True
        await asyncio.sleep(interval)
    return False

async def shot(ws, sid, nama):
    r = await cdp(ws, "Page.captureScreenshot", {"format": "jpeg", "quality": 55}, sid)
    open(f"{OUT}/{nama}.jpg", "wb").write(base64.b64decode(r["data"]))
    print("tangkap:", nama)

async def main():
    proc = subprocess.Popen([CHROME, "--headless=new", "--remote-debugging-port=%d" % PORT,
        "--no-sandbox", "--disable-gpu", "--user-data-dir=/tmp/chrome-elsa-v2",
        "--window-size=1400,2300", "--hide-scrollbars", "about:blank"],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(4)
    req = urllib.request.Request(f"http://127.0.0.1:{PORT}/json/new?http://127.0.0.1:3000/", method="PUT")
    target = json.load(urllib.request.urlopen(req))
    ws_url = target["webSocketDebuggerUrl"]
    async with websockets.connect(ws_url, max_size=30 * 10**6) as ws:
        await cdp(ws, "Page.enable")
        await cdp(ws, "Runtime.enable")
        await cdp(ws, "Emulation.setDeviceMetricsOverride", {"width": 1400, "height": 2300, "deviceScaleFactor": 1, "mobile": False})
        # 0. lolos gerbang: sesi sessionStorage disiapkan SEBELUM dokumen baru
        await cdp(ws, "Page.addScriptToEvaluateOnNewDocument", {"source": "try{window.sessionStorage.setItem('micaprofita-gerbang-lolos','1')}catch(e){}"})
        await cdp(ws, "Page.navigate", {"url": "http://127.0.0.1:3000/"})
        # 1. tunggu arena hidup (tombol tab muncul)
        ok = await wait_eval(ws, None,
            "!!Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Peta Parabolik'))", 120)
        print("arena hidup:", ok)
        if not ok:
            print("GAGAL: arena tidak hidup"); proc.kill(); return
        # 2. klik tab
        await cdp(ws, "Runtime.evaluate", {"expression":
            "Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Peta Parabolik')).click()"}, None)
        # 3. tunggu kartu baru — NADI HIDUP + audit formula
        ok = await wait_eval(ws, None,
            "document.body.textContent.includes('NADI HIDUP') && document.body.textContent.includes('audit formula') && document.body.textContent.includes('peta jalur masuk')", 90)
        print("kartu parabolik hidup (nadi+audit+jalur):", ok)
        await asyncio.sleep(2)
        # 4. tangkap 3 bagian
        await shot(ws, None, "praduga-atas")
        await cdp(ws, "Runtime.evaluate", {"expression":
            "(()=>{const el=Array.from(document.querySelectorAll('h4')).find(h=>h.textContent.includes('peta jalur masuk'));if(el)el.scrollIntoView({block:'start'});})()"}, None)
        await asyncio.sleep(1)
        await shot(ws, None, "praduga-jalur")
        await cdp(ws, "Runtime.evaluate", {"expression":
            "(()=>{const el=Array.from(document.querySelectorAll('h4')).find(h=>h.textContent.includes('audit formula'));if(el)el.scrollIntoView({block:'start'});})()"}, None)
        await asyncio.sleep(1)
        await shot(ws, None, "praduga-audit")
        # 5. periksa angka beku: NADI umur & harga di layar
        r = await cdp(ws, "Runtime.evaluate", {"expression":
            "(()=>{const t=document.body.textContent;const m=t.match(/NADI HIDUP \\u00b7 umur data (\\d+) dtk/);const harga=t.match(/ubah 24 jam ([+-][\\d.]+%|\\u2014)/);return JSON.stringify({umur:m?m[1]:null,ubah:harga?harga[1]:null,punyaJalur:t.includes('KuCoin'),punyaUpbit:t.includes('Upbit'),punyaUSDC:t.includes('ELSA/USDC'),punyaAuditF1:t.includes('F1 \\u00b7 deteksi leg'),punyaF7:t.includes('F7')})})()", "returnByValue": True}, None)
        print("konten:", r.get("result", {}).get("value"))
        proc.kill()
asyncio.run(main())
