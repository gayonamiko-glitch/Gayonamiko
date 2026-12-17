#!/usr/bin/env python3
# PROBE TAB MOSSAD v4 — klik tab MOSSAD, ambil innerText + screenshot
import asyncio, json, os
import websockets

CHROME = "/home/z/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome"
PORT = 9449
OUT = "/tmp/probe-mossad"
os.makedirs(OUT, exist_ok=True)

i = iter(range(1, 10000))
async def cdp(ws, method, params=None, timeout_s=60):
    msg = {"id": next(i), "method": method, "params": params or {}}
    await ws.send(json.dumps(msg))
    while True:
        raw = await asyncio.wait_for(ws.recv(), timeout=timeout_s)
        r = json.loads(raw)
        if r.get("id") == msg["id"]:
            return r

async def main():
    async with websockets.connect(f"ws://127.0.0.1:{PORT}") as ws:
        await cdp(ws, "Page.enable")
        await cdp(ws, "Runtime.enable")
        await cdp(ws, "Page.navigate", {"url": "http://localhost:3000/"})
        await asyncio.sleep(14)
        # klik tab MOSSAD
        r = await cdp(ws, "Runtime.evaluate", {"expression": """
(() => {
  const btns = [...document.querySelectorAll('button')];
  const b = btns.find(x => x.textContent.trim().includes('MOSSAD'));
  if (b) { b.click(); return 'KLIK: ' + b.textContent.trim(); }
  return 'TOMBOL TAK DITEMUAN';
})()""", "returnByValue": True})
        print(r["result"]["result"].get("value"))
        await asyncio.sleep(7)
        r2 = await cdp(ws, "Runtime.evaluate", {"expression": "document.body.innerText.length", "returnByValue": True})
        print("innerText:", r2["result"]["result"].get("value"))
        r3 = await cdp(ws, "Runtime.evaluate", {"expression": """
(() => {
  const t = document.body.innerText;
  const cek = {
    v4_header: t.includes('MOSSAD v4 AGENT-SEJAJAR'),
    opres: t.includes('OPRES'),
    lintas_venue: t.includes('MATA LINTAS VENUE'),
    dompet_budak: t.includes('LEDGER DOMPET BUDAK ON-CHAIN'),
    teri: t.includes('TERI = BUDAK'),
    mata_intelijen: t.includes('MATA INTELIJEN'),
    whale_budak: t.includes('LEDGER WHALE'),
    pengendali: t.includes('PENGENDALI VONIS'),
  };
  const err = t.includes('Application error') || t.includes('Unhandled Runtime Error');
  return JSON.stringify({cek, err});
})()""", "returnByValue": True})
        print("MARKER:", r3["result"]["result"].get("value"))
        shot = await cdp(ws, "Page.captureScreenshot", {"format": "jpeg", "quality": 55})
        open(f"{OUT}/mossad-v4.jpg", "wb").write(__import__("base64").b64decode(shot["result"]["data"]))
        print("screenshot:", f"{OUT}/mossad-v4.jpg")

asyncio.run(main())
