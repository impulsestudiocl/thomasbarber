// Ayudas mínimas de WebGL2 y matemáticas. Sin librerías.
export const acota = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mezcla = (a, b, t) => a + (b - a) * t;
export const suave = (a, b, x) => { const t = acota((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Valor que pasa por puntos [x, y] con curvas suaves */
export const pista = (...P) => x => { if (x <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (x <= P[i][0]) return mezcla(P[i - 1][1], P[i][1], suave(P[i - 1][0], P[i][0], x)); return P[P.length - 1][1]; };

export function programa(gl, vertice, pixel) {
  const p = gl.createProgram(), S = [[gl.VERTEX_SHADER, vertice], [gl.FRAGMENT_SHADER, pixel]].map(([t, c]) => { const s = gl.createShader(t); gl.shaderSource(s, '#version 300 es\nprecision highp float;\n' + c); gl.compileShader(s); gl.attachShader(p, s); return s; });
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) + S.map(s => gl.getShaderInfoLog(s)).join('\n'));
  const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
  return { p, u };
}
export async function textura(gl, ruta, { mip = false, repite = false } = {}) {
  const i = new Image(); i.src = ruta; await i.decode();
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, i); if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repite ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
}

/* ---------- matrices 4×4 por columnas ---------- */
export const por = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let f = 0; f < 4; f++) o[c * 4 + f] = a[f] * b[c * 4] + a[4 + f] * b[c * 4 + 1] + a[8 + f] * b[c * 4 + 2] + a[12 + f] * b[c * 4 + 3]; return o; };
export const mueve = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
export const escala = (x, y = x, z = x) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]);
export const giraX = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); };
export const giraY = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); };
export const giraZ = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); };
export const junta = (...M) => M.reduce(por);
/** Reflejo respecto del plano que pasa por c con normal n */
export const refleja = (c, n) => { const d = c[0] * n[0] + c[1] * n[1] + c[2] * n[2], [x, y, z] = n; return new Float32Array([1 - 2 * x * x, -2 * x * y, -2 * x * z, 0, -2 * x * y, 1 - 2 * y * y, -2 * y * z, 0, -2 * x * z, -2 * y * z, 1 - 2 * z * z, 0, 2 * d * x, 2 * d * y, 2 * d * z, 1]); };
/** Aplasta sobre el plano z = p siguiendo la dirección de la luz (sombra) */
export const aplasta = (p, lx, ly) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, lx, ly, 0, 0, -p * lx, -p * ly, p, 1]);
/** Cámara mirando hacia -Z desde (0,0,D); en z=0 el alto visible va de -1 a 1 */
export const camara = (a, D) => { const n = .05, l = 12, k = D; return por(new Float32Array([k / a, 0, 0, 0, 0, k, 0, 0, 0, 0, (l + n) / (n - l), -1, 0, 0, 2 * l * n / (n - l), 0]), mueve(0, 0, -D)); };

/* ---------- código GLSL compartido ---------- */
export const COLOR = `
vec3 lineal(vec3 c){ return c * c * c * 8.; }                      // así se guardó el panorama
vec3 pelicula(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
vec3 pantalla(vec3 c){ return mix(c * 12.92, 1.055 * pow(max(c, 1e-5), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
vec2 esfera(vec3 d){ return vec2(atan(d.x, d.z) / 6.2831853 + .5, acos(clamp(d.y, -1., 1.)) / 3.1415927); }`;
