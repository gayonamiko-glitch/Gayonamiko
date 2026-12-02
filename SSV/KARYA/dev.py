#!/usr/bin/env python3
# FUTAKA-3 — DEV: roda pengembangan mandiri (belajar -> terapkan -> cari celah).
# Dipanggil dev.sh tiap siklus. Tidak ada fase menunggu: selesai satu langkah, berikutnya.
import json, time, os, urllib.request, urllib.error, datetime, statistics

SCRIPTS = '/home/z/my-project/scripts'
JURNAL = f'{SCRIPTS}/berburu.jsonl'
PENGETAHUAN = f'{SCRIPTS}/pengetahuan.jsonl'
STATUS = f'{SCRIPTS}/dev_status.jsonl'

def now():
    return datetime.datetime.now().strftime('%F %T')

def tulis(path, obj):
    with open(path, 'a', encoding='utf-8') as f:
        f.write(json.dumps(obj, ensure_ascii=False) + '\n')

def http(url, timeout=40):
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'dev-ssv/1'})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return json.loads(r.read().decode())
        except urllib.error.HTTPError as e:
            if e.code in (409, 429):
                ra = e.headers.get('Retry-After') or ''
                time.sleep(float(ra) if str(ra).replace('.', '', 1).isdigit() else 2 ** attempt)
                continue
            return None
        except Exception:
            time.sleep(min(2 ** attempt, 30))
    return None

def belajar():
    """Mandat 6 futaka-2: tiap interaksi dicatat, sukses diperkuat, pola jadi pengetahuan."""
    if not os.path.exists(JURNAL):
        tulis(PENGETAHUAN, {'ts': now(), 'jenis': 'pembelajaran', 'isi': 'jurnal berburu belum ada — pemburu akan mengisinya'})
        return
    baris = [json.loads(l) for l in open(JURNAL, encoding='utf-8') if l.strip()][-50:]
    harga = [b.get('harga') or (b.get('meta') or {}).get('harga') if isinstance(b.get('meta'), dict) else b.get('meta.harga') for b in baris]
    harga = [h for h in harga if isinstance(h, (int, float))]
    les = {'ts': now(), 'jenis': 'pembelajaran'}
    if len(harga) >= 2:
        delta = harga[-1] - harga[0]
        les['isi'] = f'nilai {len(harga)} titik harga: awal {harga[0]} akhir {harga[-1]} delta {delta:+.3f} ({delta / harga[0] * 100:+.2f}%)'
        les['arahTren'] = 'NAIK' if delta > 0 else 'TURUN' if delta < 0 else 'Datar'
        les['volatilitas'] = round(statistics.pstdev(harga), 4) if len(harga) > 2 else 0
    else:
        les = belajar_lokal(les)
    tulis(PENGETAHUAN, les)
    return les

def belajar_lokal(les):
    """Vena lokal: jaringan sempit bukan izin buta — gali gudang nyata db/elsa.
    Tidak ada "siklus berikutnya" kosong: yang tak bisa diambil dari luar diambil dari dalam."""
    temuan = {}
    try:
        d = json.load(open('/home/z/my-project/megasountpolia/db/elsa/ujian-mandiri/daftar.json'))
        salah = sum(1 for e in d if not e.get('benar'))
        temuan['ujianMandiri'] = f'{len(d)} soal · {100 - round(salah * 100 / max(len(d), 1))}% benar'
    except Exception:
        pass
    try:
        k = json.load(open('/home/z/my-project/megasountpolia/db/elsa/kl.json'))
        h = k.get('hist') or k.get('kl') or []
        temuan['kl'] = f'{len(h)} keputusan teradili'
    except Exception:
        pass
    try:
        f = json.load(open('/home/z/my-project/megasountpolia/db/elsa/formula.json'))
        vals = list(f.values()) if isinstance(f, dict) else []
        aktif = sum(1 for v in vals if isinstance(v, dict) and v.get('status') == 'AKTIF')
        temuan['formula'] = f'{aktif} AKTIF dari {len(vals)}'
    except Exception:
        pass
    try:
        b = json.load(open('/home/z/my-project/megasountpolia/db/elsa/guru/berita.json'))
        n = len(b) if isinstance(b, list) else len(b.get('berita', []))
        temuan['guruBerita'] = f'{n} berita'
    except Exception:
        pass
    if temuan:
        les['isi'] = 'vena lokal: ' + ' · '.join(f'{k2}={v2}' for k2, v2 in temuan.items())
        les['sumber'] = 'lokal'
        les['arahTren'] = 'LOKAL'
    else:
        les['isi'] = 'jaringan sempit + gudang lokal belum terbentuk — siklus berikutnya menggali lagi'
    return les

def terapkan():
    """Terapkan = verifikasi hidup + hukum; temuan jadi antrian perbaikan, bukan diam."""
    temuan = {'ts': now(), 'jenis': 'penerapan', 'kunci': 0, 'hukumTJT': False, 'api': {}}
    elsa = http('http://localhost:3000/api/elsa')
    if elsa is None:
        # bukan semua kegagalan sama: bedakan otak mati vs sumber sempit vs payload mundur
        try:
            req = urllib.request.Request('http://localhost:3000/api/elsa', headers={'User-Agent': 'dev-ssv/1'})
            with urllib.request.urlopen(req, timeout=15) as r:
                isi = r.read().decode()[:150]
            temuan['sumber'] = isi
            temuan['catatan'] = 'payload serong — diagnosis lanjutan siklus berikutnya'
        except urllib.error.HTTPError as e:
            isi = ''
            try: isi = e.read().decode()[:150]
            except Exception: pass
            temuan['sumber'] = f'HTTP{e.code}: {isi[:100]}'
            if 'bybit' in isi.lower():
                temuan['catatan'] = 'sumber eksternal sempit (bybit) — OTAK HIDUP, belajar lewat vena lokal, tidak menunggu'
            else:
                temuan['catatan'] = 'payload mundur — wajib protokol TUGAS_STATE di sesi berikutnya'
        except Exception as e2:
            temuan['sumber'] = f'MATA: {str(e2)[:80]}'
            temuan['catatan'] = 'server tak terjangkau — naga/watchdog wajib memulihkan'
        tulis(STATUS, temuan)
        return temuan
    if isinstance(elsa, dict):
        temuan['kunci'] = len(elsa.keys())
        raw = json.dumps(elsa)
        temuan['hukumTJT'] = 'tanpa jalan tengah' in raw or 'KL-TJT' in raw
        for organ in ('nadi', 'briefing', 'guru', 'sinaps', 'modal', 'pertumbuhan'):
            r = http(f'http://localhost:3000/api/elsa/{organ}', timeout=25)
            temuan['api'][organ] = 'ok' if r else 'gagal'
        if temuan['kunci'] < 40 or not temuan['hukumTJT']:
            tulis(STATUS, {'ts': now(), 'jenis': 'CELAH-BAHAYA', 'catatan': 'payload mundur — wajib protokol TUGAS_STATE di sesi berikutnya'})
    tulis(STATUS, temuan)
    return temuan

def cari_celah():
    """Cari celah = cek sisa organ lain + usia pengetahuan; celah dicatat, langsung dilaporkan ke jurnal."""
    celah = {'ts': now(), 'jenis': 'cari-celah'}
    for organ in ('persilangan', 'ujian-mandiri'):
        r = http(f'http://localhost:3000/api/elsa/{organ}', timeout=25)
        celah[organ] = 'ok' if r else 'gagal'
    uk = os.path.getsize(PENGETAHUAN) if os.path.exists(PENGETAHUAN) else 0
    celah['pengetahuanBytes'] = uk
    tulis(STATUS, celah)
    return celah

def main():
    b = belajar()
    t = terapkan()
    c = cari_celah()
    print(f"dev: belajar={b.get('arahTren', '-') if b else '-'} kunci={t.get('kunci') if t else '?'} hukumTJT={t.get('hukumTJT') if t else '?'} persilangan={c.get('persilangan')}")

if __name__ == '__main__':
    main()
