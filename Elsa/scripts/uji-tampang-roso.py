# uji-tampang-roso.py — cek visual tab RADAR ROSO (isolated chromium, tak ganggu sesi penambang)
import sys
from playwright.sync_api import sync_playwright

URL = "http://localhost:3000"
OUT = "/tmp/render/roso"

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=["--no-sandbox"])
    pg = b.new_page(viewport={"width": 1440, "height": 2200}, device_scale_factor=1)
    pg.goto(URL, wait_until="domcontentloaded", timeout=120000)
    # tunggu tombol tab muncul (nav dirender setelah data arena siap)
    pg.wait_for_selector("button:has-text('RADAR ROSO')", timeout=120000, state="visible")
    pg.get_by_text("RADAR ROSO", exact=True).first.click(timeout=30000)
    pg.wait_for_timeout(15000)  # tunggu fetch API + render
    teks = pg.inner_text("body")
    cek = {
        "kepala_tesis": "FAKE LIQUIDATION AGENDA" in teks,
        "kartu_arus": "ARUS DOMPET BESAR" in teks,
        "kartu_panggung": "panggung multi-exchange" in teks,
        "sinyal_10": "sepuluh sinyal" in teks,
        "menunggu_menyerap": "MENYERAP LEBIH DAHULU" in teks,
        "garis_waktu": "garis waktu net arus" in teks,
        "venue_row": "bitget" in teks,
        "vonis": "vonis radar" in teks,
    }
    print("CEK:", cek)
    # screenshot penuh (full page scroll)
    pg.screenshot(path=f"{OUT}-penuh.png", full_page=True)
    # screenshot kartu arus (scroll ke posisi)
    el = pg.get_by_text("ARUS DOMPET BESAR", exact=False).first
    if el.count() > 0:
        el.scroll_into_view_if_needed()
        pg.wait_for_timeout(500)
        pg.screenshot(path=f"{OUT}-arus.png")
    b.close()
print("OK")
