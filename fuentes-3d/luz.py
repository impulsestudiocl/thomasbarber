"""Convierte el panorama en las dos texturas de luz. Se guardan con raíz cúbica (x/8)^(1/3) para conservar los brillos.
sala.webp: panorama nítido, para los pedazos de espejo. luz.webp: 4 niveles de desenfoque apilados, para los metales. Uso: python luz.py pano.exr"""
import sys, os, OpenEXR, numpy as np
from PIL import Image
from scipy.ndimage import zoom
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img'); a = next(iter(OpenEXR.File(sys.argv[1]).parts[0].channels.values())).pixels[..., :3].astype('f4') * 1.1
cod = lambda x: ((x / 8).clip(0, 1) ** (1 / 3) * 255 + .5).astype('u1')
Image.fromarray(cod(a)).save(f'{R}/sala.webp', quality=80, method=6)
h, w = 64, 128; b = a.reshape(h, a.shape[0] // h, w, a.shape[1] // w, 3).mean((1, 3)); el = (np.arange(h) + .5) / h * np.pi; az = (np.arange(w) + .5) / w * 2 * np.pi; E, A = np.meshgrid(el, az, indexing='ij'); D = np.stack([np.sin(E) * np.cos(A), np.cos(E), np.sin(E) * np.sin(A)], -1).reshape(-1, 3); peso = np.sin(E).ravel(); B = b.reshape(-1, 3); T = []
for n in (420, 60, 14, 0):
    c = D @ D.T; k = (np.exp(n * (c - 1)) if n else c.clip(0)) * peso; T.append((k @ B / k.sum(1, keepdims=True)).reshape(h, w, 3))
Image.fromarray(cod(np.concatenate(T))).save(f'{R}/luz.webp', quality=92, method=6)
for f in ('sala', 'luz'): print(f, Image.open(f'{R}/{f}.webp').size, os.path.getsize(f'{R}/{f}.webp') // 1024, 'KB')
