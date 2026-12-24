"""Separa lo blanco del logo y lo convierte en trazos. Uso: python logo.py <logo.webp>
Genera img/logo.svg (completo), img/letras.svg (solo el nombre) e img/logo-mascara.webp (R = pelo, G = resto) para el espejo."""
import sys, os, cv2, numpy as np, potrace
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); K = 6
m = cv2.imread(sys.argv[1]).min(axis=2).astype('f4')
b = cv2.resize(m, None, fx=K, fy=K, interpolation=cv2.INTER_CUBIC); b = cv2.GaussianBlur(b, (0, 0), K * .42)
o = (b > 172).astype('u1')
# la franja de luz junto a la patilla derecha es del fondo: ahí el corte es más estricto
# restos de la luz del fondo: arriba del pelo y la franja que cruza la patilla derecha y la M
def zona(x0, y0, x1, y1, u): q = np.s_[int(y0 * K):int(y1 * K), int(x0 * K):int(x1 * K)]; o[q] = b[q] > u
p = np.zeros_like(o); cv2.fillPoly(p, [np.int32(np.array([[407, 146], [385, 161], [385, 163], [410, 163], [411, 150]]) * K)], 1); cv2.rectangle(p, (430 * K, 157 * K), (520 * K, 163 * K), 1, -1); o[:163 * K] &= p[:163 * K]
zona(540, 398, 668, 463, 243); zona(532, 463, 600, 540, 243)
zona(120, 355, 300, 416, 128); zona(730, 355, 902, 416, 128)   # navajas: líneas finas
yy, xx = np.mgrid[0:o.shape[0], 0:o.shape[1]] / K
o[(xx - 512) ** 2 + (yy - 512) ** 2 > 440 ** 2] = 0
n, L, st, _ = cv2.connectedComponentsWithStats(o, connectivity=4); grupos = {k: np.zeros_like(o) for k in ('pelo', 'navajas', 'thomas', 'barber', 'lema')}
for i in range(1, n):
    x, y, w, h, a = [v / K for v in st[i]]; a /= K
    if a < 1.2 or y + h < 146 or x < 100 or (y < 150 and h < 40): continue
    cx, cy = x + w / 2, y + h / 2
    g = 'pelo' if y + h < 456 and 300 < cx < 715 else 'navajas' if y + h < 420 else 'thomas' if h > 150 or (cy < 600 and h > 60) else 'barber' if h > 60 else 'lema'
    if g == 'pelo' and a < 60 or g == 'navajas' and (cy < 350 or 300 < cx < 730): continue
    grupos[g][L == i] = 1
def trazos(o):
    d = []
    for c in potrace.Bitmap(o == 0).trace(turdsize=int(K * K * .8), alphamax=1.0, opttolerance=.9):
        f = lambda p: f'{p.x / K:.1f} {p.y / K:.1f}'; d.append('M' + f(c.start_point))
        for s in c.segments: d.append(('L' + f(s.c) + 'L' + f(s.end_point)) if s.is_corner else 'C' + f(s.c1) + ' ' + f(s.c2) + ' ' + f(s.end_point))
        d.append('z')
    return ''.join(d)
P = {k: trazos(v) for k, v in grupos.items()}
caja = lambda *k: (lambda q: (q[1].min() / K, q[0].min() / K, q[1].max() / K, q[0].max() / K))(np.nonzero(sum(grupos[i] for i in k)))
for k in P: print(k, len(P[k]), [round(v) for v in caja(k)])
def svg(f, ks, pad=2):
    x0, y0, x1, y1 = caja(*ks); vb = f'{x0 - pad:.0f} {y0 - pad:.0f} {x1 - x0 + 2 * pad:.0f} {y1 - y0 + 2 * pad:.0f}'
    open(f'{R}/img/{f}', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" fill="#fff" fill-rule="evenodd">' + ''.join(f'<path id="{k}" d="{P[k]}"/>' for k in ks) + '</svg>'); print(f, vb, os.path.getsize(f'{R}/img/{f}') // 1024, 'KB')
svg('logo.svg', list(P)); svg('letras.svg', ['thomas', 'barber']); svg('pelo.svg', ['pelo'])
# máscara para el espejo: recorte 100..924 × 140..890, al doble
r = lambda *k: cv2.resize(sum(grupos[i] for i in k)[140 * K:892 * K, 98 * K:926 * K] * 255, (1656, 1504), interpolation=cv2.INTER_AREA)
from PIL import Image
M = np.dstack([r('pelo'), r('thomas', 'barber', 'navajas', 'lema'), np.zeros((1504, 1656), 'u1')]); Image.fromarray(M).save(f'{R}/img/logo-mascara.webp', lossless=True, method=6); print('máscara', os.path.getsize(f'{R}/img/logo-mascara.webp') // 1024, 'KB')
