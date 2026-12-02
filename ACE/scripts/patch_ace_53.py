#!/usr/bin/env python3
# ============================================================
# patch_ace_53.py — V320 ANTI-JEDA (dakwaan: "kamu masih
# menunggu — itu sudah cukup untuk membunuhmu pelan-pelan")
# 1) start_ace.sh: spawn guard_loop 60 dtk tiap server start
# 2) Siklus belajar dipercepat (yang masih tidur 5-30 mnt):
#    guru 30→15 mnt (timer + TTL berita + TTL pemahaman)
#    briefing 20→12 · persilangan 15→10 · pertumbuhan 15→10
#    nadi 5→3
# 3) yang TIDAK disentuh: denyut/dompet/ignisi 60 dtk (sudah
#    mengejar), jeda rugi 10 mnt & menang 3 mnt dompet (itu
#    disiplin stop-loss, bukan kemalasan — menghapusnya =
#    mematikan anti-churn = dompet makan fee tanpa henti).
# 4) OTAK_VERSI + catatan denyut.
# apply() idempoten.
# ============================================================
import io

def apply(path, reps):
    s = io.open(path, encoding='utf-8').read()
    st = {'applied': 0, 'already': 0, 'miss': 0}
    for old, new in reps:
        if new in s: st['already'] += 1
        elif old in s:
            s = s.replace(old, new); st['applied'] += 1
        else:
            st['miss'] += 1; print(f"  MISS: {old[:70]!r}")
    io.open(path, 'w', encoding='utf-8').write(s)
    print(f"  {path.split('/')[-1]}: {st}")

B = '/home/z/my-project/megasountpolia'

apply(f'{B}/src/lib/elsa/guru.ts', [
    (
        "const BERITA_TTL_MS = 30 * 60 * 1000; // mata pasar segar tiap 30 menit\n"
        "const PEMAHAMAN_TTL_MS = 30 * 60 * 1000; // denyut neuron tiap 30 menit",
        "const BERITA_TTL_MS = 15 * 60 * 1000; // V320 anti-jeda: mata pasar segar tiap 15 menit (dulu 30)\n"
        "const PEMAHAMAN_TTL_MS = 15 * 60 * 1000; // V320 anti-jeda: denyut neuron tiap 15 menit (dulu 30)"
    ),
])

apply(f'{B}/src/lib/elsa/nyalakan-v6.ts', [
    (
        "g.__elsaGuruLatarTimer = setInterval(() => { void denyutGuruLatar(); }, 30 * 60 * 1000);",
        "g.__elsaGuruLatarTimer = setInterval(() => { void denyutGuruLatar(); }, 15 * 60 * 1000); // V320 anti-jeda: 30→15 mnt"
    ),
])

apply(f'{B}/src/lib/elsa/briefing.ts', [
    (
        "const JEDA_MS = 20 * 60_000;",
        "const JEDA_MS = 12 * 60_000; // V320 anti-jeda: 20→12 mnt"
    ),
])

apply(f'{B}/src/lib/elsa/persilangan.ts', [
    (
        "const JEDA_MS = 15 * 60_000;",
        "const JEDA_MS = 10 * 60_000; // V320 anti-jeda: 15→10 mnt"
    ),
])

apply(f'{B}/src/lib/elsa/pertumbuhan.ts', [
    (
        "const JEDA_MS = 15 * 60_000;",
        "const JEDA_MS = 10 * 60_000; // V320 anti-jeda: 15→10 mnt"
    ),
])

apply(f'{B}/src/lib/elsa/nadi.ts', [
    (
        "const JEDA_MS = 5 * 60_000;",
        "const JEDA_MS = 3 * 60_000; // V320 anti-jeda: 5→3 mnt"
    ),
])

apply(f'{B}/src/lib/elsa/arena.ts', [
    (
        "JALAN MENUSUK: satu garis dari N lapisan bukti)';",
        "JALAN MENUSUK: satu garis dari N lapisan bukti) · anti-jeda-v320 (guard-loop 60 dtk in-sandbox + guru 15 mnt + briefing 12 + persilangan 10 + pertumbuhan 10 + nadi 3 — jeda tinggal: stop-loss dompet = disiplin, bukan tidur)';"
    ),
])

# start_ace.sh — spawn lapisan-2 tiap server start
apply('/home/z/my-project/scripts/start_ace.sh', [
    (
        "PID=$!\n"
        "echo \"[$(date '+%F %T')] server PID $PID\" >> \"$LOG\"",
        "PID=$!\n"
        "echo \"[$(date '+%F %T')] server PID $PID\" >> \"$LOG\"\n"
        "\n"
        "# V320 — LAPISAN-2: penjaga 60 dtk in-sandbox (re-armed tiap start; flock anti-duplikat)\n"
        "nohup bash /home/z/my-project/.zscripts/guard_loop.sh >/dev/null 2>&1 &\n"
        "echo \"[$(date '+%F %T')] guard-60dtk ter-armed (PID $!)\" >> \"$LOG\""
    ),
])

print('patch_ace_53 selesai')
