// Todo lo que se dibuja en vivo. La escena depende SOLO del scroll (y un poco del cursor): si nada cambia, no se dibuja nada.
import { acota, mezcla, suave, pista, textura, por, mueve, escala, giraX, giraY, giraZ, junta, refleja, camara } from './gl.js';
import { Espejo, quiebra, trozo } from './espejo.js';
import { Taller } from './herramienta.js';

const D = 3, FONDO = -.42, UNO = escala(1), RAD = Math.PI / 180;
/** Momentos de la historia, medidos en pantallas de scroll */
export const HITOS = { golpe: .55, cae1: .95, lee1: 1.95, cae2: 2.55, lee2: 3.55, servicios: [4.15, 5.55, 6.95], fin: 8.05 };
const LARGO = .62;                                                              // cuánto demora en cambiar de un servicio a otro
const TIEMPO = pista([HITOS.golpe, 0], [HITOS.cae1, .02], [HITOS.lee1, 1.75], [HITOS.cae2, 1.98], [HITOS.lee2, 3.75]), GRIETA = x => 3.4 * acota((x - HITOS.golpe) / .30) ** 1.6;
const TROZOS = [
  [[-.50, .60], [-.05, .74], [.44, .52], [.56, -.06], [.20, -.70], [-.10, -.80], [-.58, -.22]],
  [[-.40, .72], [.30, .62], [.60, .18], [.46, -.48], [-.02, -.76], [-.52, -.40], [-.60, .20]],
  [[-.60, .42], [-.12, .72], [.52, .60], [.58, .02], [.34, -.62], [-.22, -.74], [-.46, -.30]]];

export class Escena {
  static async crea(lienzo) {
    const gl = lienzo.getContext('webgl2', { alpha: true, antialias: true, stencil: true, depth: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false });
    if (!gl) throw new Error('sin WebGL2');
    const e = new Escena(); e.gl = gl; e.lienzo = lienzo; e.espejo = new Espejo(gl); e.taller = new Taller(gl); e.cursor = [0, 0]; e.tubos = 0;
    const r = f => new URL(`../img/${f}`, import.meta.url).href;
    [e.tFrente, e.tSala, e.tLogo, e.tLuz] = await Promise.all([textura(gl, r('frente.webp'), { mip: true }), textura(gl, r('sala.webp'), { repite: true }), textura(gl, r('logo-mascara.webp'), { mip: true }), textura(gl, r('luz.webp'), { repite: true }), ...['tijera', 'maquina', 'navaja'].map(n => e.taller.carga(n))]);
    e.trozos = TROZOS.map(P => e.espejo.malla(trozo(P))); return e;
  }
  /** Tamaño en píxeles reales; el quiebre se recalcula solo si cambia la forma de la pantalla */
  mide(w, h, dpr) {
    const W = Math.round(w * dpr), H = Math.round(h * dpr); if (this.lienzo.width !== W || this.lienzo.height !== H) { this.lienzo.width = W; this.lienzo.height = H; this.gl.viewport(0, 0, W, H); }
    const a = w / h; if (Math.abs(a - (this.a || 0)) < .004) return; this.a = a; const v = this.vertical = a < .85;
    this.VP = camara(a, D); this.golpe = v ? [.16, -.30] : [Math.min(.62, a * .36), -.20]; const m = quiebra(a, this.golpe); if (this.malla) this.espejo.borra(this.malla); this.malla = this.espejo.malla(m); if (this.sano) this.espejo.borra(this.sano); this.sano = this.espejo.malla(trozo([[-a, -1], [a, -1], [a, 1], [-a, 1]]));
    const an = v ? a * .90 : Math.min(.90, a * .60); this.logo = [0, v ? .16 : .06, an, an * 752 / 828];                                         // centro y medio tamaño del logo en el espejo
    this.K = D * (v ? .50 : Math.min(.46, .715 / a)); this.mira = v ? [0, -.02] : [0, .03];
  }
  /* ---------- dibujo ---------- */
  empieza() { const gl = this.gl; gl.disable(gl.STENCIL_TEST); gl.disable(gl.BLEND); gl.colorMask(true, true, true, true); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); }
  textura(u, t, n) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, n); }
  vidrio(malla, M, { t = 0, g = 0, pelo = 0, letras = 1, sombra = true, marca = false, mira = [0, 0] }) {
    const gl = this.gl, { p, u } = this.espejo.prog; gl.useProgram(p); gl.bindVertexArray(malla.vao); gl.uniformMatrix4fv(u.uVP, false, this.VP); gl.uniformMatrix4fv(u.uM, false, M);
    this.textura(u.uFrente, this.tFrente, 0); this.textura(u.uSala, this.tSala, 1); this.textura(u.uLogo, this.tLogo, 2);
    gl.uniform1f(u.uT, t); gl.uniform1f(u.uG, g); gl.uniform1f(u.uFondo, FONDO); gl.uniform2f(u.uGolpe, ...this.golpe); gl.uniform2f(u.uLuz, this.vertical ? .22 : .50, -.42); gl.uniform3f(u.uOjo, 0, 0, D); gl.uniform4f(u.uCaja, ...this.logo); gl.uniform2f(u.uMira, this.mira[0] + mira[0] - this.cursor[0] * .022, this.mira[1] + mira[1] + this.cursor[1] * .016);
    gl.uniform1f(u.uK, this.K); gl.uniform1f(u.uTubos, this.tubos); gl.uniform1f(u.uPelo, pelo); gl.uniform1f(u.uLetras, letras);
    if (sombra) { gl.uniform1i(u.uSombra, 1); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.drawArrays(gl.TRIANGLES, 0, malla.n); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); }
    gl.uniform1i(u.uSombra, 0); if (marca) { gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.ALWAYS, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); }
    gl.drawArrays(gl.TRIANGLES, 0, malla.n); if (marca) gl.disable(gl.STENCIL_TEST);
  }
  /** Dibuja una herramienta y, si hay un plano de espejo, primero su reflejo dentro de él */
  herramienta(nombre, M, { giro = [0, 0, 0, 0], plano = null, alfa = 1, letras = 0, brillo = 1.7 }) {
    const gl = this.gl, { p, u } = this.taller.prog, z = this.taller.pieza[nombre]; gl.useProgram(p); gl.bindVertexArray(z.vao); gl.enable(gl.CULL_FACE); gl.uniformMatrix4fv(u.uVP, false, this.VP); gl.uniformMatrix4fv(u.uM, false, M); gl.uniform1f(u.uE, z.e); gl.uniform4f(u.uGiro, ...giro); gl.uniform4f(u.uCaja, ...this.logo); gl.uniform3f(u.uOjo0, 0, 0, D);
    this.textura(u.uLuzT, this.tLuz, 0); this.textura(u.uLogo, this.tLogo, 2);
    if (plano && alfa > 0) {
      const R = refleja(...plano), o = [R[8] * D + R[12], R[9] * D + R[13], R[10] * D + R[14]]; gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP); gl.frontFace(gl.CW); if (alfa < 1) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); }
      gl.uniformMatrix4fv(u.uR, false, R); gl.uniform3f(u.uOjo, ...o); gl.uniform1f(u.uAlfa, alfa); gl.uniform1f(u.uLetras, letras); gl.uniform1f(u.uBrillo, brillo * .82); gl.drawElements(gl.TRIANGLES, z.n, gl.UNSIGNED_SHORT, 0); gl.frontFace(gl.CCW); gl.disable(gl.STENCIL_TEST); gl.disable(gl.BLEND);
    }
    if (plano) gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(u.uR, false, UNO); gl.uniform3f(u.uOjo, 0, 0, D); gl.uniform1f(u.uAlfa, 1); gl.uniform1f(u.uLetras, 0); gl.uniform1f(u.uBrillo, brillo); gl.drawElements(gl.TRIANGLES, z.n, gl.UNSIGNED_SHORT, 0); gl.disable(gl.CULL_FACE);
  }
  /** El espejo grande: entero mientras nadie lo toca, en pedazos desde el golpe */
  grande(t, g, o = {}) {
    const gl = this.gl; if (t < .06) { this.vidrio(this.sano, UNO, { ...o, sombra: false }); gl.clear(gl.DEPTH_BUFFER_BIT); }
    if (g > 0) this.vidrio(this.malla, UNO, { ...o, t, g, sombra: t >= .06 });
  }
  /* ---------- la historia: x = pantallas de scroll ---------- */
  historia(x) {
    this.empieza(); const { golpe, lee2, servicios: s, fin } = HITOS;
    if (x < lee2 + .02) { const g = GRIETA(x); this.grande(TIEMPO(x), g, { marca: x < golpe + .4 }); if (x > .04 && x < golpe + .45) this.tijeraQueGolpea(x, g); }
    if (x > s[0] - LARGO) for (let i = 0; i < 3; i++) { const a = s[i], b = i < 2 ? s[i + 1] : fin + .3; if (x > a - LARGO && x < b) this.servicio(i, x, a, b); }
  }
  tijeraQueGolpea(x, g) {
    const { golpe } = HITOS, v = this.vertical, k = suave(.02, golpe, x), vuelve = suave(golpe, golpe + .42, x), e = v ? .052 : .060, lejos = (1 - k) ** 1.25 + vuelve ** 1.5 * 1.15;
    // punta de la tijera (en el modelo) puesta exactamente en el punto del golpe
    const G = junta(giraY((v ? 26 : 34) * RAD), giraX(-(58 - 10 * k) * RAD), giraZ((13 + 9 * lejos) * RAD), escala(e)), p = [1.98, 8.72, 0], P = [0, 1, 2].map(i => G[i] * p[0] + G[4 + i] * p[1] + G[8 + i] * p[2]);
    const M = por(mueve(this.golpe[0] - P[0] + lejos * (v ? .5 : .95), this.golpe[1] - P[1] - lejos * 1.35, .012 - P[2] + lejos * .55), G);
    this.herramienta('tijera', M, { plano: [[0, 0, 0], [0, 0, 1]], alfa: 1 - acota(g / .8), letras: 1, giro: [0, .9, lejos * .10, -lejos * .10] });
  }
  servicio(i, x, a, b) {
    const v = this.vertical, entra = acota((x - (a - LARGO)) / LARGO), sale = acota((x - (b - LARGO)) / LARGO), quieto = acota((x - a) / (b - LARGO - a)), cae = 2.5 * (1 - entra) ** 2.2 - 2.7 * sale ** 2 - .05 * (quieto - .5);
    if (sale >= 1) return; const S = v ? Math.min(.74, this.a * 1.42) : .98, cx = v ? 0 : Math.min(.86, this.a * .46), cy = v ? .30 : 0, vuelta = x - (a + b - LARGO) / 2;
    const G = junta(mueve(cx, cy + cae, .10), giraZ(([-6, 5, -3][i] + vuelta * 5 + (1 - entra) * 26 - sale * 34) * RAD), giraY((v ? 0 : -9 + this.cursor[0] * 3) * RAD + vuelta * .10), giraX((-3 + vuelta * 5 - this.cursor[1] * 2 + (1 - entra) * 30 + sale * 40) * RAD), escala(S));
    this.vidrio(this.trozos[i], G, { letras: 0, marca: true, mira: [[-.10, .04], [.10, 0], [0, -.05]][i] });
    const n = [G[8], G[9], G[10]].map(q => q / S), c = [G[12], G[13], G[14]], y = cy + cae * 1.06, dy = vuelta * .55 + this.cursor[0] * .14, dx = this.cursor[1] * .08, plano = [c, n];
    if (i === 0) this.herramienta('tijera', junta(mueve(cx - .02 * S, y - .02, .52), giraZ((-32 + vuelta * 10) * RAD), giraY(-.42 + dy), giraX(.16 + dx), escala(.066 * S)), { plano, giro: [0, .9, .21 * (1 - this.abre), -.21 * (1 - this.abre)] });
    if (i === 1) this.herramienta('maquina', junta(mueve(cx + .02 * S, y, .60), giraZ((24 + vuelta * 8) * RAD), giraY(.50 + dy), giraX(-.22 + dx), escala(.071 * S)), { plano, brillo: 1.8 });
    if (i === 2) this.herramienta('navaja', junta(mueve(cx, y, .55), giraZ((-24 + vuelta * 10) * RAD), giraY(-.35 + dy), giraX(.30 + dx), escala(.068 * S)), { plano, giro: [4.2, 1.2, 0, -.9 * (1 - suave(0, .5, x - a + LARGO * .4))] });
  }
  get abre() { return this._abre ?? 1; }
  /* ---------- el final: los pedazos vuelven al espejo ---------- */
  final(y) { this.empieza(); const k = 1 - acota(y); if (k >= 1) return; this.grande(3.62 * suave(.06, 1, k), 3.4 * suave(0, .10, k), { pelo: 1 }); }
  /** Dibuja una vez cada cosa mientras carga, para que nada se trabe después */
  calienta() { const t = this.tubos; for (const x of [0, HITOS.golpe * .8, 1.2, ...HITOS.servicios]) this.historia(x + .1); this.final(.5); this.gl.finish(); this.tubos = t; this.empieza(); }
}
