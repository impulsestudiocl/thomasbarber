// Los cursos, completos dentro de la página: elegir, ver el temario con fechas, escoger sillón e inscribirse.
import datos from './datos.js';
import { miCupo, tomaCupo, sueltaCupo } from './agenda.js';
import { ahora, suma, semana, largo, aHora, aMin, mayus, pesos, resuelve, calendario } from './fechas.js';
import { nodo, contacto, revisaContacto, borrador } from './nodo.js';

const $ = s => document.querySelector(s), plural = (n, a, b) => `${n} ${n === 1 ? a : b}`, corta = d => largo(d).replace(/^\S+ /, ''), todos = d => (d.endsWith('s') ? d : d + 's');
const SILLON = '<svg viewBox="0 0 60 66" aria-hidden="true"><rect class="metal" x="21" y="1" width="18" height="9" rx="3"/><rect class="metal" x="27" y="8" width="6" height="8"/><rect class="metal" x="4" y="20" width="10" height="28" rx="5"/><rect class="metal" x="46" y="20" width="10" height="28" rx="5"/><rect class="cuero" x="12" y="14" width="36" height="36" rx="9"/><rect class="cuero" x="9" y="46" width="42" height="15" rx="7"/><g class="gente"><path d="M30 19c15 0 21 9 21 20 0 8-9 13-21 13S9 47 9 39c0-11 6-20 21-20Z"/><circle cx="30" cy="36" r="10.5"/></g></svg>';

export function cursos() {
  const elige = $('#elige-curso'), panel = $('#curso'), hoy = ahora().dia, G = datos.cursos.map(c => ({ ...c, grupos: c.grupos.map(g => ({ ...g, empieza: resuelve(g.empieza) })).filter(g => g.empieza > hoy) })); let c = G.find(q => miCupo(q.id)) || G[0], g = null, sillon = null;

  elige.append(...G.map(q => nodo('label.partida', {}, nodo('input', { type: 'radio', name: 'curso', value: q.id, checked: q === c }), nodo('img', { src: `img/${q.imagen}`, alt: '', loading: 'lazy' }), nodo('b', {}, q.nombre), nodo('span', {}, plural(q.clases.length, 'clase', 'clases')), nodo('span', {}, pesos(q.precio)))));
  elige.addEventListener('input', v => { muestra(v.target.value); });

  const dias = (q, gr) => q.clases.map((_, i) => suma(gr.empieza, i * 7)), libres = (q, gr) => q.sillones - gr.tomados.length;
  function muestra(id, anima = true) { c = G.find(q => q.id === id); const m = miCupo(id); g = m ? c.grupos.find(q => q.id === m.grupo) || c.grupos[0] : c.grupos.find(q => libres(c, q) > 0) || c.grupos[0] || null; sillon = m?.sillon || null; for (const r of elige.querySelectorAll('input')) r.checked = r.value === id; pinta(anima); }

  function temario() {
    const F = g ? dias(c, g) : [];
    return nodo('ol.temario', {}, ...c.clases.map(([t, d], i) => nodo('li', {}, nodo('details', { open: i === 0 }, nodo('summary', {}, nodo('b', {}, t), F[i] && nodo('time', { datetime: F[i] }, corta(F[i]))), nodo('p', {}, d)))));
  }
  function pinta(anima) {
    const m = miCupo(c.id), fin = g && aHora(aMin(g.hora) + c.horas * 60);
    panel.replaceChildren(
      nodo('div.programa', {}, nodo('h2', { id: 't-curso' }, c.nombre), nodo('p.para', {}, c.para), nodo('div', { id: 'temario' }, temario()), nodo('h3', {}, 'Qué llevar'), nodo('ul.traer', {}, ...c.traer.map(t => nodo('li', {}, t)))),
      m && g ? alumno(m, fin) : c.grupos.length ? inscribe() : nodo('div.cupo', {}, nodo('h3', {}, 'Sin fechas abiertas'), nodo('p', {}, 'Cuando se abra un grupo aparece aquí, con sus sillones.')));
    if (anima) { panel.classList.remove('entra'); void panel.offsetWidth; panel.classList.add('entra'); }
  }

  /* ---------- inscribirse ---------- */
  function inscribe() {
    const B = borrador.lee(), sala = nodo('div.sala', { role: 'group', 'aria-label': 'Sillones' }), boton = nodo('button.boton.rojo', { type: 'submit' }), error = nodo('p.error', { role: 'alert', hidden: true }), rotula = () => { boton.textContent = sillon ? `Tomar el sillón ${sillon}` : 'Inscribirme'; };
    const llena = () => { sala.replaceChildren(nodo('span.espejo', { 'aria-hidden': 'true' }), ...Array.from({ length: c.sillones }, (_, i) => { const n = i + 1, t = g.tomados.includes(n), s = nodo('label.sillon' + (t ? '.tomado' : ''), {}, nodo('input', { type: 'radio', name: 'sillon', value: String(n), disabled: t, checked: sillon === n, 'aria-label': `Sillón ${n}${t ? ', ocupado' : ''}` })); s.insertAdjacentHTML('beforeend', SILLON); s.append(nodo('b', { 'aria-hidden': 'true' }, String(n))); return s; })); rotula(); };
    const f = nodo('form.cupo', { novalidate: true, id: 'f-curso' }, nodo('p.valor', {}, pesos(c.precio), nodo('span', {}, `${plural(c.clases.length, 'clase', 'clases')} de ${c.horas} horas`)),
      nodo('fieldset', {}, nodo('legend', {}, 'Elige tu grupo'), ...c.grupos.map(q => { const l = libres(c, q); return nodo('label.grupo', {}, nodo('input', { type: 'radio', name: 'grupo', value: q.id, checked: q === g, disabled: !l }), nodo('b', {}, `${mayus(todos(semana(q.empieza)))}, ${q.hora} a ${aHora(aMin(q.hora) + c.horas * 60)}`), nodo('span', {}, `Parte el ${corta(q.empieza)}. ${l ? (l === 1 ? 'Queda un sillón.' : `Quedan ${l} sillones.`) : 'Lleno.'}`)); })),
      nodo('fieldset', {}, nodo('legend', {}, 'Elige tu sillón'), sala), ...contacto('curso', B), error, boton, datos.ejemplo && nodo('p.muestra', {}, 'Temario, valores, fechas y cupos de ejemplo.'));
    llena();
    f.addEventListener('input', v => { const { name, value } = v.target; error.hidden = true; if (name === 'grupo') { g = c.grupos.find(q => q.id === value); sillon = null; llena(); $('#temario').replaceChildren(temario()); } if (name === 'sillon') { sillon = +value; rotula(); } borrador.pon({ nombre: f.querySelector('#curso-nombre').value, fono: f.querySelector('#curso-fono').value }); });
    f.addEventListener('submit', async v => { v.preventDefault(); if (!sillon) { error.textContent = 'Falta elegir un sillón.'; error.hidden = false; sala.querySelector('input:not(:disabled)')?.focus(); return; } const d = revisaContacto('curso'); if (!d) return; boton.disabled = true; await tomaCupo({ curso: c.id, grupo: g.id, sillon, ...d }); pinta(false); const t = $('#mi-curso'); t.focus({ preventScroll: true }); const r = t.getBoundingClientRect(); if (r.top < 80 || r.top > innerHeight * .7) scrollTo(0, r.top + scrollY - 110); });
    return f;
  }

  /* ---------- ya inscrito: tu curso ---------- */
  function alumno(m, fin) {
    const F = dias(c, g), i = Math.max(0, F.findIndex(d => d >= hoy)), pie = nodo('div.acciones', {}), normal = () => pie.replaceChildren(nodo('button.enlace', { type: 'button', onclick: seguro }, 'Soltar mi cupo'));
    const seguro = () => { pie.replaceChildren(nodo('span', {}, '¿Soltamos tu sillón?'), nodo('button.enlace', { type: 'button', onclick: async () => { await sueltaCupo(c.id); sillon = null; pinta(false); } }, 'Sí, soltar'), nodo('button.enlace', { type: 'button', onclick: normal }, 'No, lo quiero')); pie.querySelector('button').focus(); }; normal();
    return nodo('div.cupo.mio', {}, nodo('h3', { id: 'mi-curso', tabindex: '-1' }, `${m.nombre.split(' ')[0]}, el sillón ${m.sillon} es tuyo.`),
      nodo('p.proxima', {}, i ? 'Tu próxima clase' : 'Tu primera clase', nodo('b', {}, mayus(largo(F[i]))), `${g.hora} a ${fin}. ${c.clases[i][0]}.`), nodo('p', {}, datos.direccion),
      nodo('a.boton.negro', { href: calendario({ titulo: `Curso ${c.nombre}, Thomas Barber`, dia: g.empieza, hora: g.hora, minutos: c.horas * 60, lugar: datos.direccion, texto: c.clases.map(([t], k) => `Clase ${k + 1}: ${t}`).join('\n'), veces: c.clases.length }), target: '_blank', rel: 'noopener' }, 'Agregar las clases a Google Calendar'), pie, datos.ejemplo && nodo('p.muestra', {}, 'Página de muestra: el cupo quedó guardado solo en este equipo. A Thomas todavía no le llega.'));
  }
  muestra(c.id, false); return { muestra };
}
