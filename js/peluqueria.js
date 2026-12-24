// Lo que viene después del espejo: las preguntas, los tres mejores cortes y la lista con todos. Cada corte lleva a sus fotos en Google; el detalle se abre en hoja.js.
import { nodo } from './nodo.js';
import { ARRIBA, FAMILIAS } from './catalogo.js';
import { recomendador, barbas, base, nombre, fotos, PREGUNTAS, PELO, NIVELES, NIVEL_CORTO, TIPOS } from './cortes.js';
import { cuestionario } from './preguntas.js';
import { hoja, peine, enGoogle } from './hoja.js';

const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches, llave = 'thomas-pelo', simple = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const lee = () => { let g = null; try { g = JSON.parse(localStorage.getItem(llave)); } catch { /* sin permiso */ } const vale = !!g && Object.entries(PREGUNTAS).every(([k, q]) => q.opciones[g[k]]); return { vale, pelo: Object.fromEntries(Object.entries(PELO).map(([k, v]) => [k, PREGUNTAS[k].opciones[g?.[k]] ? g[k] : v])) }; }, guarda = p => { try { localStorage.setItem(llave, JSON.stringify(p)); } catch { /* sin permiso */ } };
const PRIMEROS = 12, llaves = new Map(ARRIBA.map(a => [a.id, simple([a.nombre, a.alias, a.gracia, FAMILIAS[a.familia]].join(' '))]));

/** zona = #cortes · reserva = la agenda */
export function peluqueria({ zona, reserva }) {
  let r = null, R = null, B = [], { vale: contestado, pelo } = lee(), tres = [], orden = [], familia = 'todos', busca = '', todos = false, desde = null;
  const H = hoja({ reserva, alCerrar: () => { if (desde?.isConnected) desde.focus({ preventScroll: true }); } });
  const arriba = () => { const y = zona.getBoundingClientRect().top + scrollY - document.querySelector('.barra').offsetHeight; if (Math.abs(scrollY - y) > 4) scrollTo({ top: y, behavior: 'auto' }); };
  const abreHoja = (c, e) => { desde = e?.currentTarget || null; H.abre(c, { r, R, pelo, barbas: B, barba: pelo.barba === 'no' ? 'afeitado' : B[0].id }); };

  /* ---------- preguntas ---------- */
  function pregunta(solo) { zona.dataset.paso = 'preguntas'; zona.replaceChildren(cuestionario({ pelo, solo, nuevas: !contestado, arriba, sale: () => { muestra(); arriba(); }, listo(p) { pelo = p; contestado = true; guarda(p); muestra(true); arriba(); zona.querySelector('h2')?.focus({ preventScroll: true }); } })); }

  /* ---------- resultado ---------- */
  function calcula() { R = recomendador(r, pelo); B = barbas(r, pelo); if (pelo.barba !== 'no') B = [...B.filter(b => b.id !== 'afeitado'), ...B.filter(b => b.id === 'afeitado')]; tres = R.primeros(3); orden = [...tres, ...R.lista().filter(q => !tres.some(t => t.id === q.id))]; }
  const podio = nodo('ol.podio'), lista = nodo('ul.lista-cortes'), mas = nodo('button.boton.blanco', { type: 'button', onclick: () => { const n = lista.childElementCount; todos = true; muro(); lista.children[n]?.querySelector('button').focus(); } }), cuenta = nodo('p.cuenta', { role: 'status' });
  function muestra(anima) {
    zona.dataset.paso = 'resultado'; calcula(); familia = 'todos'; busca = ''; todos = false; const T = TIPOS[r.tipos[0].tipo];
    const E = R.evita(), dichas = new Set(), porque = q => { const L = R.contra(q).filter(t => !dichas.has(t)); L.forEach(t => dichas.add(t)); return L.join(' '); };
    zona.replaceChildren(
      nodo('section.mejores', { 'aria-labelledby': 't-mejores' }, nodo('h2', { id: 't-mejores', tabindex: '-1' }, 'Tus tres mejores cortes.'), nodo('p.bajada', {}, `Para una cara ${T.es} y ese pelo. Mira en Google cómo le queda a otra gente.`), podio,
        nodo('div.respondiste', { role: 'group', 'aria-label': 'Tus respuestas' }, nodo('p', {}, '¿Algo no calza? Tócalo y cámbialo.'), nodo('div', {}, ...Object.entries(PREGUNTAS).map(([k, q]) => nodo('button', { type: 'button', onclick: () => { pregunta(k); arriba(); } }, nodo('span', {}, q.corta), ' ', nodo('b', {}, q.opciones[pelo[k]].t)))))),
      nodo('section.muestrario', { 'aria-labelledby': 't-todos' }, nodo('h2', { id: 't-todos' }, 'O elige entre todos.'), nodo('p.bajada', {}, `${orden.length < ARRIBA.length ? `De ${ARRIBA.length} cortes, estos ${orden.length} se pueden hacer con tu pelo` : `Son ${ARRIBA.length} cortes`}. Van del que más al que menos te queda.`), filtros(), cuenta, lista, mas),
      nodo('section.evita', {}, ...(E.length ? [nodo('h2', {}, 'Mejor evita.'), nodo('ul', {}, ...E.map(q => nodo('li', {}, nodo('b', {}, nombre(q)), nodo('p', {}, porque(q) || 'Por lo mismo que el anterior.'), enGoogle(fotos(q), nombre(q), 'enlace'))))] : [nodo('h2', {}, 'Nada que evitar.'), nodo('p', {}, 'Con tu cara y tu pelo, ningún corte de la lista te juega en contra.')]), nodo('p.nota', {}, 'Esto se basa en reglas de barbería, no en ciencia: sirve para llegar con una idea clara. Los remolinos y la densidad de tu pelo los ve Thomas en el sillón.')));
    podio.replaceChildren(...tres.map(c => { const p = R.porque(c), n = R.nivel(c); return nodo('li.mejor-corte', {}, nodo('p.nivel', {}, peine(n), NIVELES[n]), nodo('h3', {}, nombre(c)), nodo('p', {}, p.si[0] || base(c.id).gracia), nodo('div', {}, enGoogle(fotos(c), nombre(c)), nodo('button.enlace', { type: 'button', 'aria-label': `Cómo pedirlo: ${nombre(c)}`, onclick: e => abreHoja(c, e) }, 'Cómo pedirlo'))); }));
    if (anima && !quieto) [...podio.children].forEach((n, i) => n.animate([{ opacity: 0, transform: 'translateY(50px)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 70 + i * 90, easing: 'cubic-bezier(.16, .9, .24, 1)', fill: 'backwards' }));
    muro();
  }

  /* ---------- todos los cortes ---------- */
  function filtros() {
    const hay = new Set(orden.map(q => base(q.id).familia));
    return nodo('div.filtros', {}, nodo('label.busca', {}, nodo('span', {}, 'Busca por nombre'), nodo('input', { type: 'search', id: 'busca-corte', placeholder: 'mullet, crop, trenzas', autocomplete: 'off', oninput: e => { busca = simple(e.target.value.trim()); todos = false; muro(); } })), nodo('div.familias', { role: 'group', 'aria-label': 'Tipo de corte' }, ...Object.entries(FAMILIAS).filter(([k]) => k === 'todos' || hay.has(k)).map(([k, t]) => nodo('button', { type: 'button', value: k, 'aria-pressed': String(k === familia), onclick: e => { for (const b of e.currentTarget.parentNode.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); familia = k; todos = false; muro(); } }, t))));
  }
  function muro() {
    const L = orden.filter(q => (familia === 'todos' || base(q.id).familia === familia) && (!busca || busca.split(/\s+/).every(p => llaves.get(q.id).includes(p)))), n = todos || busca || familia !== 'todos' ? L.length : Math.min(L.length, PRIMEROS);
    lista.replaceChildren(...L.slice(0, n).map(q => { const z = R.nivel(q), a = base(q.id); return nodo('li', {}, nodo('button', { type: 'button', onclick: e => abreHoja(q, e) }, nodo('b', {}, a.nombre), nodo('span.va', {}, peine(z), NIVEL_CORTO[z])), enGoogle(fotos(q), nombre(q), 'fotos', 'Ver fotos')); })); mas.hidden = n >= L.length; mas.textContent = `Ver los ${L.length - n} que faltan`;
    cuenta.textContent = L.length ? (busca ? `${L.length} ${L.length === 1 ? 'corte' : 'cortes'}` : '') : 'Ninguno con ese nombre. Prueba con otra palabra: los que tu tipo de pelo no permite no aparecen.';
  }

  return {
    /** d = la medición de una persona: { tipos, medidas } */
    recibe(d) { r = d; H.cierra(); zona.replaceChildren(); },
    /** Muestra las preguntas, o el resultado si ya las contestó */
    abre() { if (contestado) muestra(true); else pregunta(); },
    limpia() { r = null; H.cierra(); zona.replaceChildren(); delete zona.dataset.paso; },
  };
}
