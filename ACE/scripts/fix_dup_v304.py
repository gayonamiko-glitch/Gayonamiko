#!/usr/bin/env python3
# Bedah duplikat V304: patch 11 & 13 ke-run dua kali → blok terinsert dua kali.
# Strategi: temukan marker unik ×2, hapus [pertama → kedua).
import re

def dedupe(path, marker):
    s = open(path, encoding='utf-8').read()
    idx = [m.start() for m in re.finditer(re.escape(marker), s)]
    if len(idx) == 1:
        print(f'{path}: bersih (1x) — {marker[:50]}')
        return
    if len(idx) > 1:
        s = s[:idx[0]] + s[idx[1]:]
        open(path, 'w', encoding='utf-8').write(s)
        print(f'{path}: dihapus salinan pertama ({len(idx)}x) — {marker[:50]}')

def collapse(path, line):
    s = open(path, encoding='utf-8').read()
    dua = line + '\n' + line
    if dua in s:
        s = s.replace(dua, line)
        open(path, 'w', encoding='utf-8').write(s)
        print(f'{path}: baris duplikat dilebur — {line[:60]}')
    else:
        print(f'{path}: baris sudah tunggal — {line[:60]}')

A = '/home/z/my-project/megasountpolia/src/lib/elsa'
# paus.ts — engine paranoia (blok besar berurutan)
dedupe(f'{A}/paus.ts', '  // ---- 3b) V5 SISTEM SARAF PREDATOR')
dedupe(f'{A}/paus.ts', '// V5 — SISTEM SARAF PREDATOR (keluhan pemilik 2026-11-28: "radar paus')
collapse(f'{A}/paus.ts', '  vonis.push(`SISTEM SARAF PREDATOR: ${paranoia.vonis}`);')
collapse(f'{A}/paus.ts', '    paranoia, // V5 — sistem saraf predator: radar mengadili umur sinyalnya sendiri')
# arena.ts — kualitas pertumbuhan
dedupe(f'{A}/arena.ts', '  // V304 — PERTUMBUHAN ORGANIK vs SEMU')
# sanity: hitung deklarasi kunci
for fp, pat in [(f'{A}/paus.ts', 'function denyutParanoia'), (f'{A}/paus.ts', 'let paranoia: ParanoiaData'), (f'{A}/arena.ts', 'const kualitas = (() => {'), (f'{A}/briefing.ts', 'brfBedah'), (f'{A}/paus.ts', 'paranoia: ParanoiaData; // V5')]:
    s = open(fp, encoding='utf-8').read()
    print(f'{fp.split("/")[-1]} :: "{pat[:40]}" = {s.count(pat)}')
