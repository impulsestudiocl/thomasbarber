// El espejo: cómo se quiebra, cómo refleja la barbería y cómo cae.
// Todo el espejo es UNA sola malla y se dibuja de una vez; el movimiento de cada pedazo lo calcula la tarjeta gráfica.
import { programa, COLOR } from './gl.js';

const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const GROSOR = .013;

/** Agrega un pedazo (polígono) a la lista de vértices: cara, reverso y canto */
function pedazo(V, P, S) {
  let A = 0, cx = 0, cy = 0; const n = P.length;
  for (let i = 0; i < n; i++) { const [x0, y0] = P[i], [x1, y1] = P[(i + 1) % n], k = x0 * y1 - x1 * y0; A += k; cx += (x0 + x1) * k; cy += (y0 + y1) * k; }
  if (Math.abs(A) < 1e-5) return; cx /= 3 * A; cy /= 3 * A; if (A < 0) P = P.slice().reverse();
  let r = 9; for (let i = 0; i < n; i++) { const [x0, y0] = P[i], [x1, y1] = P[(i + 1) % n], l = Math.hypot(x1 - x0, y1 - y0) || 1; r = Math.min(r, Math.abs((x1 - x0) * (cy - y0) - (y1 - y0) * (cx - x0)) / l); }
  const s = S(cx, cy, P), v = (x, y, z, nx, ny, nz, e, t) => V.push(x - cx, y - cy, z, nx, ny, nz, cx, cy, ...s, e, t);
  for (let i = 0; i < n; i++) {
    const [x0, y0] = P[i], [x1, y1] = P[(i + 1) % n], l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = (y1 - y0) / l, ny = -(x1 - x0) / l, g = -GROSOR;
    v(cx, cy, 0, 0, 0, 1, r, 0); v(x0, y0, 0, 0, 0, 1, 0, 0); v(x1, y1, 0, 0, 0, 1, 0, 0);
    v(cx, cy, g, 0, 0, -1, r, 2); v(x1, y1, g, 0, 0, -1, 0, 2); v(x0, y0, g, 0, 0, -1, 0, 2);
    v(x0, y0, 0, nx, ny, 0, 0, 1); v(x0, y0, g, nx, ny, 0, 0, 1); v(x1, y1, 0, nx, ny, 0, 0, 1); v(x1, y1, 0, nx, ny, 0, 0, 1); v(x0, y0, g, nx, ny, 0, 0, 1); v(x1, y1, g, nx, ny, 0, 0, 1);
  }
}
function recorta(P, a) { // deja el polígono dentro del espejo
  for (const [e, l, s] of [[0, a, 1], [0, -a, -1], [1, 1, 1], [1, -1, -1]]) {
    const o = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], dp = s * (l - p[e]), dq = s * (l - q[e]); if (dp >= 0) o.push(p); if (dp * dq < 0) { const t = dp / (dp - dq); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }
    P = o; if (P.length < 3) return null;
  }
  return P;
}
/** Quiebre real de un vidrio: rayos que salen del golpe cruzados por anillos irregulares */
export function quiebra(a, golpe, semilla = 11) {
  const z = azar(semilla), V = [], n = a > 1 ? 19 : 17, m = [0, .045, .11, .20, .33, .50, .74, 1.08, 1.6, 2.4, 4], K = []; let ang = z() * .3;
  const G = Array.from({ length: n }, (_, i) => (i + (z() - .5) * .62) / n * Math.PI * 2 + ang);
  for (let i = 0; i < n; i++) { K.push([]); let g = G[i]; for (let j = 0; j < m.length; j++) { g += (z() - .5) * .075 / (1 + j * .25); const r = j ? m[j] * (1 + (z() - .5) * .34) : 0; K[i].push([golpe[0] + Math.cos(g) * r, golpe[1] + Math.sin(g) * r]); } }
  const S = (x, y, P) => { // cuándo se suelta y sus tres números al azar
    const primera = a > .85 ? Math.max(...P.map(p => p[0])) > .05 * a : Math.min(...P.map(p => p[1])) < -.22, h = (y + 1) / 2; return [(primera ? 0 : 2) + .06 + h * .34 + z() * .12, z() * 2 - 1, z() * 2 - 1, z()]; };
  let N = 0; for (let i = 0; i < n; i++) { const A = K[i], B = K[(i + 1) % n]; let j = 0; while (j < m.length - 1) {
    const salta = j > 1 && j < 8 && z() < .34 ? 2 : 1, f = Math.min(m.length - 1, j + salta), P = []; for (let k = j; k <= f; k++) P.push(A[k]); for (let k = f; k >= j; k--) if (k || j) P.push(B[k]);
    const partes = salta === 1 && j > 3 && z() < .30 ? [[P[0], P[1], P[2]], [P[0], P[2], P[3]]] : [P];
    for (const q of partes) { const c = recorta(q, a); if (c) { pedazo(V, c, S); N++; } } j = f; } }
  return { datos: new Float32Array(V), pedazos: N };
}
/** Un solo pedazo grande, para los servicios */
export function trozo(P) { const V = []; pedazo(V, P, () => [99, 0, 0, .5]); return { datos: new Float32Array(V), pedazos: 1 }; }

const VERTICE = `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aC; layout(location=3) in vec4 aS; layout(location=4) in vec2 aE;
uniform mat4 uVP, uM; uniform float uT, uG, uFondo; uniform vec2 uGolpe, uLuz; uniform bool uSombra;
out vec3 vP, vN; out vec2 vO; out vec4 vE; out float vH;
vec3 gira(vec3 v, vec3 k, float a){ float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1. - c); }
void main(){
  vec2 d = aC - uGolpe; float l = length(d) + 1e-4, k = smoothstep(l * .30, l * .30 + .16, uG), t = max(0., uT - aS.x);
  vec3 e1 = normalize(vec3(aS.y, aS.z, .15)), e2 = normalize(vec3(1., aS.y * .75, aS.z * .55)); float a1 = k * (.006 + .026 * aS.w), a2 = t * (1.1 + 2.7 * aS.w) * (.35 + t);
  vec3 p = gira(gira(aP, e1, a1), e2, a2), n = gira(gira(aN, e1, a1), e2, a2);
  p += vec3(aC, 0.) + vec3(d / l * k * .004 + vec2(aS.y * .28 * t, -1.95 * t * t), t * (.12 + 1.0 * aS.w) + k * .014 * aS.w);
  p = (uM * vec4(p, 1.)).xyz; n = mat3(uM) * n; vO = aC + aP.xy; vE = vec4(aE, k, aS.w); vH = p.z - uFondo;
  if (aE.y > .5 && k < .02) p.z -= .02;                                                            // vidrio sano: sin costuras a la vista
  if (uSombra) { p.xy += uLuz * vH; p.z = uFondo; if (aE.y == 1.) p = vec3(9.); }
  vP = p; vN = n; gl_Position = uVP * vec4(p, 1.);
}`;
const PIXEL = `
in vec3 vP, vN; in vec2 vO; in vec4 vE; in float vH; out vec4 o;
uniform sampler2D uFrente, uSala, uLogo; uniform vec3 uOjo; uniform vec4 uCaja; uniform vec2 uMira; uniform float uK, uTubos, uPelo, uLetras; uniform bool uSombra;
${COLOR}
vec3 cuarto(vec3 R){                                                // qué parte de la barbería se ve en esa dirección
  vec3 d = vec3((R.xy + uMira * R.z) * uK, R.z); vec2 q = d.xy / max(d.z, .001), uv = vec2(q.x / .72654, -q.y / .54491) * .5 + .5, b = min(uv, 1. - uv);
  float w = d.z > 0. ? smoothstep(0., .05, min(b.x, b.y)) : 0.; vec3 c = texture(uFrente, clamp(uv, 0., 1.)).rgb;
  if (w < 1.) c = mix(pantalla(pelicula(lineal(textureLod(uSala, esfera(normalize(d)), 0.).rgb))), c, w);
  return c;
}
void main(){
  if (uSombra) { float b = .012 + .16 * vH; o = vec4(0., 0., 0., (.46 - .16 * min(vH, 1.5)) * smoothstep(0., b, vE.x)); return; }
  vec3 N = normalize(vN), I = normalize(vP - uOjo), L = normalize(vec3(-.35, .75, .55)), c; float px = fwidth(vE.x), li = dot(N, L);
  if (vE.y > 1.5) c = vec3(.115, .125, .145) * (.55 + .75 * max(li, 0.)) + .10 * pow(max(dot(reflect(I, N), L), 0.), 12.);            // reverso pintado
  else if (vE.y > .5) { float f = pow(abs(dot(N, L)), 1.5); c = mix(vec3(.05, .15, .17), vec3(.62, .84, .84), f * (.35 + .65 * vE.w)); }   // canto del vidrio
  else {
    c = cuarto(reflect(I, N)) * uTubos; vec2 m = (vO - uCaja.xy) / uCaja.zw * .5 + .5; m.y = 1. - m.y;
    if (uLetras > 0. && all(greaterThan(m, vec2(0.))) && all(lessThan(m, vec2(1.)))) {                                                 // el logo, pegado sobre el vidrio
      vec2 s = texture(uLogo, m + vec2(-.0035, -.006)).rg, t = texture(uLogo, m).rg; float q = 1. - uPelo;
      c *= 1. - .5 * max(s.r, s.g * q) * uLetras; c = mix(c, vec3(.965, .97, .975) * (.35 + .65 * uTubos) * (.93 + .07 * m.y), max(t.r, t.g * q) * uLetras);
    }
    float h = 1. - smoothstep(px * .4, px * 1.9, vE.x), s = smoothstep(px * 1.5, px * 2.5, vE.x) * (1. - smoothstep(px * 2.5, px * 5., vE.x));
    c = mix(c * (1. - .30 * s * vE.z), vec3(.78, .92, .95) * (.30 + .70 * fract(vE.w * 7.3)), h * vE.z * .85);
  }
  o = vec4(c, 1.);
}`;

export class Espejo {
  constructor(gl) { this.gl = gl; this.prog = programa(gl, VERTICE, PIXEL); }
  malla({ datos, pedazos }) {
    const gl = this.gl, vao = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, datos, gl.STATIC_DRAW);
    let o = 0; [3, 3, 2, 4, 2].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 56, o); o += n * 4; }); gl.bindVertexArray(null); return { vao, b, n: datos.length / 14, pedazos };
  }
  borra(m) { this.gl.deleteBuffer(m.b); this.gl.deleteVertexArray(m.vao); }
}
