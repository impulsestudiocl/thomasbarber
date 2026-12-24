// Encuentra la cara con MediaPipe Face Landmarker (478 puntos). Se descarga recién cuando alguien usa el espejo y corre entero en su equipo:
// la foto y el video nunca salen de ahí. Versión 0.10.35 a propósito: desde la 1.0 MediaPipe le manda estadísticas de uso a Google.
const BASE = new URL('../vendor/mediapipe/', import.meta.url).href, PESO = 16165163;
const MODELOS = ['face_detector', 'face_landmarks_detector', 'face_blendshapes', 'geometry_pipeline_metadata_landmarks'];
let marcador = null, cargando = null, modo = 'VIDEO', reloj = 0;

/** El motor necesita instrucciones SIMD: iPhone con iOS 16.4 o más, y cualquier Chrome de los últimos años */
export const compatible = () => { try { return typeof WebAssembly === 'object' && WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11])); } catch { return false; } };

async function baja(archivo, sube) {
  const r = await fetch(BASE + archivo); if (!r.ok) throw new Error(`${archivo}: ${r.status}`); if (!r.body) { const b = new Uint8Array(await r.arrayBuffer()); sube(b.length); return b; }
  const l = r.body.getReader(), trozos = []; let n = 0; for (;;) { const { done, value } = await l.read(); if (done) break; trozos.push(value); n += value.length; sube(value.length); } const b = new Uint8Array(n); let i = 0; for (const t of trozos) { b.set(t, i); i += t.length; } return b;
}
const texto = new TextDecoder(), letras = new TextEncoder();
/** Cada modelo viene escrito en base64 dentro de un .json: se devuelve a sus bytes originales */
async function modelo(nombre, sube) { const { archivo, base64 } = JSON.parse(texto.decode(await baja(`modelos/${nombre}.json`, sube))), s = atob(base64), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); return [archivo, b]; }
const TABLA = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n; });
const suma = b => { let c = -1; for (let i = 0; i < b.length; i++) c = TABLA[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
/** MediaPipe pide los modelos juntos en un paquete (un zip sin comprimir): se arma aquí, en la memoria, con los archivos ya bajados */
function paquete(archivos) {
  const partes = [], indice = []; let van = 0;
  const cabeza = (largo, campos) => { const v = new DataView(new ArrayBuffer(largo)); for (const [i, n, valor] of campos) n === 4 ? v.setUint32(i, valor, true) : v.setUint16(i, valor, true); return new Uint8Array(v.buffer); }, pon = (a, ...b) => { for (const x of b) { a.push(x); if (a === partes) van += x.length; } };
  for (const [nombre, b] of archivos) {
    const n = letras.encode(nombre), c = suma(b), desde = van, relleno = (4 - (van + 30 + n.length) % 4) % 4;   // cada modelo empieza en un múltiplo de 4
    pon(partes, cabeza(30, [[0, 4, 0x04034B50], [4, 2, 20], [12, 2, 33], [14, 4, c], [18, 4, b.length], [22, 4, b.length], [26, 2, n.length], [28, 2, relleno]]), n, new Uint8Array(relleno), b);
    pon(indice, cabeza(46, [[0, 4, 0x02014B50], [4, 2, 20], [6, 2, 20], [14, 2, 33], [16, 4, c], [20, 4, b.length], [24, 4, b.length], [28, 2, n.length], [42, 4, desde]]), n);
  }
  const inicio = van; pon(partes, ...indice); pon(partes, cabeza(22, [[0, 4, 0x06054B50], [8, 2, archivos.length], [10, 2, archivos.length], [12, 4, van - inicio], [16, 4, inicio]]));
  const todo = new Uint8Array(van); let i = 0; for (const p of partes) { todo.set(p, i); i += p.length; } return todo;
}

/** Deja listo el motor. avanza(0 a 1) cuenta los bytes que van llegando */
export function prepara(avanza = () => {}) {
  if (marcador) return Promise.resolve(); let van = 0; const sube = n => avanza(Math.min(.97, (van += n) / PESO));
  return cargando ??= (async () => {
    const [motor, { FaceLandmarker }, ...modelos] = await Promise.all([baja('vision_wasm_internal.wasm', sube), import(BASE + 'vision_bundle.mjs'), ...MODELOS.map(m => modelo(m, sube))]);
    self.Module = { wasmBinary: motor };   // MediaPipe toma el motor de aquí en vez de volver a bajarlo
    marcador = await FaceLandmarker.createFromOptions({ wasmLoaderPath: BASE + 'vision_wasm_internal.js', wasmBinaryPath: BASE + 'vision_wasm_internal.wasm' }, { baseOptions: { modelAssetBuffer: paquete(modelos), delegate: 'CPU' }, runningMode: modo = 'VIDEO', numFaces: 1, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true });
    malla = FaceLandmarker.FACE_LANDMARKS_TESSELATION; avanza(1);
  })().catch(e => { cargando = null; throw e; });
}
/** Los triángulos que unen los 478 puntos, para dibujar la malla */
export let malla = [];

const limpia = R => { if (!R.faceLandmarks?.length) return null; const g = Object.fromEntries((R.faceBlendshapes?.[0]?.categories || []).map(c => [c.categoryName, c.score])); return { puntos: R.faceLandmarks[0], matriz: R.facialTransformationMatrixes[0].data, sonrisa: ((g.mouthSmileLeft || 0) + (g.mouthSmileRight || 0)) / 2, boca: g.jawOpen || 0 }; };
async function cambia(m) { if (modo !== m) { await marcador.setOptions({ runningMode: m }); modo = m; } }
export const enVivo = () => cambia('VIDEO');
export const buscaEnVideo = v => { reloj = Math.max(reloj + 1, performance.now()); return limpia(marcador.detectForVideo(v, reloj)); };
export async function buscaEnFoto(lienzo) { await cambia('IMAGE'); return limpia(marcador.detect(lienzo)); }

/* ---------- cámara ---------- */
export const hayCamara = () => !!navigator.mediaDevices?.getUserMedia;
export async function prende(video) { const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } } }); video.srcObject = s; video.muted = true; await video.play(); if (!video.videoWidth) await new Promise(r => video.addEventListener('loadeddata', r, { once: true })); }
export function apaga(video) { for (const t of video.srcObject?.getTracks() || []) t.stop(); video.srcObject = null; }

/* ---------- foto ---------- */
/** Con qué lente se sacó (equivalente a 35 mm), según lo que el teléfono anota dentro del JPG. null si no lo dice o si la foto fue recortada */
async function lente(archivo, w, h) {
  try {
    const d = new DataView(await archivo.slice(0, 262144).arrayBuffer()); if (d.getUint16(0) !== 0xFFD8) return null; let i = 2;
    while (i + 4 < d.byteLength) { const m = d.getUint16(i), n = d.getUint16(i + 2); if (m === 0xFFE1 && d.getUint32(i + 4) === 0x45786966) break; if ((m & 0xFF00) !== 0xFF00 || m === 0xFFDA) return null; i += 2 + n; }
    const b = i + 10, le = d.getUint16(b) === 0x4949, u2 = o => d.getUint16(b + o, le), u4 = o => d.getUint32(b + o, le), busca = (o, t) => { for (let k = 0, n = u2(o); k < n; k++) { const q = o + 2 + k * 12; if (u2(q) === t) return u2(q + 2) === 3 ? u2(q + 8) : u4(q + 8); } return null; };
    const e = busca(u4(4), 0x8769); if (e == null) return null; const f = busca(e, 0xA405), x = busca(e, 0xA002), y = busca(e, 0xA003); if (x && y && Math.abs(Math.max(x, y) / Math.min(x, y) - Math.max(w, h) / Math.min(w, h)) > .02) return null; return f >= 10 && f <= 200 ? f : null;
  } catch { return null; }
}
/** Abre un archivo de imagen, ya derecho y de un tamaño manejable */
export async function abreFoto(archivo) {
  const url = URL.createObjectURL(archivo); try { const i = new Image(); i.src = url; await i.decode(); const w = i.naturalWidth, h = i.naturalHeight, k = Math.min(1, 1600 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d', { willReadFrequently: true }).drawImage(i, 0, 0, c.width, c.height); return { lienzo: c, lente: await lente(archivo, w, h) }; } finally { URL.revokeObjectURL(url); }
}
