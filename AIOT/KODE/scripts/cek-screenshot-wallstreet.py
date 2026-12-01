from PIL import Image
im = Image.open('/tmp/render/wallstreet-full.png')
print('ukuran full:', im.size)
w, h = im.size
n = 4
for i in range(n):
    atas = h * i // n
    bawah = min(h, h * (i + 1) // n + 50)
    im.crop((0, atas, w, bawah)).save(f'/tmp/render/ws-p{i+1}.png')
    print(f'bagian {i+1}: y {atas}-{bawah}')
