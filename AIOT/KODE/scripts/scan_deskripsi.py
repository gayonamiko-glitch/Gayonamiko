import re

src = open('/home/z/my-project/src/app/page.tsx').read()
lines = src.split('\n')

# find JSX text paragraphs > 130 chars that are narrative explanations (not data)
results = []
pat = re.compile(r'<p className="[^"]*">\s*$')
for i, ln in enumerate(lines):
    t = ln.strip()
    # long single-line text inside JSX (description paragraphs)
    m = re.search(r'>\s*([^<>{}]{140,})\s*<', t) or re.search(r'`([^`]{160,})`', t)
    if m and ('Keluhan pemilik' in m.group(1) or 'HUKUM' in m.group(1) or len(m.group(1)) > 180):
        results.append((i + 1, len(m.group(1)), m.group(1)[:110]))

print('total kandidat:', len(results))
for ln, L, txt in results[:40]:
    print(f"L{ln} ({L}ch): {txt}")
