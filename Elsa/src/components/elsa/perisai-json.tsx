'use client';

// ============================================================
// MICAPROFITA-ELSA · PERISAI JSON KLIEN V1 (mandat pemilik
// 2026-12-18: "jangan sampai kasus ini terjadi Error: Unexpected
// token '<', \"<!DOCTYPE \"... is not valid JSON").
//
// Dua lapis, dipasang SEKALI untuk seluruh aplikasi tanpa menyentuh
// 24 titik fetch di page.tsx maupun komponen:
//   LAPIS 1 — Response.prototype.json dipersenjatai: isi respons
//     dibaca sebagai teks dulu; kalau bukan JSON valid (mis. halaman
//     HTML "<!DOCTYPE ..." dari server yang baru bangun / jalur
//     salah), error yang naik adalah PESAN JELAS berisi status + URL
//     + potongan isi — bukan kripto "Unexpected token '<'".
//   LAPIS 2 — window.fetch dibungkus: kegagalan JARINGAN murni
//     (koneksi menolak saat server bertransisi/hot-reload) untuk
//     GET/HEAD dicoba ULANG sekali setelah 1,2 dtk — denyut UI tidak
//     putus gara-gara detik pergantian napas server. POST/PUT tidak
//     pernah diulang (dilarang dobel kirim).
// Idempoten: penanda globalThis mencegah penambalan ganda (React
// strict mode & navigasi client tidak menggandakan lapisan).
// ============================================================
import { useEffect } from 'react';

export default function PerisaiJson() {
  useEffect(() => {
    const g = globalThis as unknown as { __perisaiJsonTerpasang?: boolean };
    if (g.__perisaiJsonTerpasang) return;
    g.__perisaiJsonTerpasang = true;

    // ---------- LAPIS 1: json() tak pernah menelan HTML ----------
    type JsonFn = (this: Response) => Promise<unknown>;
    const proto = Response.prototype as unknown as { json: JsonFn & { __perisai?: boolean } };
    if (!proto.json.__perisai) {
      const jsonPerisai = async function (this: Response): Promise<unknown> {
        const teks = await this.text();
        let parsed: unknown;
        try {
          parsed = JSON.parse(teks);
        } catch {
          const potongan = teks.trim().slice(0, 120).replace(/\s+/g, ' ');
          const html = /^\s*<!doctype\s+html/i.test(teks) || /^\s*<html/i.test(teks);
          throw new Error(
            html
              ? `PERISAI: server balas HTML, bukan JSON — status ${this.status} ${this.url}. Server kemungkinan baru bangun/restart atau jalurnya salah; coba lagi beberapa detik. Awal isi: "${potongan}"`
              : `PERISAI: server balas bukan JSON — status ${this.status} ${this.url}. Awal isi: "${potongan}"`
          );
        }
        return parsed;
      };
      jsonPerisai.__perisai = true;
      proto.json = jsonPerisai;
    }

    // ---------- LAPIS 2: jaringan bertransisi dicoba ulang (GET saja) ----------
    const w = window as unknown as { fetch?: typeof fetch };
    const fetchAsli = w.fetch?.bind(window) as (typeof fetch & { __perisai?: boolean }) | undefined;
    if (fetchAsli && !fetchAsli.__perisai) {
      const fetchPerisai = (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
        try {
          return await fetchAsli(input, init);
        } catch (e) {
          const metode = String(
            init?.method ?? (typeof input === 'object' && input !== null && 'method' in input ? String((input as Request).method) : 'GET') ?? 'GET'
          ).toUpperCase();
          if (metode !== 'GET' && metode !== 'HEAD') throw e;
          await new Promise((r) => setTimeout(r, 1200));
          return await fetchAsli(input, init); // sekali lagi — bila tetap mati, error jujur naik
        }
      }) as typeof fetch & { __perisai?: boolean };
      fetchPerisai.__perisai = true;
      w.fetch = fetchPerisai;
    }
  }, []);

  return null;
}
