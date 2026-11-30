#!/usr/bin/env python3
# Screenshot tab Arena (V302) untuk verifikasi visual
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': 1360, 'height': 900})
    pg.goto('http://localhost:3000/', wait_until='domcontentloaded', timeout=90000)
    pg.wait_for_timeout(9000)
    for label in ['Arena Hari Ini']:
        try:
            el = pg.locator(f'button:has-text("{label}")').first
            if el.count():
                el.click()
                pg.wait_for_timeout(4000)
        except Exception as e:
            print('klik gagal:', e)
    pg.screenshot(path='/tmp/shots/arena_v302.png')
    b.close()
print('selesai')
