# Genera los recursos optimizados de la app a partir de ../a-migas
import sys, shutil
from pathlib import Path
from PIL import Image, ImageDraw
APP = Path(sys.argv[1]); SRC = Path(sys.argv[2])
out = APP/'public'/'img'; (out/'cartas').mkdir(parents=True, exist_ok=True)
for f in sorted((SRC/'cartas').glob('*.webp')):
    im = Image.open(f).convert('RGB')
    w = 768; h = round(im.height * w / im.width)
    im.resize((w, h), Image.LANCZOS).save(out/'cartas'/f.name, quality=82, method=6)
# Reverso: esquinas negras -> transparentes (máscara redondeada)
im = Image.open(SRC/'reverso.webp').convert('RGBA')
W, H = im.size; px = im.load()
mask = Image.new('L', im.size, 255); mp = mask.load()
# Relleno por inundación desde las esquinas sobre píxeles oscuros
from collections import deque
seen = set(); q = deque([(0,0),(W-1,0),(0,H-1),(W-1,H-1)])
while q:
    x, y = q.popleft()
    if (x,y) in seen or not (0<=x<W and 0<=y<H): continue
    seen.add((x,y)); p = px[x,y]
    if max(p[:3]) > 70: continue
    mp[x,y] = 0
    q.extend([(x+1,y),(x-1,y),(x,y+1),(x,y-1)])
im.putalpha(mask)
im = im.resize((530, 742), Image.LANCZOS); im.save(out/'reverso.webp', quality=85, method=6)
m = Image.open(SRC/'miga.webp'); m.thumbnail((256,256), Image.LANCZOS); m.save(out/'miga.webp', quality=88, method=6)
p = Image.open(SRC/'portada.webp'); p.save(out/'portada.webp', quality=86, method=6)
ic = Image.open(SRC/'icono.png').convert('RGB')
for s in (192, 512): ic.resize((s,s), Image.LANCZOS).save(out/f'icono-{s}.png', optimize=True)
(APP/'src'/'data').mkdir(parents=True, exist_ok=True)
shutil.copy(SRC/'cartas.csv', APP/'src'/'data'/'cartas.csv')
print('ok', len(seen))

# Iconos de acción (recortados de las láminas de iconos)
icdir = out/'iconos'; icdir.mkdir(parents=True, exist_ok=True)
for f in sorted((SRC/'iconos').glob('*.png')):
    i = Image.open(f); i.thumbnail((256, 256), Image.LANCZOS); i.save(icdir/(f.stem + '.webp'), quality=90, method=6)
