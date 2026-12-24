import datos from './datos.js';
import { acota, suave } from './gl.js';
import { leccion } from './leccion.js';
import { reserva } from './reserva.js';
import { cursos as armaCursos } from './cursos.js';
import { medidor } from './medidor.js';
import { DIAS, pesos, mayus, largo } from './fechas.js';

const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)], raiz = document.documentElement;

/* ---------- datos del negocio ---------- */
for (const a of $$('.servicio')) { const s = datos.servicios.find(q => q.id === a.dataset.servicio); if (s) { const p = $('.precio', a); p.textContent = `${pesos(s.precio)}, ${s.minutos} minutos`; p.hidden = false; } }
$('#ig').href = datos.instagram; $('#ig').textContent = datos.usuario; $('#donde').textContent = datos.direccion || 'Pregunta por Instagram';
if (datos.direccion && !datos.ejemplo) { const a = document.createElement('a'); a.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(datos.direccion); a.textContent = 'Cómo llegar'; $('#donde').append(document.createElement('br'), a); }
{ // horario: los días seguidos con las mismas horas van en una sola línea
  const D = [...DIAS.slice(1), DIAS[0]].map(d => [d, datos.horario[d]?.join(' a ') || 'Cerrado']), G = []; for (const [d, h] of D) { const u = G.at(-1); if (u && u.h === h) u.b = d; else G.push({ a: d, b: d, h }); }
  $('#horario').append(...G.map(g => { const c = document.createElement('div'), t = document.createElement('dt'), v = document.createElement('dd'); t.textContent = mayus(g.a === g.b ? g.a : `${g.a} a ${g.b}`); v.textContent = g.h; c.append(t, v); return c; }));
}

/* ---------- reservar y cursos ---------- */
const sigue = $('#t-sigue'), boton = $('#a-reservar');
const agenda = reserva({ avisa(h) { sigue.textContent = h ? `Sigues tú, ${h.nombre.split(' ')[0]}.` : '¿Quién sigue?'; boton.textContent = h ? `Ver mi hora del ${largo(h.dia)}` : 'Elegir mi hora'; } });
medidor({ reserva: agenda }); armaCursos(); for (const a of $$('[data-pide]')) a.addEventListener('click', () => agenda.elige(a.dataset.pide));
boton.addEventListener('click', () => { if (boton.textContent.startsWith('Ver')) requestAnimationFrame(() => $('#tarjeta').scrollIntoView({ block: 'center' })); });

/* ---------- barra y pelo: funcionan siempre, con o sin 3D ---------- */
const barra = $('.barra'), marca = $('.marca'), cursos = $('.cursos'), muro = $('.muro'), vuelta = $('.vuelta'), pelo = $('#pelo');
window.__leccion = leccion({ raiz: cursos }); const tonos = $$('[data-tono]'); let tono = null, conMarca = null;
function barraAlDia(alto) {
  let k = ''; for (const s of tonos) { const c = s.getBoundingClientRect(), a = s === cursos ? pelo.clientHeight * (s.classList.contains('cortando') ? 1 : .60) : 0; if (c.top + a < 40 && c.bottom > 40) k = s.dataset.tono; } const m = scrollY > alto * .9 && (vuelta.getBoundingClientRect().top > alto * .4 || k === 'azul');
  if (k !== tono) { barra.classList.remove('clara', 'roja', 'azul', 'noche'); if (tono = k) barra.classList.add(k); } if (m !== conMarca) marca.classList.toggle('ya', conMarca = m);
}

for (const a of $$('a[href^="#"]')) a.addEventListener('click', e => { const d = $(a.hash); if (!d) return; e.preventDefault(); scrollTo(0, d.id === 'inicio' ? 0 : d.getBoundingClientRect().top + scrollY); });

/* ---------- versión quieta ---------- */
function quieta() { raiz.classList.remove('con3d', 'lista'); for (const n of $$('.pintura, .dicho, .cuidado')) n.style.cssText = ''; raiz.classList.add('quieta'); const f = () => barraAlDia(innerHeight); addEventListener('scroll', f, { passive: true }); f(); }

/* ---------- versión con espejo ---------- */
async function conEspejo() {
  raiz.classList.add('con3d'); const { Escena, HITOS } = await import('./escena.js'), lienzo = $('#lienzo'), E = await Escena.crea(lienzo), dichos = $('#dichos'), segundo = $('.izquierda'), servicios = $$('.servicio'), cuidado = $('.cuidado'), invita = $('.invita');
  let w = 0, h = 0, pant = 0, nitidez = Math.min(devicePixelRatio || 1, matchMedia('(pointer: coarse)').matches ? 2 : 1.75), x = null, meta = 0, viva = false, antes = 0, ultimo = '', lentos = 0, cur = [0, 0], cmeta = [0, 0], encendido = 0, t0 = 0, corte = 1, armando = false;
  const mide = () => { const nw = raiz.clientWidth, nh = lienzo.clientHeight; pant = $('.fijo').clientHeight; if (nw === w && Math.abs(nh - h) < 2) return; w = nw; h = nh; ultimo = ''; };
  const ve = (n, v) => n._ve !== v && n.classList.toggle('ve', n._ve = v);
  const recorta = (n, a, b) => { const c = a <= 0 && b >= 1 ? 'none' : `inset(${(a * 100).toFixed(2)}% 0 ${((1 - b) * 100).toFixed(2)}% 0)`; if (n._c !== c) n.style.clipPath = n._c = c; };   // solo se ve entre a y b

  function textos(x) { // cada pedazo que cae borra un texto y deja el siguiente
    const s = HITOS.servicios, paso = i => suave(s[i] - .60, s[i] - .02, x), l = [paso(0), paso(1), paso(2)];
    ve(dichos, x > HITOS.cae1 && l[0] < 1); const seg = x > HITOS.cae2 - .1 ? '' : 'hidden'; if (segundo._s !== seg) segundo.style.visibility = segundo._s = seg; recorta(dichos, l[0], 1);
    servicios.forEach((n, i) => { const v = l[i] > 0 && (i === 2 || l[i + 1] < 1); ve(n, v); if (v) recorta(n, i < 2 ? l[i + 1] : 0, l[i]); });
    const o = 1 - acota(x / .22); if (cuidado._o !== o) { cuidado.style.opacity = cuidado._o = o; cuidado.style.visibility = o ? 'visible' : 'hidden'; }
  }
  function cuadro(ahora) {
    const dt = Math.min(.05, (ahora - antes) / 1000 || .016); mide(); const Y = scrollY; meta = Y / pant; if (x === null) x = meta;
    const vIni = vuelta.offsetTop / pant; if (Math.abs(meta - x) > 2.2) { armando = meta > vIni + .3 && meta < vIni + 1.5; x = armando ? vIni - .33 : meta; }   // «Reservar» salta directo y el espejo se arma solo
    x += (meta - x) * (1 - Math.exp(-dt * (armando ? 2.4 : 13))); if (Math.abs(meta - x) < .0006) { x = meta; armando = false; }
    cur = cur.map((c, i) => Math.abs(cmeta[i] - c) < .002 ? cmeta[i] : c + (cmeta[i] - c) * (1 - Math.exp(-dt * 6))); E.cursor = cur;
    if (encendido < 1) { const t = Math.max(0, ahora - t0) / 130; E.tubos = encendido = [.10, .75, .12, .90, .35, .98, 1][Math.min(6, Math.floor(t))]; }
    const a = muro.offsetHeight / pant, enMuro = x < a, enVuelta = x > vIni - 1.02 && x < vIni + 2.3, local = (x - vIni + .35) / 1.25; let clave = '';
    const c = cur.map(v => v.toFixed(3)).join(), tijera = x > HITOS.servicios[0] - .7 && x < HITOS.servicios[1], vivo = x !== meta || encendido < 1 || cur[0] !== cmeta[0] || cur[1] !== cmeta[1];
    if (tijera) { const k = acota((x - HITOS.servicios[0] + .15) / .75), v = 1 - .5 * (1 - Math.cos(k * Math.PI * 4)); corte = v; }
    const quietoMuro = x > HITOS.lee2 + .05 && x < HITOS.servicios[0] - .7;
    if (enMuro) { textos(x); clave = quietoMuro ? 'v' : `m${x.toFixed(4)},${c},${encendido}`; } else if (enVuelta) clave = `f${acota(local).toFixed(4)},${c}`;
    ve(invita, enVuelta && local > .93); const vid = enMuro || (enVuelta && local > .5); if (vid !== barra._v) barra.classList.toggle('vidrio', barra._v = vid);
    if (clave + w + h + nitidez !== ultimo) { if (clave) { E.mide(w, h, nitidez); E._abre = corte; if (enMuro) E.historia(x); else E.final(acota(local)); lienzo.style.visibility = 'visible'; } else lienzo.style.visibility = 'hidden'; ultimo = clave + w + h + nitidez;
      // si el equipo no alcanza, se baja la nitidez de a poco y no se vuelve a subir
      if (ahora - antes > 21 && ahora - antes < 90) { if (++lentos > 14 && nitidez > .8) { nitidez = Math.max(.8, nitidez * .84); lentos = 0; } } else lentos = Math.max(0, lentos - .35); }
    barraAlDia(pant); antes = ahora; if (vivo) requestAnimationFrame(cuadro); else viva = false;
  }
  const despierta = () => { if (!viva) { viva = true; antes = performance.now(); requestAnimationFrame(cuadro); } };
  mide(); E.mide(w, h, nitidez); E.tubos = 1; E.calienta(); E.tubos = 0; t0 = performance.now(); if (scrollY > 30) { encendido = 1; E.tubos = 1; } raiz.classList.add('lista'); despierta();
  addEventListener('scroll', despierta, { passive: true }); addEventListener('resize', despierta); new ResizeObserver(despierta).observe(lienzo);
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => { cmeta = [e.clientX / w * 2 - 1, e.clientY / h * 2 - 1]; despierta(); }, { passive: true });
  lienzo.addEventListener('webglcontextlost', e => { e.preventDefault(); quieta(); });
  window.__escena = E;
}
if (raiz.classList.contains('quieta')) quieta(); else conEspejo().catch(e => { console.warn(e); quieta(); });
