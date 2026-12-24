// De 478 puntos de una cara a un tipo de rostro. Aquí no hay pantalla ni cámara: solo cuentas, para poder probarlas.
import { MEDIDAS, MEDIA, DESV, POR_GRADO, INCLINACION, CONTORNO, RASGO_MEDIA, RASGO_DESV, PESOS, PERCENTILES } from './visagismo-datos.js';

/** Números de los puntos de MediaPipe que se usan para medir */
export const PUNTO = { arriba: 10, menton: 152, nariz: 1, sien: [54, 284], pomulo: [234, 454], mandibula: [58, 288], bajoPomulo: [93, 323], bajoMandibula: [136, 365], ladoMenton: [150, 379], puntaMenton: [148, 377] };
const largo = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), grados = r => r * 180 / Math.PI;
/** Ángulo en b, entre a y c */
const angulo = (a, b, c) => { const u = [a[0] - b[0], a[1] - b[1]], w = [c[0] - b[0], c[1] - b[1]]; return grados(Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1]) / Math.hypot(...u) / Math.hypot(...w))))); };

/** Hacia dónde mira la cabeza, en grados: giro (a los lados), incl (positivo = mentón abajo) y ladeo (oreja al hombro) */
export function pose(m) { return { giro: grados(Math.atan2(m[8], m[10])), incl: grados(Math.asin(Math.max(-1, Math.min(1, -m[9] / Math.hypot(m[8], m[9], m[10]))))), ladeo: grados(Math.atan2(m[1], m[5])) }; }

/**
 * Qué tan lejos estaba la cámara, en anchos de cara. De cerca la cara se ve más larga de lo que es: las orejas quedan más lejos que la nariz.
 * lente = distancia focal equivalente a 35 mm. 25 es "tan lejos que ya no importa", como las fotos de la referencia.
 */
export const distancia = (anchoCara, ladoCorto, lente = 25.7) => Math.min(25, 2.1 * lente / 24 * ladoCorto / anchoCara);

/** Endereza la cara, le quita la perspectiva y la deja con los pómulos de ancho 1. El origen queda arriba de la frente, al centro; y crece hacia abajo */
export function endereza(p, w, h, lejos = 25) {
  const q = p.map(o => [o.x * w, o.y * h, o.z * w]), [I, D] = PUNTO.pomulo, W = largo(q[I], q[D]), c = q[PUNTO.nariz];
  const s = q.map(([x, y, z]) => { const k = 1 + z / W / lejos; return [(x - c[0]) * k, (y - c[1]) * k]; }), a = Math.atan2(s[D][1] - s[I][1], s[D][0] - s[I][0]), W2 = largo(s[I], s[D]), C = Math.cos(a), S = Math.sin(a);
  const r = s.map(([x, y]) => [(x * C + y * S) / W2, (y * C - x * S) / W2]), mx = (r[I][0] + r[D][0]) / 2, my = r[PUNTO.arriba][1]; return r.map(([x, y]) => [x - mx, y - my]);
}

/** Las siete medidas de una cara enderezada, en el orden de MEDIDAS. Con la inclinación se compensa lo que falsea tener el mentón arriba o abajo */
export function mide(c, incl = INCLINACION) {
  const P = PUNTO, ancho = largo(c[P.pomulo[0]], c[P.pomulo[1]]), dos = f => (f(0) + f(1)) / 2, entre = par => largo(c[par[0]], c[par[1]]) / ancho;
  const v = [
    largo(c[P.arriba], c[P.menton]) / ancho,                                                          // largo
    entre(P.sien),                                                                                    // frente
    entre(P.mandibula),                                                                               // mandibula
    dos(i => angulo(c[P.menton], c[P.mandibula[i]], c[P.pomulo[i]])),                                 // angulo
    dos(i => angulo(c[P.bajoPomulo[i]], c[P.mandibula[i]], c[P.bajoMandibula[i]])),                   // esquina
    entre(P.puntaMenton),                                                                             // menton
    angulo(c[P.ladoMenton[0]], c[P.menton], c[P.ladoMenton[1]]),                                      // punta
  ]; return v.map((x, i) => x - (incl - INCLINACION) * POR_GRADO[i]);
}

/** El punto del otro lado de la cara */
const ENFRENTE = { 10: 10, 338: 109, 297: 67, 332: 103, 284: 54, 251: 21, 389: 162, 356: 127, 454: 234, 323: 93, 361: 132, 288: 58, 397: 172, 365: 136, 379: 150, 378: 149, 400: 176, 377: 148, 152: 152 };
/** Todo lo que mira el clasificador: las siete medidas, el contorno (promedio de los dos lados) y la inclinación */
export const rasgos = (c, incl = INCLINACION) => [...mide(c, incl), ...CONTORNO.flatMap(i => { const a = c[i], b = c[ENFRENTE[i]]; return [(a[0] - b[0]) / 2, -(a[1] + b[1]) / 2]; }), incl];

/** De cada 100 personas, cuántas tienen esta medida más chica */
export function percentil(i, v) { const q = PERCENTILES[i]; if (v <= q[0]) return 1; for (let k = 1; k < q.length; k++) if (v <= q[k]) return Math.max(1, Math.min(99, Math.round(5 * (k - 1 + (v - q[k - 1]) / (q[k] - q[k - 1] || 1))))); return 99; }

/** El tipo de rostro. v = lo que devuelve rasgos() */
export function clasifica(v) {
  const z = MEDIDAS.map((_, i) => (v[i] - MEDIA[i]) / DESV[i]), q = v.map((x, i) => (x - RASGO_MEDIA[i]) / RASGO_DESV[i]), puntos = Object.entries(PESOS).map(([tipo, { parte, pesos }]) => [tipo, Math.exp(pesos.reduce((s, w, i) => s + w * q[i], parte))]);
  // Diamante no está en las fotos clasificadas: es una regla. Frente y mandíbula angostas a la vez, frente a la población
  const angosta = -(z[1] + z[2]) / 2; if (z[1] < -.2 && z[2] < -.2 && angosta > .6) puntos.push(['diamante', Math.max(...puntos.map(p => p[1])) * (.8 + angosta * .5)]);
  const total = puntos.reduce((s, p) => s + p[1], 0), tipos = puntos.map(([tipo, p]) => ({ tipo, parte: p / total })).sort((a, b) => b.parte - a.parte);
  return { tipos, medidas: Object.fromEntries(MEDIDAS.map((k, i) => [k, { valor: v[i], de100: percentil(i, v[i]) }])) };
}

/** La mediana de varias mediciones: una mala no cambia el resultado */
export const mediana = L => L[0].map((_, i) => { const s = L.map(v => v[i]).sort((a, b) => a - b), n = s.length; return n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2; });
