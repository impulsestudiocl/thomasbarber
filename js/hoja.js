// La hoja de un corte: por qué te queda, fotos en Google, los lados, la barba, qué decirle al barbero y cómo cuidarlo.
import datos from './datos.js';
import { nodo } from './nodo.js';
import { pesos } from './fechas.js';
import { LADOS, FINES, NUCAS, DETALLES } from './catalogo.js';
import { arma, base, alturas, nombre, nombreLado, guion, servicio, dura, fotos, fotosBarba, NIVELES, NIVEL_CORTO, TIPOS } from './cortes.js';

const baja = t => t[0].toLowerCase() + t.slice(1);
/** La peineta que dice qué tan bien queda: 1 a 4 dientes */
export const peine = n => nodo('span.peine', { 'aria-hidden': 'true' }, ...[0, 1, 2, 3].map(i => nodo('i' + (i <= n ? '.si' : ''))));
/** El enlace a Google Imágenes. de: el nombre completo, para quien usa lector de pantalla */
export const enGoogle = (href, de, clase = 'boton.blanco', texto = 'Ver fotos en Google') => nodo('a.' + clase, { href, target: '_blank', rel: 'noopener', 'aria-label': `${texto}: ${de}` }, texto);

/** reserva: la agenda · alCerrar(): vuelve a la lista */
export function hoja({ reserva, alCerrar }) {
  let X = null, c = null, barba = 'afeitado'; // X = { r, R, pelo, barbas }
  const dicho = nodo('div.dicho-corte'), cambios = nodo('div.cambios'), pie = nodo('div.pie-hoja'), acc = {}; for (const [k, t] of [['pide', 'Qué decirle a tu barbero'], ['lados', 'Cámbiale los lados'], ['barba', 'Elige tu barba'], ['cuida', 'Cómo cuidarlo en casa']]) { const v = nodo('span.elegido'), d = nodo('div.adentro'); acc[k] = { n: nodo('details', {}, nodo('summary', {}, nodo('b', {}, t), v), d), v, d }; }
  const cuerpo = nodo('div.cuerpo-hoja', {}, dicho, cambios, ...Object.values(acc).map(a => a.n)), D = nodo('dialog.hoja', { 'aria-labelledby': 't-hoja', onclose: () => alCerrar?.(), onclick: e => { if (e.target === D) D.close(); } }, nodo('div.marco-hoja', {}, nodo('button.cierra', { type: 'button', 'aria-label': 'Cerrar', onclick: () => D.close() }), cuerpo, pie)); document.body.append(D);

  /** Opciones para elegir una. L = [[valor, nombre, texto]] */
  const elige = (n, titulo, L, valor, mejor, al) => nodo('fieldset.fichas', { 'data-n': n }, nodo('legend', {}, titulo), nodo('div', {}, ...L.map(([v, t, d, extra]) => nodo('label' + (mejor != null && String(mejor) === String(v) ? '.mejor' : ''), {}, nodo('input', { type: 'radio', name: 'h-' + n, value: String(v), checked: String(v) === String(valor), onchange: () => al(v) }), nodo('span', {}, nodo('b', {}, t), d && nodo('small', {}, d), extra)))));
  const rehace = (caja, ...h) => { const a = document.activeElement, n = caja.contains(a) && a.name, v = a?.value, y = cuerpo.scrollTop; caja.replaceChildren(...h.flat().filter(Boolean)); if (n) caja.querySelector(`[name="${n}"][value="${v}"]`)?.focus({ preventScroll: true }); cuerpo.scrollTop = y; };
  const cambia = d => { c = arma({ ...c, ...d }); pinta(); }, conBarba = () => barba !== 'afeitado', laBarba = () => X.barbas.find(b => b.id === barba);

  function pinta() {
    const { R, r, pelo } = X, T = TIPOS[r.tipos[0].tipo], a = base(c.id), g = guion(c, pelo.tipo), p = R.porque(c), n = R.nivel(c), l = LADOS[c.familia], s = servicio(c, conBarba()), S = datos.servicios.find(x => x.id === s.id) || datos.servicios[0], mejor = R.mejor(c.id).c, B = laBarba(), al = alturas(a);
    dicho.replaceChildren(nodo('p.nivel', {}, peine(n), NIVELES[n]), nodo('h2', { id: 't-hoja', tabindex: '-1' }, nombre(c)), nodo('p.alias', {}, `También le dicen ${a.alias}. ${a.gracia}`), enGoogle(fotos(c), nombre(c)), nodo('ul', {}, ...p.si.map(t => nodo('li', {}, t)), ...p.ojo.map(t => nodo('li.ojo', {}, nodo('b', {}, 'Ojo: '), baja(t)))));
    const consulta = a.pregunta || (a.permanente && a.pelo[pelo.tipo] < .8); cambios.replaceChildren(...(consulta ? [nodo('p.consulta', {}, `Antes de reservar, pregúntale a Thomas si hace ${a.permanente ? 'permanentes' : { trenzas: 'trenzas', trenzasgruesas: 'trenzas', boxbraids: 'trenzas', dreads: 'dreadlocks', dreadslargos: 'dreadlocks', twists: 'twists' }[a.id] || 'este corte'} y cuánto cobra.`)] : []));
    acc.lados.v.textContent = nombreLado(c); rehace(acc.lados.d, nodo('p.guia', {}, 'El punto rojo marca lo que mejor te queda. Las fotos de Google cambian con lo que elijas.'),
      elige('lados', 'Tipo de lados', a.lados.map(f => [f, LADOS[f].corto, typeof LADOS[f].que === 'string' ? LADOS[f].que : 'Se va acortando hasta la piel, toda la vuelta.']), c.familia, mejor.familia, f => cambia({ familia: f, altura: R.mejor(c.id, { familia: f }).c.altura, nuca: c.nuca && null })),
      l.alturas && al.length > 1 && elige('altura', '¿Hasta dónde sube?', al.map(h => [h, ['Bajo', 'Medio', 'Alto'][h], ['Se dice low', 'Se dice mid', 'Se dice high'][h]]), c.altura, R.mejor(c.id, { familia: c.familia }).c.altura, h => cambia({ altura: h })),
      l.fines && elige('fin', '¿Cómo termina?', Object.entries(FINES).map(([k, f]) => [k, f.nombre, f.nota]), c.fin, null, k => cambia({ fin: k })),
      c.nuca && elige('nuca', 'La nuca', Object.entries(NUCAS).map(([k, f]) => [k, f.nombre]), c.nuca, null, k => cambia({ nuca: k })),
      elige('detalle', 'Un detalle', Object.entries(DETALLES).map(([k, f]) => [k, f.nombre]), c.detalle, null, k => cambia({ detalle: k })), nodo('p', {}, enGoogle(fotos(c), nombre(c), 'enlace', `Ver fotos de ${baja(nombreLado(c))}`)));
    acc.barba.v.textContent = B.nombre; rehace(acc.barba.d, nodo('p.guia', {}, pelo.barba === 'no' ? `¿Y si te la dejas? A una cara ${T.es} le va bien así: ${baja(T.barba)}` : `Van de la que mejor te queda a la que menos. ${T.barba}`),
      elige('barba', 'Tipo de barba', X.barbas.map(b => [b.id, b.nombre, null, nodo('span.va', {}, peine(b.nivel), NIVEL_CORTO[b.nivel])]), barba, null, k => { barba = k; pinta(); }), nodo('div.de-barba', {}, nodo('p', {}, nodo('b', {}, B.nombre + '. '), `${B.que} ${B.porque}`), enGoogle(fotosBarba(B.id), B.nombre, 'enlace')));
    const fila = (t, d) => d && nodo('div', {}, nodo('dt', {}, t), nodo('dd', {}, d)), copia = nodo('button.enlace', { type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(mensaje(g)); copia.textContent = 'Copiado'; } catch { copia.textContent = 'No se pudo copiar'; } setTimeout(() => { copia.textContent = 'Copiar'; }, 1800); } }, 'Copiar');
    acc.pide.v.textContent = 'Léelo o muéstraselo'; rehace(acc.pide.d, nodo('dl', {}, ...[fila('Arriba', g.arriba), fila('Lados', g.lados), fila('Nuca', g.nuca), fila('Detalle', g.detalle), fila('Barba', conBarba() && B.pide)].filter(Boolean)), nodo('div.acciones', {}, copia, nodo('a.enlace', { href: `https://wa.me/${datos.whatsapp || ''}?text=${encodeURIComponent(mensaje(g))}`, target: '_blank', rel: 'noopener' }, datos.whatsapp ? 'Mandárselo a Thomas' : 'Mandarlo por WhatsApp')));
    acc.cuida.v.textContent = a.min > 1 ? `${a.min} minutos al día` : 'Casi nada'; rehace(acc.cuida.d, nodo('dl', {}, ...[fila('Peinado', a.peinado), fila('Repaso', `Cada ${dura(c)} días para que siga prolijo.`), fila('Barba', conBarba() && B.cuida)].filter(Boolean)));
    pie.replaceChildren(nodo('button.boton.rojo', { type: 'button', onclick: () => { reserva.elige(s.id, { alto: s.alto, corte: { nombre: nombre(c), cara: T.es, arriba: g.arriba, lados: g.lados, nuca: g.nuca, detalle: g.detalle, barba: conBarba() ? `${B.nombre}. ${B.pide}` : null } }); D.close(); requestAnimationFrame(() => scrollTo(0, document.querySelector('#reservar').getBoundingClientRect().top + scrollY)); } }, 'Reservar este corte'), nodo('p', {}, nodo('b', {}, pesos(S.precio)), ` ${S.nombre}, ${S.minutos}\u00a0min`, s.id === 'corte' && conBarba() ? '. La barba se pide aparte.' : ''));
  }
  const mensaje = g => [`Hola, quiero este corte: ${nombre(c)}.`, `Arriba: ${g.arriba}`, `Lados: ${g.lados}`, g.nuca && `Nuca: ${g.nuca}`, g.detalle && `Detalle: ${g.detalle}`, conBarba() && `Barba: ${laBarba().nombre}. ${laBarba().pide}`, `Tengo la cara ${TIPOS[X.r.tipos[0].tipo].es}.`].filter(Boolean).join('\n');

  return {
    /** x = { r, R, pelo, barbas, barba } */
    abre(corte, x) { X = x; c = corte; barba = x.barba; for (const a of Object.values(acc)) a.n.open = a === acc.pide; if (!D.open) D.showModal(); pinta(); cuerpo.scrollTop = 0; dicho.querySelector('h2').focus({ preventScroll: true }); },
    cierra() { if (D.open) D.close(); },
  };
}
