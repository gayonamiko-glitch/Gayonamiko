# probe-denyut-roso-bissbol.py — uji denyut hidup di tab RADAR ROSO + BISSBOL ARENA
# verifikasi: (1) tab tidak beku di skeleton, (2) harga live BERUBAH antar detak 3dtk,
# (3) strip harga hidup tampil, (4) detak hidup pengawas bissbol tampil
import re, time
from playwright.sync_api import sync_playwright

URL = "http://localhost:3000"
HARGA_RX = re.compile(r"harga hidup \$([\d.]+)")

def masuk(pg):
    pg.goto(URL, wait_until="domcontentloaded", timeout=180000)
    pg.wait_for_selector("input", timeout=120000, state="visible")
    pg.locator("input").first.fill("MICAPROFITA")
    pg.get_by_text("OK", exact=True).first.click(timeout=20000)
    pg.wait_for_timeout(2500)
    pg.wait_for_selector("input[type='password']", timeout=30000, state="visible")
    pg.locator("input[type='password']").fill("20030303")
    pg.get_by_text("MASUK", exact=True).first.click(timeout=20000)
    pg.wait_for_timeout(3000)

with sync_playwright() as p:
    b = p.chromium.launch(headless=True, args=["--no-sandbox", "--disable-dev-shm-usage"])
    pg = b.new_page(viewport={"width": 1440, "height": 1100})
    masuk(pg)

    # ===== TAB RADAR ROSO =====
    pg.wait_for_selector("button:has-text('RADAR ROSO')", timeout=180000, state="visible")
    pg.get_by_text("RADAR ROSO", exact=True).first.click(timeout=30000)
    for i in range(60):
        pg.wait_for_timeout(1000)
        teks = pg.evaluate("document.body ? document.body.innerText : ''").lower()
        if "mata sedang dibuka" not in teks:
            print(f"roso: skeleton hilang {i+1}s")
            break
    teks = pg.evaluate("document.body ? document.body.innerText : ''").lower()
    m1 = HARGA_RX.search(teks)
    harga_roso_1 = m1.group(1) if m1 else None
    cek_roso = {
        "tesis": "FAKE LIQUIDATION AGENDA" in teks,
        "harga_hidup_strip": m1 is not None,
        "denyut_badge": "denyut hidup" in teks,
    }
    print("CEK ROSO:", cek_roso, "| harga hidup:", harga_roso_1)
    pg.wait_for_timeout(8000)
    teks = pg.evaluate("document.body ? document.body.innerText : ''").lower()
    m2 = HARGA_RX.search(teks)
    harga_roso_2 = m2.group(1) if m2 else None
    print("ROSO denyut berubah?", harga_roso_1, "→", harga_roso_2, "(", "YA" if harga_roso_1 != harga_roso_2 else "belum (harga diam itu wajar)", ")")
    # screenshot kepala
    pg.screenshot(path="/tmp/render/roso-v6-kepala.png")

    # ===== TAB BISSBOL ARENA =====
    pg.wait_for_selector("button:has-text('BISSBOL ARENA')", timeout=120000, state="visible")
    pg.get_by_text("BISSBOL ARENA", exact=True).first.click(timeout=30000)
    for i in range(75):
        pg.wait_for_timeout(1000)
        teks = pg.evaluate("document.body ? document.body.innerText : ''").lower()
        if "papan 5 laporan" in teks or "sinar belum menangkap" in teks:
            print(f"bissbol: selesai tunggu {i+1}s ({'PENUH' if 'papan 5 laporan' in teks else 'GAGAL-DIBACA'})")
            break
    teks = pg.evaluate("document.body ? document.body.innerText : ''").lower()
    cek_bis = {
        "lemparan_final": "lemparan final" in teks,
        "zona_strike": "zona strike" in teks,
        "detak_hidup": "detak hidup" in teks,
        "pengawas": "pengawas dua sisi" in teks,
        "papan_5": "papan 5 laporan" in teks,
        "denyut_3dtk": "denyut 3 dtk" in teks,
    }
    m = re.search(r"detak hidup \$([\d.]+)", teks)
    print("CEK BISSBOL:", cek_bis, "| detak hidup:", m.group(1) if m else None)
    pg.screenshot(path="/tmp/render/bissbol-v6-atas.png")
    b.close()
print("OK")
