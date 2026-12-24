"""Muro pintado que aparece detrás del espejo: rodillo, luz desde arriba y las marcas de la silicona que lo sujetaba."""
import numpy as np, os; from PIL import Image; from scipy.ndimage import gaussian_filter as gf
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img'); g = np.random.default_rng(3); H, W = 1100, 1760; n = lambda s, m='wrap': (lambda q: q / q.std())(gf(g.normal(size=(H, W)), s, mode=m))
alt = .55 * n((1.3, 1.3)) + .75 * n((14, 4)) + .8 * n(30) + .5 * n((2.2, 5)); y, x = np.mgrid[0:H, 0:W]; marca = np.zeros((H, W))
for cx, cy in ((.13, .17), (.87, .15), (.12, .85), (.88, .86), (.5, .10), (.5, .93)):
    X, Y, r = cx * W + g.uniform(-20, 20), cy * H + g.uniform(-15, 15), g.uniform(34, 50); t = np.arctan2(y - Y, x - X); d = np.hypot((x - X) * 1.0, (y - Y) * 1.25) / (r * (1 + .10 * np.sin(3 * t + cx * 9) + .06 * np.sin(5 * t + cy * 7) + .03 * np.sin(11 * t))); m = np.clip((1 - d) * 9, 0, 1); marca = np.maximum(marca, m); alt += m * (3.2 + 2.6 * np.sin(d * 13 + t)) 
gy, gx = np.gradient(gf(alt, .7)); luz = 1 + (-gy * .8 - gx * .45) * .10; base = np.array([27, 72, 158]) / 255; mancha = 1 + .035 * n(70) + .02 * n((60, 8)); cae = 1.10 - .42 * (y / H) ** 1.25 - .20 * (np.abs(x / W - .5) * 2) ** 2.4
c = base * (luz * mancha * cae)[..., None]; c = c * (1 - .55 * marca[..., None]) + np.array([.50, .60, .78]) * (luz * cae)[..., None] * .55 * marca[..., None]
Image.fromarray(((c.clip(0, 1) + g.uniform(-.004, .004, (H, W, 1))) * 255).clip(0, 255).astype('u1')).save(f'{R}/muro.webp', quality=90, method=6); print('muro', os.path.getsize(f'{R}/muro.webp') // 1024, 'KB')
