// Las herramientas de metal: tijera, máquina, navaja y peineta. Reflejan la luz real de la barbería (img/luz.webp).
import { programa, COLOR } from './gl.js';

const VERTICE = `
layout(location=0) in vec4 aP; layout(location=1) in vec4 aN; uniform mat4 uVP, uM, uR; uniform float uE; uniform vec4 uGiro;   // uGiro: pivote xy, ángulo de cada mitad
out vec3 vP, vN, vV; out float vA; flat out int vM;
void main(){
  float m = aN.w, b = step(15.5, m), a = mix(uGiro.z, uGiro.w, b), c = cos(a), s = sin(a); mat2 g = mat2(c, s, -s, c); vec3 p = aP.xyz * uE, n = aN.xyz;
  p.xy = g * (p.xy - uGiro.xy) + uGiro.xy; n.xy = g * n.xy; vM = int(m - b * 16. + .5); vA = aP.w;
  vec4 w = uM * vec4(p, 1.); vP = w.xyz; vN = mat3(uM) * n; w = uR * w; vV = w.xyz; gl_Position = uVP * w;
}`;
const PIXEL = `
in vec3 vP, vN, vV; in float vA; flat in int vM; out vec4 o;
uniform sampler2D uLuzT, uLogo; uniform vec3 uOjo, uOjo0; uniform vec4 uCaja; uniform float uLetras, uAlfa, uBrillo;
${COLOR}
vec3 luz(vec3 d, float n){ vec2 e = esfera(d); e.y = clamp(e.y, .008, .992); float a = floor(n), f = n - a; return mix(lineal(textureLod(uLuzT, vec2(e.x, (e.y + a) * .25), 0.).rgb), lineal(textureLod(uLuzT, vec2(e.x, (e.y + min(a + 1., 3.)) * .25), 0.).rgb), f); }
void main(){
  vec3 N = normalize(vN), V = normalize(uOjo - vP), R = reflect(-V, N), alb, f0; float r;
  if (vM == 0)      { alb = vec3(0.);            f0 = vec3(.93, .94, .96); r = .10; }                // acero pulido
  else if (vM == 1) { alb = vec3(.012);          f0 = vec3(.20, .21, .24); r = .9; }                 // acero oscuro
  else if (vM == 2) { alb = vec3(.012, .013, .016); f0 = vec3(.055);       r = 1.0; }                // plástico negro
  else if (vM == 3) { alb = vec3(.52, .018, .022);  f0 = vec3(.05);        r = .25; }                // laca roja
  else              { alb = vec3(.01);           f0 = vec3(.60, .62, .66); r = 1.15; }               // acero satinado
  float nv = max(dot(N, V), 0.), f = pow(1. - nv, 5.), ao = vA; vec3 F = f0 + (max(vec3(1. - r * .5), f0) - f0) * f;
  vec3 c = alb * luz(N, 3.) * ao * 1.5 + F * luz(R, r) * mix(1., ao, .8);
  vec3 L1 = normalize(vec3(-.55, .75, .45)), L2 = normalize(vec3(.8, .25, .5)); float g = mix(90., 14., r * .7);                        // dos luces de apoyo
  c += ao * (alb * (max(dot(N, L1), 0.) * 1.1 + max(dot(N, L2), 0.) * .35) + F * (pow(max(dot(R, L1), 0.), g) * 2.6 + pow(max(dot(R, L2), 0.), g) * 1.1 + .10 * smoothstep(-.2, .9, dot(R, L1))));
  c = pantalla(pelicula(c * uBrillo));
  if (uLetras > 0.) {                                                                              // el logo está pegado en el vidrio: tapa el reflejo
    float t = uOjo0.z / (uOjo0.z - vV.z); vec2 m = (mix(uOjo0.xy, vV.xy, t) - uCaja.xy) / uCaja.zw * .5 + .5; m.y = 1. - m.y;
    if (all(greaterThan(m, vec2(0.))) && all(lessThan(m, vec2(1.)))) { vec2 k = texture(uLogo, m).rg; c = mix(c, vec3(.965, .97, .975) * (.93 + .07 * m.y), max(k.r, k.g) * uLetras); }
  }
  o = vec4(c * uAlfa, uAlfa);
}`;

export class Taller {
  constructor(gl) { this.gl = gl; this.prog = programa(gl, VERTICE, PIXEL); this.pieza = {}; }
  async carga(nombre) {
    const j = await (await fetch(new URL(`../modelos/${nombre}.json`, import.meta.url))).json(), b = Uint8Array.from(atob(j.datos), c => c.charCodeAt(0)), gl = this.gl, vao = gl.createVertexArray();
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, b.subarray(0, j.v * 12), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, b.subarray(j.v * 12), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.SHORT, true, 12, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, false, 12, 8); gl.bindVertexArray(null);
    this.pieza[nombre] = { vao, n: j.i, e: j.e };
  }
}
