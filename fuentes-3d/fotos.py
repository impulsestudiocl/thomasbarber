"""Recorta y comprime las fotos que saca fotos.cjs. Uso: python fotos.py <carpeta>"""
import sys, os; from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img')
for n in ('corte', 'degradado', 'barba'):
    i = Image.open(f'{sys.argv[1]}/servicio-{n}.png').convert('RGBA'); b = i.getbbox(); m = max(b[2] - b[0], b[3] - b[1]) + 20; c = Image.new('RGBA', (m, m)); c.paste(i.crop(b), ((m - b[2] + b[0]) // 2, (m - b[3] + b[1]) // 2)); c.resize((900, 900), Image.LANCZOS).save(f'{R}/servicio-{n}.webp', quality=82, method=6); print(n, b, os.path.getsize(f'{R}/servicio-{n}.webp') // 1024, 'KB')
