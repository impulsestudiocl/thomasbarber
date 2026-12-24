// El cuestionario: una pregunta por pantalla, con respuestas grandes. Se toca una y pasa sola a la siguiente.
import { nodo } from './nodo.js';
import { PREGUNTAS } from './cortes.js';

const L = Object.entries(PREGUNTAS), quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** pelo: respuestas de antes · solo: la única que se quiere cambiar (o nada) · nuevas: si es primera vez, no se marca ninguna · listo(pelo) · sale(): volver sin cambiar */
export function cuestionario({ pelo, solo, nuevas, listo, sale, arriba }) {
  const caja = nodo('div.prueba'), dichas = new Set(nuevas ? [] : L.map(([k]) => k)); let i = solo ? L.findIndex(([k]) => k === solo) : 0, espera = 0; pelo = { ...pelo };
  const pasa = d => { i += d; if (solo || i >= L.length) return listo(pelo); pinta(d); };
  function pinta(d) {
    const [k, { pregunta, opciones }] = L[i], O = Object.entries(opciones), titulo = nodo('h2', { tabindex: '-1' }, pregunta);
    const cartas = nodo('div.respuestas', { 'data-n': O.length }, ...O.map(([v, { t, d }]) => nodo('button.respuesta', { type: 'button', value: v, 'aria-pressed': String(dichas.has(k) && String(pelo[k]) === v), onclick: e => {
      if (espera) return; pelo[k] = v; dichas.add(k); for (const b of cartas.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); espera = setTimeout(() => { espera = 0; pasa(1); }, quieto ? 60 : 300);
    } }, nodo('b', {}, t), nodo('span', {}, d))));
    caja.replaceChildren(nodo('div.avance', {}, !solo && nodo('span.dientes-avance', { 'aria-hidden': 'true' }, ...L.map((_, n) => nodo('i' + (n < i ? '.ya' : n === i ? '.va' : '')))), nodo('p', {}, solo ? 'Cambia tu respuesta' : `Pregunta ${i + 1} de ${L.length}`)), titulo, cartas,
      nodo('div.pasos', {}, solo ? nodo('button.enlace', { type: 'button', onclick: sale }, 'Dejarlo como estaba') : [i > 0 && nodo('button.enlace', { type: 'button', onclick: () => pasa(-1) }, 'Volver'), nodo('button.enlace.salta', { type: 'button', onclick: () => pasa(1) }, 'No sé, saltar')]));
    if (d) { if (!quieto) for (const [n, c] of [titulo, ...cartas.children].entries()) c.animate([{ opacity: 0, transform: `translateX(${d * 46}px)` }, { opacity: 1, transform: 'none' }], { duration: 340, delay: n * 40, easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'backwards' }); arriba(); titulo.focus({ preventScroll: true }); }
  }
  pinta(0); return caja;
}
