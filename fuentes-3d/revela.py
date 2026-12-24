"""Pasa los renders lineales a imagen: exposición, curva suave y grano nulo. Uso: python revela.py entrada.exr salida.(webp|png) [exposición] [calidad]"""
import sys, os, OpenEXR, numpy as np
from PIL import Image
c = next(iter(OpenEXR.File(sys.argv[1]).parts[0].channels.values())).pixels; a = c[..., :3].astype('f4') * float(sys.argv[3] if len(sys.argv) > 3 else 1)
def curva(x): # película: hombro suave, negros firmes, conserva el color
    x = np.maximum(x, 0); return ((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14)).clip(0, 1)
l = a @ np.array([.2126, .7152, .0722], 'f4'); k = curva(l) / np.maximum(l, 1e-5); c = .55 * curva(a) + .45 * (a * k[..., None]).clip(0, 1)
s = np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - .055)
Image.fromarray((s * 255 + .5).clip(0, 255).astype('u1')).save(sys.argv[2], quality=int(sys.argv[4]) if len(sys.argv) > 4 else 84, method=6); print(sys.argv[2], s.shape, os.path.getsize(sys.argv[2]) // 1024, 'KB')
