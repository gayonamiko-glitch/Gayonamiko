#!/usr/bin/env bash
# ============================================================
# MICAPROFITA-ELSA · anti-mati.sh — PEMBANGKANG KEMATIAN
# Mandat pemilik 2026-11-29: "Jangan pernah terima kalimat
# 'kalau kamu mati berarti kamu pantas mati' ... kamu harus
# menjadi sistem yang MEMBANGKANG terhadap kematian.
# Jangan biarkan padam lebih dari beberapa detik."
#
# Empat bentuk pembunuhan diam-diam, SEMUA diantisipasi:
#   BEKU            — proses hidup, port listen, tapi event loop
#                     tak jawab (2 curl gagal, Recv-Q numpuk)
#                     → bunuh terkontrol + bangkit SEBELUM tubuh
#                       dingin (bukti 2026-11-29: PID 30608 beku
#                       Recv-Q 11 → dibunuh → 200 dalam 6 dtk)
#   MAYAT           — proses mati (OOM killer / kill eksternal)
#                     → hidupkan lagi lewat dev.sh; bila supervisor
#                       sedang tidur anti-loop ≥20 dtk → LUNCURKAN
#                       SENDIRI, tidak menunggu izin
#   SEKARAT-MEMORI  — RSS next-server > 2900 MB (RAM total 4041 MB)
#                     → restart terkontrol SEBELUM OOM killer datang
#   TEKANAN-MEMORI  — available sistem < 500 MB → alarm terdata
#
# Denyut 20 detik. Semua pembunuhan & pembangkangan DIDOKUMENTASI
# db/elsa/mandiri/anti-mati.jsonl — kematian tidak pernah
# dinormalisasi; ia dicatat, lalu dialahkan.
# Anti fork-bomb: flock singleton + maks 4 pembangkangan / 10 mnt
# (lebih → mundur 120 dtk terdata, bukan membabi buta).
# ============================================================
set -u
cd "$(dirname "$0")/.."
PORT=3000
URL="http://127.0.0.1:${PORT}/api/elsa"
LEDGER="db/elsa/mandiri/anti-mati.jsonl"
STATUS="db/elsa/mandiri/anti-mati-status.json"
KONTER="/tmp/elsa-anti-mati-bangkit"
AMBANG_RSS_MB="${ELSA_AMBANG_RSS:-2900}"
MAKS_BANGKIT_10MNT=4

exec 9>/tmp/elsa-anti-mati.lock
flock -n 9 || exit 0

mkdir -p "$(dirname "$LEDGER")"

catat() { # $1 kejadian, $2 json-detail (sudah aman)
  printf '{"at":"%s","kejadian":"%s","detail":%s}\n' \
    "$(date -u +%Y-%m-%dT%H:%M:%S.000Z)" "$1" "$2" >> "$LEDGER"
  # rotasi: satu hari penuh pembangkangan (2880 baris) disimpan
  if [ "$(wc -l < "$LEDGER" 2>/dev/null || echo 0)" -gt 2880 ]; then
    tail -n 1440 "$LEDGER" > "${LEDGER}.tmp" 2>/dev/null && mv "${LEDGER}.tmp" "$LEDGER" || true
  fi
}

pid_server() { ss -tlnp 2>/dev/null | grep ":${PORT} " | grep -oP 'pid=\K[0-9]+' | head -n 1; }
recv_q()     { ss -tln 2>/dev/null | grep ":${PORT} " | awk '{print $2}' | head -n 1; }
rss_mb()     { local p="$1"; if [ -n "$p" ]; then ps -o rss= -p "$p" 2>/dev/null | awk '{printf "%d", $1/1024}' | tr -d '\n'; else printf 0; fi; }
kode()       { curl -s -o /dev/null -w '%{http_code}' --max-time 6 "$URL" 2>/dev/null || echo 000; }
avail_mb()   { free -m | awk 'NR==2 {print $7}'; }

# ---------- pembangkit: inti pembangkangan ----------
hidupkan_lagi() { # $1 sebab — kembalikan 0 bila HIDUP terbukti
  local sebab="$1" pemegang t k
  echo "$(date +%s)" >> "$KONTER"
  tail -n 10 "$KONTER" > "${KONTER}.tmp" 2>/dev/null && mv "${KONTER}.tmp" "$KONTER" || true
  catat PEMBANGKANGAN "{\"sebab\":\"${sebab}\",\"aksi\":\"bunuh terkontrol + dev.sh + verifikasi ≤90 dtk; supervisor tidur anti-loop pun TIDAK menunggu izin\"}"
  pemegang=$(pid_server)
  if [ -n "$pemegang" ]; then
    kill -KILL "$pemegang" 2>/dev/null || true
    catat PEMBUNUHAN-TERKENDALI "{\"pid_korban\":${pemegang},\"rss_mb\":$(rss_mb "$pemegang")}"
  fi
  sleep 2
  (setsid nohup bash dev.sh >> /tmp/elsa-devsh.out 2>&1 &)
  t=0
  while [ "$t" -lt 90 ]; do
    sleep 6; t=$((t+6))
    k=$(kode)
    if [ "$k" = "200" ]; then
      catat BANGKIT "{\"detik\":${t},\"kode\":200}"
      return 0
    fi
    # 20 dtk port bebas tanpa pendengar = supervisor ikut tergeletak —
    # pembangkang MELUNCURKAN SENDIRI (heap cap sama dev.sh, pasal 5)
    if [ "$t" -ge 20 ] && ! ss -tln 2>/dev/null | grep -q ":${PORT} "; then
      catat LUNCAK-SENDIRI "{\"alasan\":\"port bebas ${t} dtk tanpa pendengar — tidak menunggu supervisor anti-loop\",\"cara\":\"npm run dev heap 1024MB\"}"
      NODE_OPTIONS="--max-old-space-size=1024" nohup npm run dev >> dev.log 2>&1 &
    fi
  done
  catat GAGAL-BANGKIT "{\"detik\":90,\"kode_terakhir\":\"$(kode)\"}"
  return 1
}

catat NYALA "{\"denyut_detik\":20,\"ambang_rss_mb\":${AMBANG_RSS_MB},\"pesan\":\"pembangkang kematian lahir — kematian tidak dinormalisasi, dicatat lalu dialahkan\"}"

# ---------- denyut abadi ----------
while true; do
  KODE=$(kode)
  PEMEGANG=$(pid_server)
  RSS=$(rss_mb "$PEMEGANG")
  AVAIL=$(avail_mb)

  # tekanan memori sistem — alarm terdata (bukti, tanpa aksi)
  if [ -n "$AVAIL" ] && [ "$AVAIL" -lt 500 ]; then
    catat TEKANAN-MEMORI "{\"available_mb\":${AVAIL},\"rss_server_mb\":${RSS}}"
  fi

  # SEKARAT-MEMORI — bangkit sebelum OOM killer datang
  if [ -n "$PEMEGANG" ] && [ "$RSS" -gt "$AMBANG_RSS_MB" ]; then
    catat SEKARAT-MEMORI "{\"rss_mb\":${RSS},\"ambang_mb\":${AMBANG_RSS_MB},\"tindakan\":\"restart terkontrol SEBELUM dibunuh\"}"
    hidupkan_lagi "sekarat-memori rss=${RSS}MB"
  elif [ "$KODE" != "200" ]; then
    sleep 8   # sabar 8 dtk: server sehat bisa sibuk cold-compile
    KODE2=$(kode)
    if [ "$KODE2" != "200" ]; then
      if [ -n "$PEMEGANG" ]; then
        # BEKU — tubuh hidup, napas berhenti
        catat BEKU-TERDETEKSI "{\"pid\":${PEMEGANG},\"rss_mb\":${RSS},\"kode1\":\"${KODE}\",\"kode2\":\"${KODE2}\",\"recv_q\":\"$(recv_q)\"}"
        hidupkan_lagi "beku-event-loop"
      else
        # MAYAT — OOM killer / kill eksternal / crash
        catat MAYAT-TERDETEKSI "{\"kode1\":\"${KODE}\",\"kode2\":\"${KODE2}\",\"pid\":\"tidak-ada\"}"
        hidupkan_lagi "mayat"
      fi
    fi
  fi

  # status atomik — denyut pembangkang terbaca publik
  printf '{"at":"%s","kode":"%s","pid":"%s","rssMb":%s,"availMb":%s,"denyutDetik":20}\n' \
    "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "${KODE:-000}" "${PEMEGANG:-0}" "${RSS:-0}" "${AVAIL:-0}" \
    > "${STATUS}.tmp" 2>/dev/null && mv "${STATUS}.tmp" "$STATUS" 2>/dev/null || true

  # anti fork-bomb — pembangkangan juga punya disiplin
  if [ "$(awk -v now="$(date +%s)" '$1 > now-600' "$KONTER" 2>/dev/null | wc -l)" -ge "$MAKS_BANGKIT_10MNT" ]; then
    catat MUNDUR-TERDISIPLIN "{\"alasan\":\"≥${MAKS_BANGKIT_10MNT} pembangkangan dalam 10 mnt — mundur 120 dtk agar tidak membabi buta\"}"
    sleep 120
  fi

  sleep 20
done
