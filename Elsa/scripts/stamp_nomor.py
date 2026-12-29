#!/usr/bin/env python3
# Stamp nomor halaman Panduan Mode Mandiri ELSA
# Skema: sampul (hal 1 fisik) tanpa nomor; isi mulai "1" dari halaman fisik 2;
# halaman penutup (terakhir) tanpa nomor. Tanpa denominator (aturan pagination.md).
import io
from pypdf import PdfReader, PdfWriter
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor

SRC = "/home/z/my-project/download/Panduan-Mode-Mandiri-ELSA.pdf"
DST = SRC  # tulis balik ke file yang sama

reader = PdfReader(SRC)
n = len(reader.pages)
w = float(reader.pages[0].mediabox.width)
h = float(reader.pages[0].mediabox.height)
print(f"halaman: {n}, ukuran: {w:.1f}x{h:.1f} pt")

buf = io.BytesIO()
c = canvas.Canvas(buf, pagesize=(w, h))
for i in range(n):
    # lewati sampul (0) dan penutup (n-1)
    if 0 < i < n - 1:
        nomor = str(i)  # hal fisik 2 -> "1"
        c.setFont("Helvetica", 8.5)
        c.setFillColor(HexColor("#7a9bb8"))
        c.drawCentredString(w / 2, 16, nomor)
    c.showPage()
c.save()
buf.seek(0)

overlay = PdfReader(buf)
writer = PdfWriter()
for i, page in enumerate(reader.pages):
    if 0 < i < n - 1:
        page.merge_page(overlay.pages[i])
    writer.add_page(page)

with open(DST, "wb") as f:
    writer.write(f)
print("nomor halaman dicap: hal fisik 2..", n - 1, "-> angka 1..", n - 2)
