// El espejo que mide: junta la cámara o la foto, la medición y la recomendación. La foto vive solo mientras la página está abierta.
import { nodo } from './nodo.js';
import { Vidrio } from './vidrio.js';
import { peluqueria } from './peluqueria.js';
import { endereza, rasgos, clasifica, mediana, pose, distancia } from './visagismo.js';
import { lectura, TIPOS } from './cortes.js';
import { MEDIDAS, SILUETA, CONTORNO } from './visagismo-datos.js';
import { compatible, prepara, malla, enVivo, buscaEnVideo, buscaEnFoto, hayCamara, prende, apaga, abreFoto } from './rostro.js';

const $ = s => document.querySelector(s), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, MUESTRAS = 16, JUSTO = .34, DUDA = .4, /* si la segunda forma llega a este tanto de la primera, decide la persona */ coma = n => n.toFixed(2).replace('.', ',');

export function medidor({ reserva }) {
  const raiz = $('#espejo'), marco = $('#marco'), lienzo = $('#vidrio'), video = $('#video'), orden = $('#orden'), mandos = $('#mandos'), entrada = $('#entrada'), ficha = $('#ficha'), zona = $('#cortes'), V = new Vidrio(lienzo), rotulos = {};
  const archivo = nodo('input', { type: 'file', accept: 'image/*', hidden: true, id: 'foto', 'aria-label': 'Foto de tu cara' }); raiz.append(archivo);
  for (const [k, n] of [['frente', 'Frente'], ['pomulos', 'Pómulos'], ['mandibula', 'Mandíbula'], ['largo', 'Largo']]) lienzo.after(rotulos[k] = nodo('span.rotulo.' + k, { 'aria-hidden': 'true' }, nodo('b'), n));
  let estado = 'espera', turno = 0, r = null, ver = 'cara'; // ver: qué se dibuja sobre la foto
  const P = peluqueria({ zona, reserva });

  /* ---------- piezas de pantalla ---------- */
  const di = t => { if (orden.textContent !== t) orden.textContent = t; };
  const bCamara = t => compatible() && hayCamara() && nodo('button.boton.rojo', { type: 'button', onclick: conCamara }, t), bFoto = t => compatible() && nodo('button.boton.blanco', { type: 'button', onclick: () => archivo.click() }, t);
  const pon = (e, texto = '', ...b) => { estado = raiz.dataset.estado = e; di(texto); mandos.replaceChildren(...b.filter(Boolean)); };
  const falla = texto => { apaga(video); turno++; quitaRotulos(); marco.style.removeProperty('--carga'); V.mide(); V.espera(); pon('espera', texto, bCamara('Usar la cámara'), bFoto('Subir una foto')); };
  const quitaRotulos = () => { for (const n of Object.values(rotulos)) n.classList.remove('ya'); };
  function rotula(ya, valores) { const p = V.rotulos(); for (const [k, n] of Object.entries(rotulos)) { const [x, y] = p[k]; n.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`; n.firstChild.textContent = valores ? valores[k] : ''; n.classList.toggle('ya', !!ya[k]); } }
  /** Repite f(milisegundos) hasta que devuelva false o empiece otra cosa */
  function anima(f) { const mio = ++turno, t0 = performance.now(); const c = a => { if (mio !== turno) return; if (f(Math.max(0, a - t0)) !== false) requestAnimationFrame(c); }; requestAnimationFrame(c); }

  /* ---------- espera ---------- */
  function espera(anime) {
    pon('espera', compatible() ? '' : 'Este navegador es muy antiguo para medir tu cara. Actualízalo o abre la página en otro teléfono.', bCamara('Usar la cámara'), bFoto('Subir una foto')); if (!anime) { entrada.hidden = false; ficha.hidden = zona.hidden = true; } V.mide(); if (!anime || quieto) { turno++; rotula(V.espera()); return; }
    anima(t => { V.mide(); rotula(V.espera(t > 2900 ? Infinity : t)); return t <= 2900; });
  }

  /* ---------- cámara ---------- */
  async function conCamara() {
    limpia(); let motor = false; pon('carga', 'Pidiendo permiso para usar la cámara'); recuerda();
    const avanza = p => { marco.style.setProperty('--carga', p); if (estado === 'carga' && video.srcObject) di(`Preparando el espejo: ${Math.round(p * 100)}\u00a0%`); }, M = prepara(avanza).then(() => (motor = true)); M.catch(() => {});
    try { await prende(video); } catch (e) { const n = e?.name; return falla(n === 'NotFoundError' || n === 'OverconstrainedError' ? 'No encontré una cámara en este equipo. Sube una foto y te mido igual.' : n === 'NotReadableError' ? 'Otra aplicación está usando la cámara. Ciérrala o sube una foto.' : 'No hay permiso para usar la cámara. Actívalo en el navegador o sube una foto.'); }
    if (estado !== 'carga') return apaga(video); olvida(); const w = video.videoWidth, h = video.videoHeight; anima(() => { if (motor) return false; V.mide(); V.pon({ img: video, w, h, espejo: true, e: V.llena(w, h) }); V.imagen(); }); di('Preparando el espejo: 0 %');
    try { await M; await enVivo(); } catch (e) { console.warn(e); return falla('No se pudo cargar el medidor. Revisa tu conexión y prueba de nuevo.'); } if (estado === 'carga') vivo();
  }
  function vivo() {
    marco.style.removeProperty('--carga'); let pide = false, bien = 0, cada = 0, prox = 0, cara = null, consejo = '', desde = 0, L = [], luz = 255, n = 0; const foto = document.createElement('canvas'), fx = foto.getContext('2d', { willReadFrequently: true });
    const boton = nodo('button.boton.rojo', { type: 'button', onclick: () => { pide = true; boton.textContent = 'Te mido apenas estés bien'; boton.disabled = true; } }, 'Medir mi cara'); pon('vivo', '', boton, nodo('button.enlace', { type: 'button', onclick: () => { apaga(video); espera(); } }, 'Apagar la cámara'));
    anima(t => {
      const w = video.videoWidth, h = video.videoHeight; if (!w || !video.srcObject) return; const corto = Math.min(w, h); V.mide();
      if (t >= prox && video.readyState >= 2) { // se mide tan seguido como el equipo alcance, sin trabar la página
        if (foto.width !== w || foto.height !== h) { foto.width = w; foto.height = h; } fx.drawImage(video, 0, 0); const a = performance.now(); cara = buscaEnVideo(foto); const c = performance.now() - a; cada = cada ? cada * .8 + c * .2 : c; prox = t + Math.max(30, cada * 1.7);
        if (cara && n++ % 12 === 0) luz = claridad(fx, cara.puntos, w, h); const q = revisa(cara, w, h, corto, luz); bien = q ? 0 : bien + 1;
        if (q !== consejo && (t - desde > 650 || !q)) { consejo = q; desde = t; } di(q || bien < 3 ? consejo || 'Así, quédate quieto' : pide ? 'Midiendo, no te muevas' : 'Perfecto. Ahora mide');
        if (pide && !q && bien > 2) { L.push(muestra(cara, w, h, distancia(ancho(cara.puntos, w, h), corto))); if (L.length >= MUESTRAS) { apaga(video); medir({ img: foto, w, h, espejo: true, cara, L, desde: V.llena(w, h) }); return false; } } else if (q) L = [];
      }
      const e = V.llena(w, h); V.pon({ img: foto.width ? foto : video, w, h, espejo: true, e, puntos: cara?.puntos }); V.imagen(); V.guia(bien > 2, cara, corto * e.k * JUSTO);
    });
  }
  const ancho = (p, w, h) => Math.hypot((p[234].x - p[454].x) * w, (p[234].y - p[454].y) * h), muestra = (c, w, h, lejos) => rasgos(endereza(c.puntos, w, h, lejos), pose(c.matriz).incl);
  function claridad(fx, p, w, h) { const x = Math.max(0, Math.round(p[234].x * w)), y = Math.max(0, Math.round(p[10].y * h)), a = Math.max(4, Math.min(w - x, Math.round((p[454].x - p[234].x) * w))), b = Math.max(4, Math.min(h - y, Math.round((p[152].y - p[10].y) * h))); try { const d = fx.getImageData(x, y, a, b).data; let s = 0, n = 0; for (let i = 0; i < d.length; i += 404) { s += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; n++; } return s / n; } catch { return 255; } }
  /** Lo primero que hay que corregir antes de medir, o '' si está todo bien */
  function revisa(c, w, h, corto, luz) {
    if (!c) return 'Pon tu cara dentro del óvalo'; const g = ancho(c.puntos, w, h) / corto, p = pose(c.matriz), nx = c.puntos[1].x * w - w / 2, ny = (c.puntos[10].y + c.puntos[152].y) / 2 * h - h * .47;
    if (g < .23) return 'Acércate un poco'; if (g > .47) return 'Aléjate: de muy cerca la cara se ve más larga'; if (Math.abs(nx) > corto * .14 || Math.abs(ny) > corto * .20) return 'Ponte al centro'; if (Math.abs(p.giro) > 8) return 'Mira derecho a la cámara'; if (p.incl > 13) return 'Levanta un poco el mentón'; if (p.incl < -10) return 'Baja un poco el mentón'; if (c.boca > .30) return 'Cierra la boca'; if (c.sonrisa > .40) return 'Serio un segundo: la sonrisa ensancha la cara'; if (luz < 52) return 'Falta luz: acércate a una ventana'; return '';
  }

  /* ---------- foto ---------- */
  archivo.addEventListener('change', () => { const f = archivo.files[0]; archivo.value = ''; if (f) conFoto(f); });
  async function conFoto(f, credito) {
    limpia(); apaga(video); turno++; const mio = turno; pon('carga', 'Abriendo la foto'); let A; try { A = await abreFoto(f); } catch { return falla('No pude abrir esa foto. Prueba con un JPG o un PNG.'); } if (mio !== turno) return;
    const { lienzo: img, lente } = A, w = img.width, h = img.height, corto = Math.min(w, h); V.mide(); V.pon({ img, w, h, espejo: false, e: V.llena(w, h) }); V.imagen(.55); quitaRotulos();
    try { await prepara(p => { marco.style.setProperty('--carga', p); if (mio === turno) di(`Preparando el espejo: ${Math.round(p * 100)}\u00a0%`); }); } catch (e) { console.warn(e); return falla('No se pudo cargar el medidor. Revisa tu conexión y prueba de nuevo.'); } if (mio !== turno) return; marco.style.removeProperty('--carga'); di('Buscando tu cara');
    const cara = await buscaEnFoto(img), otra = 'Usa una foto mirando derecho a la cámara.'; if (mio !== turno) return; if (!cara) return falla('No encontré una cara en esa foto. Prueba con una de frente, con la frente despejada.');
    const p = pose(cara.matriz), px = ancho(cara.puntos, w, h); if (px < 90) return falla('La cara sale muy chica. Usa una foto más de cerca.'); if (Math.abs(p.giro) > 11) return falla(`En esa foto estás de lado. ${otra}`); if (p.incl > 17 || p.incl < -14) return falla(`En esa foto tienes la cabeza muy ${p.incl > 0 ? 'abajo' : 'arriba'}. ${otra}`);
    // cinco lecturas de la misma foto (normal, al revés, más chica y dos con la cara de cerca) y se queda con la del medio
    const lejos = lente ? distancia(px, corto, lente) : credito ? 25 : 9, L = [muestra(cara, w, h, lejos)], c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), P = cara.puntos, lado = Math.min(w, h, px * 2.3), cx = Math.max(0, Math.min(w - lado, (P[234].x + P[454].x) / 2 * w - lado / 2)), cy = Math.max(0, Math.min(h - lado, (P[10].y + P[152].y) / 2 * h - lado / 2)), T = Math.round(Math.max(480, Math.min(900, lado)));
    for (const [a, b, W, H, sale, alto, gira] of [[0, 0, w, h, w, h, true], [0, 0, w, h, w * .8, h * .8, false], [cx, cy, lado, lado, T, T, false], [cx, cy, lado, lado, T, T, true]]) { c.width = sale; c.height = alto; x.setTransform(gira ? -1 : 1, 0, 0, 1, gira ? c.width : 0, 0); x.drawImage(img, a, b, W, H, 0, 0, c.width, c.height); const q = await buscaEnFoto(c); if (mio !== turno) return; if (q) L.push(muestra(q, c.width, c.height, lejos)); } if (mio !== turno) return;
    medir({ img, w, h, espejo: false, cara, L, desde: V.llena(w, h), avisos: [cara.sonrisa > .40 && 'Sales sonriendo y eso ensancha la cara: para algo más exacto, usa una foto serio.', !lente && !credito && 'La foto no dice con qué lente se sacó. Si es una selfie de muy cerca, el largo puede salir un poco exagerado.', credito].filter(Boolean), lejos });
  }
  $('#ejemplo').addEventListener('click', async () => { try { conFoto(await (await fetch(new URL('../img/cara-ejemplo.webp', import.meta.url))).blob(), 'Cara de ejemplo: no es una persona, es el promedio de varias. DeBruine (2016), CC BY 4.0.'); } catch { falla('No se pudo abrir la cara de ejemplo.'); } });

  /* ---------- medir y mostrar ---------- */
  /** El contorno medido, de la frente al mentón, en la misma escala que SILUETA */
  const borde = v => { const L = CONTORNO.map((_, i) => [Math.abs(v[MEDIDAS.length + i * 2]), -v[MEDIDAS.length + i * 2 + 1]]), y = L[0][1]; return L.map(([x, q]) => [x, q - y]); };
  function medir(d) {
    const v = mediana(d.L), c = clasifica(v), [p, q] = c.tipos; r = { ...d, ...c, duda: q.parte / p.parte > DUDA || d.L.filter(l => clasifica(l).tipos[0].tipo !== p.tipo).length > d.L.length * .25, contorno: borde(v), cerca: V.centra(d.w, d.h, d.cara.puntos), dif: Vidrio.difumina(d.img, d.w, d.h) };
    r.valores = { frente: Math.round(c.medidas.frente.valor * 100) + '\u00a0%', pomulos: '100\u00a0%', mandibula: Math.round(c.medidas.mandibula.valor * 100) + '\u00a0%', largo: coma(c.medidas.largo.valor) }; ver = 'cara'; pon('midiendo', 'Midiendo'); quitaRotulos(); armaFicha();
    const de = d.desde, a = r.cerca, fin = quieto ? 0 : 3000; anima(t => {
      const cambio = V.mide(); if (cambio) r.cerca = V.centra(d.w, d.h, d.cara.puntos); const k = quieto ? 1 : Math.min(1, t / 520), s = k * k * (3 - 2 * k); V.pon({ ...d, dif: r.dif, puntos: d.cara.puntos, e: { k: de.k + (a.k - de.k) * s, ox: de.ox + (a.ox - de.ox) * s, oy: de.oy + (a.oy - de.oy) * s } }); V.imagen(1 - .34 * s);
      if (t >= fin) { rotula(V.medicion(Infinity), r.valores); termina(); return false; } if (t > 420) rotula(V.medicion(t - 420, malla), r.valores);
    });
  }
  const aLosCortes = () => { zona.hidden = false; P.abre(); scrollTo({ top: zona.getBoundingClientRect().top + scrollY - $('.barra').offsetHeight, behavior: quieto ? 'auto' : 'smooth' }); setTimeout(() => zona.querySelector('h2')?.focus({ preventScroll: true }), quieto ? 0 : 600); };
  function termina() {
    pon('listo', '', nodo('button.enlace', { type: 'button', onclick: () => { limpia(); espera(); } }, 'Usar otra foto')); entrada.hidden = true; ficha.hidden = false; zona.hidden = true; P.recibe(r); muestraVista('cara');
    $('#t-ficha').focus({ preventScroll: true }); requestAnimationFrame(() => requestAnimationFrame(() => { const q = $('#t-ficha')?.getBoundingClientRect(); if (q && (q.top > innerHeight * .55 || q.top < 90)) scrollBy({ top: q.top - innerHeight * .34, behavior: quieto ? 'auto' : 'smooth' }); }));
  }
  /** Lo que se dibuja sobre la foto: nada ('cara') o las líneas con sus números ('medidas') */
  function muestraVista(v) { ver = v; turno++; quitaRotulos(); if (V.mide()) r.cerca = V.centra(r.w, r.h, r.cara.puntos); V.pon({ ...r, e: r.cerca, puntos: r.cara.puntos }); V.imagen(v === 'medidas' ? .66 : 1); if (v === 'medidas') rotula(V.medicion(Infinity), r.valores); }

  /* ---------- la forma de tu cara ---------- */
  const SVG = 'http://www.w3.org/2000/svg', traza = L => { const T = [...L, ...L.slice(1, -1).reverse().map(([x, y]) => [-x, y])]; return T.map((p, i) => { const a = T[(i + T.length - 1) % T.length], c = T[(i + 1) % T.length], d = T[(i + 2) % T.length]; return `${i ? '' : `M${(p[0] * 100).toFixed(1)} ${(p[1] * 100).toFixed(1)}`}C${((p[0] + (c[0] - a[0]) / 6) * 100).toFixed(1)} ${((p[1] + (c[1] - a[1]) / 6) * 100).toFixed(1)} ${((c[0] - (d[0] - p[0]) / 6) * 100).toFixed(1)} ${((c[1] - (d[1] - p[1]) / 6) * 100).toFixed(1)} ${(c[0] * 100).toFixed(1)} ${(c[1] * 100).toFixed(1)}`; }).join('') + 'Z'; };
  /** La silueta promedio de un tipo de cara y, si hay foto, la de la persona encima */
  function silueta(tipo) { const s = document.createElementNS(SVG, 'svg'), pon = (d, c) => { const p = document.createElementNS(SVG, 'path'); p.setAttribute('d', d); p.setAttribute('class', c); s.append(p); }; s.setAttribute('viewBox', '-58 -6 116 144'); s.setAttribute('aria-hidden', 'true'); pon(traza(SILUETA[tipo]), 'tipo'); if (r?.contorno) pon(traza(r.contorno), 'mia'); return s; }
  const Nombre = k => { const n = TIPOS[k].es.replace(/^de /, ''); return n[0].toUpperCase() + n.slice(1); };
  /** Las seis formas para elegir una. al(tipo) */
  const formasDeCara = (al, actual) => nodo('div.formas', {}, ...Object.entries(TIPOS).map(([k, T]) => nodo('button', { type: 'button', 'aria-pressed': String(k === actual), onclick: () => al(k) }, silueta(k), nodo('b', {}, Nombre(k)), nodo('span', {}, T.como))));
  function cambiaCara(tipo) { r = { ...r, tipos: [{ tipo, parte: 1 }], elegida: true, duda: false }; armaFicha(); P.recibe(r); zona.hidden = true; $('#t-ficha').focus({ preventScroll: true }); if (ficha.getBoundingClientRect().top < 70) ficha.scrollIntoView({ block: 'start' }); }
  /** Sin foto: la persona elige su forma de cara y las medidas quedan en el medio */
  function aMano() { limpia(); apaga(video); if (estado !== 'espera') espera(); entrada.hidden = true; ficha.hidden = false; ficha.replaceChildren(nodo('h2', { id: 't-ficha', tabindex: '-1' }, '¿A cuál se parece tu cara?'), nodo('p', {}, 'Tómate el pelo hacia atrás, mírate de frente y compara el borde de tu cara.'), formasDeCara(tipo => { r = { tipos: [{ tipo, parte: 1 }], medidas: Object.fromEntries(MEDIDAS.map(k => [k, { valor: 1, de100: 50 }])), elegida: true, aMano: true }; armaFicha(); P.recibe(r); $('#t-ficha').focus({ preventScroll: true }); ficha.scrollIntoView({ block: 'start' }); }), nodo('button.enlace', { type: 'button', onclick: () => { limpia(); $('#t-espejo').scrollIntoView({ block: 'center' }); } }, 'Mejor mídeme con una foto')); $('#t-ficha').focus({ preventScroll: true }); ficha.scrollIntoView({ block: 'start', behavior: quieto ? 'auto' : 'smooth' }); }
  $('#a-mano').addEventListener('click', aMano);

  /** Cuando está entre dos, decide la persona mirando las dos siluetas con el borde de su cara encima */
  function armaDuda() {
    const [a, b] = r.tipos, elige = (x, y) => { r = x ? { ...r, tipos: [{ tipo: x.tipo, parte: .75 }, { tipo: y.tipo, parte: .25 }], duda: false, confirmada: true } : { ...r, duda: false }; armaFicha(); P.recibe(r); zona.hidden = true; $('#t-ficha').focus({ preventScroll: true }); };
    ficha.replaceChildren(nodo('h2', { id: 't-ficha', tabindex: '-1' }, 'Estás entre dos formas.'), nodo('p', {}, 'La línea roja es el borde de tu cara. ¿Cuál calza mejor contigo?'), nodo('div.formas.dos', {}, ...[[a, b], [b, a]].map(([x, y]) => nodo('button', { type: 'button', onclick: () => elige(x, y) }, silueta(x.tipo), nodo('b', {}, Nombre(x.tipo)), nodo('span', {}, TIPOS[x.tipo].como)))), nodo('button.enlace', { type: 'button', onclick: () => elige() }, 'No sé, elige tú'));
  }
  /** El resultado corto: qué cara es, qué le conviene y un botón. Las medidas quedan guardadas para quien las quiera ver */
  function armaFicha() {
    if (r.duda) return armaDuda();
    const m = r.medidas, [a, b] = r.tipos, T = TIPOS[a.tipo], pct = t => Math.round(t.parte * 100), dos = b && b.parte > a.parte * .62, fila = (k, nombre, valor, menos, mas) => { const p = m[k].de100, d = Math.min(19, Math.floor(p / 5)); return nodo('div.cota', {}, nodo('dt', {}, nombre, ' ', nodo('b', {}, valor)), nodo('dd', {}, nodo('span.dientes', { 'aria-hidden': 'true' }, ...Array.from({ length: 20 }, (_, i) => nodo('i' + (i === d ? '.mia' : '')))), p >= 50 ? `${mas} que ${p} de cada\u00a0100` : `${menos} que ${100 - p} de cada\u00a0100`)); };
    const medidas = r.aMano ? null : nodo('details.mas-info', { ontoggle: e => { if (estado === 'listo' && r) muestraVista(e.target.open ? 'medidas' : 'cara'); } }, nodo('summary', {}, 'Ver mis medidas'), nodo('div', {}, r.elegida || r.confirmada ? null : nodo('p', {}, `Se parece un ${pct(a)}\u00a0% a una cara ${T.es}`, b && pct(b) >= 8 ? ` y un ${pct(b)}\u00a0% a una ${TIPOS[b.tipo].es}.` : '.'), nodo('dl', {}, fila('largo', 'Largo', coma(m.largo.valor), 'Más corta', 'Más larga'), fila('frente', 'Frente', r.valores.frente, 'Más angosta', 'Más ancha'), fila('mandibula', 'Mandíbula', r.valores.mandibula, 'Más angosta', 'Más ancha'), fila('angulo', 'Ángulo', Math.round(m.angulo.valor) + '°', 'Más marcado', 'Más suave')), !r.elegida && nodo('p', {}, lectura(a.tipo, m)), ...(r.avisos || []).map(t => nodo('p.nota', {}, t)), nodo('p.nota', {}, 'El largo y los anchos se comparan con tus pómulos. En pruebas con 500 fotos, cuando no hay duda la forma sale bien en 79 de cada 100. Cuando la hay, te preguntamos. Casi todas eran de mujeres: con hombres puede acertar menos.')));
    const otra = nodo('details.mas-info', {}, nodo('summary', {}, r.elegida ? 'Elegir otra forma' : '¿No crees que sea esa? Cámbiala'), nodo('div', {}, r.contorno && nodo('p', {}, 'La línea roja es el borde de tu cara. Elige la que mejor calce.'), formasDeCara(cambiaCara, a.tipo)));
    ficha.replaceChildren(nodo('div.tu-cara', {}, silueta(a.tipo), nodo('div', {}, nodo('h2', { id: 't-ficha', tabindex: '-1' }, `Tu cara es ${T.es}.`), nodo('p.como', {}, dos && !r.confirmada ? `También tiene algo de ${TIPOS[b.tipo].es}: contamos las dos.` : T.como))), nodo('p.conviene', {}, T.busca), nodo('button.boton.rojo', { type: 'button', onclick: aLosCortes }, 'Ver qué cortes me quedan'), ...[medidas, otra].filter(Boolean));
  }

  function limpia() { r = null; quitaRotulos(); entrada.hidden = false; ficha.hidden = zona.hidden = true; ficha.replaceChildren(); P.limpia(); }

  /* ---------- ciclo de vida ---------- */
  // al dar permiso, algunos visores recargan la página: se vuelve al espejo en vez de dejar a la persona arriba
  const recuerda = () => { try { sessionStorage.setItem('thomas-espejo', Date.now()); } catch { /* sin permiso */ } }, olvida = () => { try { sessionStorage.removeItem('thomas-espejo'); } catch { /* sin permiso */ } };
  try { const t = +sessionStorage.getItem('thomas-espejo'); olvida(); if (t && Date.now() - t < 25000) addEventListener('load', () => setTimeout(() => { raiz.scrollIntoView(); di('Listo el permiso. Toca otra vez para prender la cámara.'); }, 400)); } catch { /* sin permiso */ }
  const fondo = new Image(); fondo.src = new URL('../img/frente.webp', import.meta.url); fondo.decode().then(() => { V.fondo = fondo; if (estado === 'espera' && V.W) V.espera(); }).catch(() => {});
  let vista = false; new IntersectionObserver(([e]) => { if (e.isIntersecting && !vista) { vista = true; raiz.classList.add('prendido'); if (estado === 'espera' && !orden.textContent) espera(true); } else if (!e.isIntersecting && (estado === 'vivo' || (estado === 'carga' && video.srcObject))) { apaga(video); espera(); } }, { threshold: .12 }).observe(marco);
  addEventListener('pagehide', () => apaga(video)); document.addEventListener('visibilitychange', () => { if (document.hidden && estado === 'vivo') { apaga(video); espera(); } });
  new ResizeObserver(() => { if (!V.W || (lienzo.clientWidth === V.W && lienzo.clientHeight === V.H)) return; if (estado === 'espera') { const t = orden.textContent; V.mide(); rotula(V.espera()); di(t); } else if (estado === 'listo' && r) muestraVista(ver); }).observe(lienzo);
  espera(); window.__medidor = { V, P, get r() { return r; }, get estado() { return estado; } };
}
