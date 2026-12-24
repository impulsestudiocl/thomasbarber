// Lo que se ve en el vidrio: la cara de espera, el video, el láser que baja midiendo y las rayas sobre la foto.
import { CARA_MEDIA } from './visagismo-datos.js';

const acota = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), suave = t => { t = acota(t); return t * t * (3 - 2 * t); }, sale = t => 1 - Math.pow(1 - acota(t), 3);
export const COLOR = { frente: '#FFFFFF', pomulos: '#FF4B53', mandibula: '#7FB0FF', largo: '#FFFFFF' };
const LINEAS = [['frente', 54, 284], ['pomulos', 234, 454], ['mandibula', 58, 288]], BAJA = 2100, TRAZA = 460;
const CONTORNO = [234, 93, 132, 58, 172, 136, 150, 149, 176, 148, 152, 377, 400, 378, 379, 365, 397, 288, 361, 323, 454];
/** El borde del cráneo de oreja a oreja, pasando por la coronilla. Va en anchos de cara */
const CORONA = -.43, craneo = y => { const t = (y - .06) / (y < .06 ? CORONA - .06 : 1.5); return t >= 1 ? 0 : .525 * Math.pow(1 - Math.pow(Math.abs(t), 2.35), 1 / 2.35); };
const craneoEntero = () => Array.from({ length: 49 }, (_, i) => { const a = Math.PI * (1 - i / 48), v = .06 - Math.pow(Math.sin(a), .85) * (.06 - CORONA); return [Math.sign(Math.cos(a)) * craneo(v), v]; });
const TRAZOS = [CONTORNO, [234, 127, 162, 21, 54, 103, 67, 109, 10, 338, 297, 332, 284, 251, 389, 356, 454], [70, 63, 105, 66, 107], [336, 296, 334, 293, 300], [33, 246, 161, 160, 159, 158, 157, 173, 133, 155, 154, 153, 145, 144, 163, 7, 33], [362, 398, 384, 385, 386, 387, 388, 466, 263, 249, 390, 373, 374, 380, 381, 382, 362], [168, 6, 197, 195, 5], [98, 97, 2, 326, 327], [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146, 61], [78, 13, 308]];

export class Vidrio {
  constructor(lienzo) { this.c = lienzo; this.x = lienzo.getContext('2d'); this.fondo = null; this.promedio = Array.from({ length: CARA_MEDIA.length / 2 }, (_, i) => [CARA_MEDIA[i * 2] / 1000, CARA_MEDIA[i * 2 + 1] / 1000]); }
  /** Ajusta el lienzo. Devuelve true si cambió de tamaño */
  mide() { const { clientWidth: W, clientHeight: H } = this.c, d = Math.min(devicePixelRatio || 1, 2); if (W === this.W && H === this.H && d === this.d) return false; Object.assign(this, { W, H, d }); this.c.width = Math.round(W * d); this.c.height = Math.round(H * d); return true; }
  limpia() { this.x.setTransform(this.d, 0, 0, this.d, 0, 0); this.x.clearRect(0, 0, this.W, this.H); }

  /* ---------- dónde cae cada cosa ---------- */
  /** La imagen llena el vidrio */
  llena(w, h) { const k = Math.max(this.W / w, this.H / h); return { k, ox: (this.W - w * k) / 2, oy: (this.H - h * k) / 2 }; }
  /** La cara queda al centro y del tamaño justo para medirla. Si la foto viene muy recortada se aleja, y los bordes se rellenan (ver difumina) */
  centra(w, h, p) { const { W, H } = this, l = this.llena(w, h), a = p[234], b = p[454], c = Math.hypot((a.x - b.x) * w, (a.y - b.y) * h), al = Math.hypot((p[10].x - p[152].x) * w, (p[10].y - p[152].y) * h), k = Math.max(l.k * .55, Math.min(.40 * W / c, .45 * H / al)), cx = (a.x + b.x) / 2 * w, cy = (p[10].y + p[152].y) / 2 * h; const borde = (v, L, l) => (l >= L ? acota(v, L - l, 0) : v); return { k, ox: borde(W / 2 - cx * k, W, w * k), oy: borde(H * .455 - cy * k, H, h * k) }; }
  /** Prepara la foto con los bordes desvanecidos y una versión borrosa de fondo, para cuando no alcanza a llenar el vidrio */
  static difumina(img, w, h) {
    const c = document.createElement('canvas'), m = document.createElement('canvas'), q = Math.min(1, 1100 / Math.max(w, h)); c.width = w * q; c.height = h * q; const x = c.getContext('2d'); x.drawImage(img, 0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-in';
    for (const [a, b] of [[c.width, 0], [0, c.height]]) { const g = x.createLinearGradient(0, 0, a, b); g.addColorStop(0, 'transparent'); g.addColorStop(.13, '#000'); g.addColorStop(.87, '#000'); g.addColorStop(1, 'transparent'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); }
    m.width = 9; m.height = Math.max(4, Math.round(9 * h / w)); m.getContext('2d').drawImage(img, 0, 0, m.width, m.height); return { nitida: c, borrosa: m };
  }
  /** Fija la imagen, su encuadre y si va como espejo; desde aquí P(i) dice dónde está el punto i en el vidrio */
  pon({ img, w, h, espejo, e, puntos, dif = null }) { Object.assign(this, { img, w, h, espejo, e, dif }); const { k, ox, oy } = e, X = v => (espejo ? this.W - v : v); this.P = puntos ? i => [X(puntos[i].x * w * k + ox), puntos[i].y * h * k + oy] : null; this.n = puntos?.length || 0; }
  imagen(brillo = 1) { const { x, img, w, h, e, espejo, W, H } = this; x.save(); if (espejo) { x.translate(W, 0); x.scale(-1, 1); } const corta = this.dif && (e.ox > .5 || e.oy > .5 || e.ox + w * e.k < W - .5 || e.oy + h * e.k < H - .5); if (corta) { const l = this.llena(w, h), z = 1.25; x.imageSmoothingQuality = 'high'; x.drawImage(this.dif.borrosa, W / 2 - w * l.k * z / 2, H / 2 - h * l.k * z / 2, w * l.k * z, h * l.k * z); } x.drawImage(corta ? this.dif.nitida : img, e.ox, e.oy, w * e.k, h * e.k); x.restore(); if (brillo < 1) { x.fillStyle = `rgb(6 11 26 / ${1 - brillo})`; x.fillRect(0, 0, W, H); } }

  /* ---------- trazos ---------- */
  raya(L, g, color, alfa = 1) { const { x } = this; x.globalAlpha = alfa; x.beginPath(); L.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.lineWidth = g; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = color; x.stroke(); x.globalAlpha = 1; }
  /** Una cota: la línea crece desde el centro y termina en dos topes */
  cota(a, b, color, t) { if (t <= 0) return; const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], k = sale(t), p = [m[0] + (a[0] - m[0]) * k, m[1] + (a[1] - m[1]) * k], q = [m[0] + (b[0] - m[0]) * k, m[1] + (b[1] - m[1]) * k], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * 7, ny = (b[0] - a[0]) / l * 7; for (const [g, c] of [[5, 'rgb(5 9 22 / .55)'], [2.4, color]]) { this.raya([p, q], g, c); for (const r of [p, q]) this.raya([[r[0] - nx, r[1] - ny], [r[0] + nx, r[1] + ny]], g, c); } }
  /** El láser: un poste de barbero acostado que baja por la cara */
  laser(y, t, alfa = 1) {
    const { x, W } = this, g = 7; x.save(); x.globalAlpha = alfa; const h = x.createLinearGradient(0, y - 90, 0, y); h.addColorStop(0, 'rgb(150 185 255 / 0)'); h.addColorStop(1, 'rgb(170 200 255 / .34)'); x.fillStyle = h; x.fillRect(0, y - 90, W, 90); x.shadowColor = '#FFFFFF'; x.shadowBlur = 18; x.fillStyle = '#fff'; x.fillRect(0, y - g / 2, W, g); x.shadowBlur = 0; x.beginPath(); x.rect(0, y - g / 2, W, g); x.clip();
    const an = 11, mueve = (t * .07) % (an * 4); for (let i = -2, c = 0; i * an * 2 < W + 80; i++, c++) { x.fillStyle = i % 2 ? '#1B489E' : '#D01F27'; const a = i * an * 2 + mueve; x.beginPath(); x.moveTo(a, y + g); x.lineTo(a + an, y + g); x.lineTo(a + an + 12, y - g); x.lineTo(a + 12, y - g); x.fill(); } x.restore();
  }
  /** Los 478 puntos, la malla y las cotas. t = milisegundos desde que parte el láser; Infinity = ya terminó */
  medicion(t, malla = []) {
    const { x, P, n } = this, arr = P(10), aba = P(152), s = Math.hypot(P(454)[0] - P(234)[0], P(454)[1] - P(234)[1]), y0 = arr[1] - .16 * s, y1 = aba[1] + .10 * s, fin = t === Infinity, y = fin ? 1e6 : y0 + (y1 - y0) * suave(t / BAJA), cuando = v => { let a = 0, b = 1; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (suave(m) < (v - y0) / (y1 - y0)) a = m; else b = m; } return b * BAJA; };
    if (!fin && malla.length) { x.lineWidth = .8; x.strokeStyle = '#CFE0FF'; for (let q = 0; q < 4; q++) { x.globalAlpha = .62 - q * .15; x.beginPath(); for (const { start, end } of malla) { const a = P(start), b = P(end), d = (y - (a[1] + b[1]) / 2) / (.30 * s); if (d >= q / 4 && d < (q + 1) / 4) { x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); } } x.stroke(); } x.globalAlpha = 1; }
    x.fillStyle = '#fff'; for (let i = 0; i < n; i++) { const p = P(i), d = (y - p[1]) / s; if (d < 0) continue; const v = fin ? 0 : Math.exp(-d * 7), g = 1.1 + v * 1.5; x.globalAlpha = .30 + v * .7; x.fillRect(p[0] - g / 2, p[1] - g / 2, g, g); } x.globalAlpha = 1;
    const ya = {}, largo = fin ? 1 : (t - BAJA + 150) / 520; if (largo > 0) { const k = sale(largo), b = [arr[0] + (aba[0] - arr[0]) * k, arr[1] + (aba[1] - arr[1]) * k]; x.save(); x.setLineDash([5, 6]); this.raya([arr, b], 2, COLOR.largo, .9); x.restore(); const v = [(aba[0] - arr[0]) / (aba[1] - arr[1] || 1), 0]; this.raya([[arr[0] - 9, arr[1] + 9 * v[0]], [arr[0] + 9, arr[1] - 9 * v[0]]], 2.4, COLOR.largo); if (k > .96) this.raya([[aba[0] - 9, aba[1] + 9 * v[0]], [aba[0] + 9, aba[1] - 9 * v[0]]], 2.4, COLOR.largo); ya.largo = true; }
    for (const [id, a, b] of LINEAS) { const A = P(a), B = P(b), k = fin ? 1 : (t - cuando((A[1] + B[1]) / 2)) / TRAZA; this.cota(A, B, COLOR[id], k); if (k > .4) ya[id] = true; if (id === 'mandibula' && k > 0) for (const [m, arriba] of [[a, 234], [b, 454]]) { const o = P(m), u = P(152), w = P(arriba); let i = Math.atan2(u[1] - o[1], u[0] - o[0]), f = Math.atan2(w[1] - o[1], w[0] - o[0]), d = f - i; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; x.beginPath(); x.arc(o[0], o[1], .10 * s, i, i + d * acota(k), d < 0); x.lineWidth = 2; x.strokeStyle = COLOR.mandibula; x.stroke(); } }
    if (!fin) { const a = 1 - acota((t - BAJA + 100) / 380); if (a > 0) this.laser(Math.min(y, y1), t, a); } return ya;
  }
  /** Dónde va cada rótulo: al lado derecho de su cota; el del largo, arriba */
  rotulos() { const { P, W } = this, r = {}; for (const [id, a, b] of LINEAS) { const p = P(a)[0] > P(b)[0] ? P(a) : P(b); r[id] = [Math.min(p[0] + 13, W - 92), p[1]]; } r.largo = [P(10)[0], P(10)[1] - 26]; return r; }

  /* ---------- escenas ---------- */
  /** Espera: el sillón vacío reflejado y una cara promedio rayada encima */
  espera(t = Infinity) {
    const { x, W, H, fondo } = this; this.limpia(); if (fondo) { const k = Math.max(W / (fondo.width * .42), H / (fondo.height * 1.0)), w = fondo.width * k, h = fondo.height * k; x.drawImage(fondo, W / 2 - w * .50, H * .52 - h * .50, w, h); } x.fillStyle = 'rgb(7 12 28 / .60)'; x.fillRect(0, 0, W, H);
    const s = Math.min(W * .44, H * .335), q = this.promedio; this.P = i => [W / 2 + q[i][0] * s, H * .25 + q[i][1] * s]; this.n = q.length; const g = x.createRadialGradient(W / 2, H * .42, s * .2, W / 2, H * .42, s * 1.1); g.addColorStop(0, 'rgb(7 12 28 / .55)'); g.addColorStop(1, 'rgb(7 12 28 / 0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); for (const L of TRAZOS) if (L !== TRAZOS[1]) this.raya(L.map(this.P), 1.8, '#fff', .85); this.raya(craneoEntero().map(([u, v]) => [W / 2 + u * s, H * .25 + v * s]), 1.8, '#fff', .85); return this.medicion(t);
  }
  /** En vivo: el óvalo donde va la cara y el contorno que la sigue */
  guia(ok, cara, justo) {
    const { x, W, H } = this, w = justo, h = w * 1.34, cy = H * .45; x.save(); x.beginPath(); x.rect(0, 0, W, H); x.moveTo(W / 2 + w * .66, cy); x.ellipse(W / 2, cy, w * .66, h * .66, 0, 0, 7, true); x.fillStyle = 'rgb(6 11 26 / .42)'; x.fill('evenodd'); x.beginPath(); x.ellipse(W / 2, cy, w * .66, h * .66, 0, 0, 7); x.setLineDash(ok ? [] : [9, 9]); x.lineWidth = ok ? 4 : 2.5; x.strokeStyle = '#fff'; x.globalAlpha = ok ? 1 : .8; x.stroke(); x.restore();
    if (cara) { this.raya([...TRAZOS[0], ...TRAZOS[1].slice(1, -1).reverse()].map(this.P).concat([this.P(234)]), 1.6, '#fff', .75); for (const [id, a, b] of LINEAS) this.raya([this.P(a), this.P(b)], 1.6, COLOR[id], .85); }
  }
}
