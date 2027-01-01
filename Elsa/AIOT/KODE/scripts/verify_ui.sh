#!/bin/bash
# Verifikasi UI: server hidup → preview 200 → 4 tab organ baru dirender tanpa error
set -u
cd /home/z/my-project

# 1) pastikan server hidup
CODE=$(curl -s -m 6 "http://localhost:3000/api/aiot" -o /dev/null -w "%{http_code}" 2>/dev/null || echo 000)
if [ "$CODE" != "200" ]; then
  pkill -f "next dev" 2>/dev/null; pkill -f next-server 2>/dev/null; sleep 2
  setsid nohup bash -c "./node_modules/.bin/next dev -p 3000 2>&1 | tee dev.log" >/dev/null 2>&1 < /dev/null &
  for i in $(seq 1 20); do sleep 3; CODE=$(curl -s -m 6 "http://localhost:3000/api/aiot" -o /dev/null -w "%{http_code}" 2>/dev/null || echo 000); [ "$CODE" = "200" ] && break; done
fi
echo "server local: HTTP $CODE"

# 2) preview eksternal
PC=$(curl -s -m 45 "https://preview-chat-94d1676d-16b4-4a2f-97d7-0f7e7ecb8a96.space-z.ai/" -o /tmp/preview.html -w "%{http_code}" 2>/dev/null || echo 000)
echo "preview eksternal: HTTP $PC ($(wc -c < /tmp/preview.html 2>/dev/null) bytes)"

# 3) UI smoke via agent-browser pada preview URL (jika 200) atau lokal
TARGET="$([ "$PC" = "200" ] && echo "https://preview-chat-94d1676d-16b4-4a2f-97d7-0f7e7ecb8a96.space-z.ai/" || echo "http://localhost:3000/")"
echo "browser target: $TARGET"
agent-browser open "$TARGET" --timeout 60000 2>&1 | tail -1
agent-browser wait --load networkidle --timeout 45000 2>&1 | tail -1
agent-browser errors 2>&1 | tail -5
agent-browser console 2>&1 | rg -i "error" | rg -v "favicon|Download the React DevTools" | head -5 || echo "(console bersih)"

# tab Radar Paus → naluri
agent-browser find text "Radar Paus" click 2>&1 | tail -1
sleep 6
agent-browser wait --text "naluri predator" --timeout 30000 2>&1 | tail -1
N1=$(agent-browser get count "text=SEDANG DIBENTUK" 2>/dev/null || echo 0)
echo "naluri card: $N1"

# tab Matriks Sumber → kotor
agent-browser find text "Matriks Sumber" click 2>&1 | tail -1
sleep 6
agent-browser wait --text "peta aliran kotor" --timeout 30000 2>&1 | tail -1
N2=$(agent-browser get count "text=skor bahaya" 2>/dev/null || echo 0)
echo "kotor card: $N2"

# tab Pertumbuhan → kesadaran
agent-browser find text "Pertumbuhan" click 2>&1 | tail -1
sleep 6
agent-browser wait --text "kesadaran pertumbuhan" --timeout 30000 2>&1 | tail -1
N3=$(agent-browser get count "text=makanan neuron" 2>/dev/null || echo 0)
echo "kesadaran card: $N3"

# tab Ruang Guru → LKTD
agent-browser find text "Ruang Guru" click 2>&1 | tail -1
sleep 8
agent-browser wait --text "LKTD" --timeout 30000 2>&1 | tail -1
N4=$(agent-browser get count "text=luka & kesalahan berpikir terbaru" 2>/dev/null || echo 0)
echo "LKTD card: $N4"
agent-browser errors 2>&1 | tail -3
agent-browser close 2>&1 | tail -1
echo "=== SELESAI ==="
