// Pelo de verdad: miles de hebras, cada una con su largo. Se puede cortar por partes y se redibuja solo el pedazo que cambió.
const IDEAL = [[-1, 1.6], [0, 1.5], [.24, 1.05], [.39, .74], [.54, .44], [.69, .22], [.86, .035], [.93, 0], [1, 0]];
const entre = P => y => { for (let i = 1; i < P.length; i++) if (y <= P[i][0]) { const [a, p] = P[i - 1], [b, q] = P[i]; return p + (q - p) * (y - a) / (b - a); } return 0; };
export const ideal = entre(IDEAL);
/** Degradado que parte a la altura h (0 arriba, 1 abajo) */
export const desde = h => entre([[-1, 1.5], [h - .16, 1.4], [h, .85], [h + .12, .42], [h + .24, .14], [h + .34, .02], [2, 0]]);

export class Pelo {
  constructor(lienzo, { paso, base, largo = ideal, semilla = 7 } = {}) { Object.assign(this, { c: lienzo, x: lienzo.getContext('2d'), paso, base0: base, largo, semilla, turno: 0 }); }
  /** Ajusta el tamaño y reparte las hebras. Devuelve false si nada cambió */
  mide() {
    const { width: W, height: H } = this.c.getBoundingClientRect(); if (!W || !H || (Math.abs(W - this.W) < 1 && Math.abs(H - this.H) < 90)) return false; this.W = W; this.H = H;
    const d = this.d = Math.round(Math.min(devicePixelRatio || 1, 1.75) * 4) / 4 || 1; this.c.width = Math.round(W * d); this.c.height = Math.round(H * d); this.x.setTransform(d, 0, 0, d, 0, 0); this.x.lineCap = 'round';
    const p = this.p = this.paso || (W < 700 ? 5.2 : 6.6), b = this.b = this.base0 || Math.min(74, H * .10), dy = this.dy = p * .62, F = this.F = Math.ceil((H * .95 + b * 1.6) / dy), C = this.C = Math.ceil(W / p) + 2, n = F * C; let s = this.semilla; const z = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (const k of ['px', 'py', 'k', 'a', 'l', 'meta']) this[k] = new Float32Array(n);
    for (let f = 0, i = 0; f < F; f++) for (let c = 0; c < C; c++, i++) { const px = this.px[i] = (c + z() - .5 + (f % 2) * .5) * p, py = this.py[i] = H * .95 - f * dy + (z() - .5) * p, v = py / H; this.k[i] = v > .80 && z() < (v - .80) * 6.5 ? 0 : .72 + z() * .5; this.a[i] = Math.sin(px * .006 + 1.3) * .30 + Math.sin(px * .017 + py * .01) * .10 + (z() - .5) * .42; this.l[i] = this.meta[i] = this.largo(v); }
    const g = this.g = this.x.createLinearGradient(0, 0, 0, H * .62); g.addColorStop(0, '#0B0908'); g.addColorStop(.35, 'rgb(11 9 8 / .82)'); g.addColorStop(.7, 'rgb(11 9 8 / .28)'); g.addColorStop(1, 'rgb(11 9 8 / 0)'); return true;
  }
  filas(f0, f1, c0, c1) { // de abajo hacia arriba: el pelo largo tapa al corto
    const { x, C, px, py, k, a, l, b } = this; for (let f = f0; f <= f1; f++) for (let q = 0; q < 3; q++) { x.beginPath(); x.lineWidth = [.7, 1, 1.45][q]; x.strokeStyle = ['#2A2320', '#15110F', '#060505'][q];
      for (let c = c0 + ((q - c0) % 3 + 3) % 3; c <= c1; c += 3) { const i = f * C + c, h = l[i] * b * k[i]; if (h < .25) continue; const dx = Math.sin(a[i]) * h, dy = Math.cos(a[i]) * h; x.moveTo(px[i], py[i]); x.quadraticCurveTo(px[i] + dx * .3, py[i] + dy * .55, px[i] + dx, py[i] + dy); } x.stroke(); }
  }
  pinta(x0 = 0, y0 = 0, x1 = this.W, y1 = this.H) {
    this.turno++; const { x, W, H, p, dy, F, C, b } = this, R = b * 1.95; x0 = Math.max(0, Math.floor(x0 / 4) * 4); y0 = Math.max(0, Math.floor(y0 / 4) * 4); x1 = Math.min(W, Math.ceil(x1 / 4) * 4); y1 = Math.min(H, Math.ceil(y1 / 4) * 4); if (x1 <= x0 || y1 <= y0) return;
    x.save(); x.beginPath(); x.rect(x0, y0, x1 - x0, y1 - y0); x.clip(); x.clearRect(x0, y0, x1 - x0, y1 - y0); x.fillStyle = this.g; x.fillRect(x0, y0, x1 - x0, y1 - y0);
    this.filas(Math.max(0, Math.floor((H * .95 - y1) / dy) - 2), Math.min(F - 1, Math.ceil((H * .95 - y0 + R) / dy) + 2), Math.max(0, Math.floor((x0 - R * .62) / p) - 2), Math.min(C - 1, Math.ceil((x1 + R * .62) / p) + 2)); x.restore();
  }
  /** Primera vez: se dibuja de a poquito, cuando el navegador está libre */
  dePoco() {
    const t = ++this.turno, { x, W, H, F, C } = this; x.clearRect(0, 0, W, H); x.fillStyle = this.g; x.fillRect(0, 0, W, H); let f = 0;
    const va = r => { if (t !== this.turno) return; const fin = performance.now() + Math.min(9, Math.max(4, r?.timeRemaining?.() ?? 6)); while (f < F && performance.now() < fin) { this.filas(f, f, 0, C - 1); f++; } if (f < F) (window.requestIdleCallback || (h => setTimeout(h, 16)))(va); }; va();
  }
}
