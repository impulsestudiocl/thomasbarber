// Pedir hora: servicio, día y diente de la peineta. Al final queda la tarjeta con tu hora.
import datos from './datos.js';
import { bloques, estado, miHora, pideHora, sueltaHora } from './agenda.js';
import { ahora, suma, semana, aFecha, aHora, aMin, largo, mayus, pesos, calendario, MESES } from './fechas.js';
import { nodo, contacto, revisaContacto, borrador } from './nodo.js';
import { Pelo, desde } from './pelo.js';

const $ = s => document.querySelector(s), ALTOS = [['bajo', .66], ['medio', .47], ['alto', .28]], SEMANAS = 3;
const servicio = id => datos.servicios.find(s => s.id === id), con = (s, alto) => (s.alto && alto ? s.nombre.replace('Degradado', `Degradado ${alto}`) : s.nombre);

export function reserva({ avisa }) {
  const forma = $('#f-hora'), listaS = $('#servicios-lista'), altos = $('#altos'), dias = $('#dias'), peinetas = $('#peinetas'), tarjeta = $('#tarjeta'), hoy = ahora().dia, B = borrador.lee();
  const e = { servicio: servicio(B.servicio) ? B.servicio : datos.servicios[0].id, alto: B.alto || 'medio', dia: null, hora: null, cambia: null, corte: null };
  let puesta = miHora();

  /* ---------- servicio ---------- */
  listaS.append(...datos.servicios.map(s => nodo('label.fila', {}, nodo('input', { type: 'radio', name: 'servicio', value: s.id, checked: e.servicio === s.id }), nodo('b', {}, s.nombre), nodo('span', {}, `${s.minutos} min`), nodo('span.valor', {}, pesos(s.precio)))));
  const muestras = ALTOS.map(([n, h]) => { const c = nodo('canvas', { 'aria-hidden': 'true' }); altos.append(nodo('label.alto', {}, nodo('input', { type: 'radio', name: 'alto', value: n, checked: e.alto === n }), c, nodo('span', {}, mayus(n)))); return [c, h]; });
  const verAltos = () => { const s = servicio(e.servicio), v = !!s?.alto; altos.parentElement.hidden = !v; if (v) for (const [c, h] of muestras) { const p = new Pelo(c, { paso: 4.2, base: 24, largo: desde(h), semilla: 5 }); if (p.mide()) p.pinta(); } };

  /* ---------- días: tres semanas, de lunes a domingo ---------- */
  const lunes = suma(hoy, -((aFecha(hoy).getDay() + 6) % 7)), D = Array.from({ length: SEMANAS * 7 }, (_, i) => suma(lunes, i));
  function pintaDias() {
    const m = servicio(e.servicio)?.minutos || datos.bloque, meses = [...new Set(D.filter(d => d >= hoy).map(d => aFecha(d).getMonth()))].map(i => MESES[i]); $('#mes').textContent = mayus(meses.join(' y '));
    dias.replaceChildren(...['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'].map(d => nodo('span.sem', { 'aria-hidden': 'true' }, d)), ...D.map(d => { const E = d < hoy ? null : estado(d, m, e.cambia), l = E ? [...E.values()].filter(v => v === 'libre').length : 0, cerrado = E && !E.size, txt = d < hoy ? 'ya pasó' : cerrado ? 'cerrado' : l ? `${l} horas libres` : 'sin horas'; if (!l && e.dia === d) e.dia = e.hora = null;
      return nodo('label.dia' + (l ? '' : '.no') + (d === hoy ? '.hoy' : ''), {}, nodo('input', { type: 'radio', name: 'dia', value: d, disabled: !l, checked: e.dia === d, 'aria-label': `${largo(d)}, ${txt}` }), nodo('b', {}, String(aFecha(d).getDate())), nodo('span', { 'aria-hidden': 'true' }, d === hoy ? 'hoy' : d < hoy ? '' : cerrado ? 'cerrado' : l ? '' : 'lleno')); }));
  }

  /* ---------- la peineta ---------- */
  function pintaPeineta(anima) {
    const s = servicio(e.servicio), m = s?.minutos || datos.bloque, d = e.dia || D.find(q => q >= hoy && [...estado(q, m, e.cambia).values()].includes('libre')) || hoy; if (!e.dia) { e.dia = d; const r = dias.querySelector(`[value="${d}"]`); if (r) r.checked = true; }
    const E = estado(d, m, e.cambia), Q = bloques(d); if (e.hora != null && E.get(e.hora) !== 'libre') e.hora = null; $('#t-dia').textContent = mayus(largo(d)); const libres = [...E.values()].filter(v => v === 'libre').length; $('#libres').textContent = libres === 1 ? 'Queda una hora' : `Quedan ${libres} horas`;
    peinetas.replaceChildren(...[false, true].map(t => { const P = Q.filter(b => b.tarde === t); return P.length ? nodo('div.peineta' + (anima ? '.nueva' : ''), { style: `--n:${P.length}`, role: 'group', 'aria-label': t ? 'Tarde' : 'Mañana' }, nodo('span.lomo', { 'aria-hidden': 'true' }, t ? 'Tarde' : 'Mañana'), ...P.map((b, i) => { const v = E.get(b.m); return nodo('label.diente.' + v, { style: `--i:${i}`, title: v === 'corta' ? `No alcanza para ${m} minutos` : null }, nodo('input', { type: 'radio', name: 'hora', value: String(b.m), disabled: v !== 'libre', checked: e.hora === b.m, 'aria-label': aHora(b.m) + (v === 'tomada' ? ', tomada' : v === 'corta' ? ', no alcanza el tiempo' : v === 'pasada' ? ', ya pasó' : '') }), nodo('span', {}, aHora(b.m))); })) : null; }).filter(Boolean)); marcaDientes();
  }
  const N = () => (servicio(e.servicio)?.minutos || datos.bloque) / datos.bloque;
  function marcaDientes(sobre = null) { for (const l of peinetas.querySelectorAll('.diente')) { const m = +l.firstChild.value, en = b => b != null && m >= b && m < b + N() * datos.bloque; l.classList.toggle('mio', en(e.hora)); l.classList.toggle('va', en(sobre)); } }
  peinetas.addEventListener('pointerover', v => { const l = v.target.closest('.diente'); if (v.pointerType === 'mouse') marcaDientes(l?.classList.contains('libre') ? +l.firstChild.value : null); }); peinetas.addEventListener('pointerleave', () => marcaDientes());

  /* ---------- la tarjeta ---------- */
  const F = contacto('hora', B), boton = nodo('button.boton.rojo', { type: 'submit' }, 'Confirmar mi hora'), aviso = nodo('p.error', { id: 'hora-error', role: 'alert', hidden: true });
  const lineas = h => { const s = servicio(h.servicio); return [h.corte?.nombre || con(s, h.alto), `${h.corte ? con(s, h.alto) + ', ' : ''}${s.minutos} minutos, ${pesos(s.precio)}`]; };
  const pedido = h => h.corte && nodo('p.pedido', {}, nodo('span', {}, `Arriba: ${h.corte.arriba}`), nodo('span', {}, `Lados: ${h.corte.lados}`), h.corte.nuca && nodo('span', {}, `Nuca: ${h.corte.nuca}`), h.corte.detalle && nodo('span', {}, `Detalle: ${h.corte.detalle}`), h.corte.barba && nodo('span', {}, `Barba: ${h.corte.barba}`));
  function pintaTarjeta() {
    const s = servicio(e.servicio), t = $('#talon'), lista = puesta && !e.cambia, h = lista ? puesta : null; tarjeta.classList.toggle('lista', !!lista);
    if (lista) t.replaceChildren(nodo('p.cuando', {}, mayus(largo(h.dia)), nodo('b', {}, h.hora)), nodo('p.que', {}, ...lineas(h).map(l => nodo('span', {}, l))), pedido(h) || '', nodo('p.donde', {}, datos.direccion));
    else t.replaceChildren(nodo('p.cuando', {}, e.dia ? mayus(largo(e.dia)) : 'Elige un día', e.hora != null ? nodo('b', {}, aHora(e.hora)) : nodo('b.vacia', {}, 'Elige tu hora')), nodo('p.que', {}, ...(s ? lineas(e) : ['Falta elegir el servicio']).map(l => nodo('span', {}, l))), pedido(e) || '', nodo('p.donde', {}, datos.direccion));
    const c = $('#campos'); if (lista) c.replaceChildren(...despues(h)); else if (!c.contains(boton)) c.replaceChildren(...F, aviso, boton, ...(datos.ejemplo ? [nodo('p.muestra', {}, 'Horas y precios de ejemplo.')] : [])); boton.textContent = e.cambia ? 'Guardar el cambio' : 'Confirmar mi hora'; avisa(puesta);
  }
  function despues(h) {
    const s = servicio(h.servicio), texto = `Hola Thomas, soy ${h.nombre}. Pedí hora para ${con(s, h.alto).toLowerCase()} el ${largo(h.dia)} a las ${h.hora}.${h.corte ? ` Tengo la cara ${h.corte.cara} y quiero: ${h.corte.nombre}. Arriba: ${h.corte.arriba} Lados: ${h.corte.lados}${h.corte.nuca ? ` Nuca: ${h.corte.nuca}` : ''}${h.corte.detalle ? ` Detalle: ${h.corte.detalle}` : ''}${h.corte.barba ? ` Barba: ${h.corte.barba}` : ''}` : ''}`, ultimo = nodo('div.acciones', {}), normal = () => ultimo.replaceChildren(nodo('button.enlace', { type: 'button', onclick: () => { e.cambia = h.id; e.servicio = h.servicio; e.alto = h.alto || e.alto; e.corte = h.corte || null; e.dia = h.dia; e.hora = aMin(h.hora); todo(); $('#t-dia').scrollIntoView({ block: 'center' }); } }, 'Cambiar la hora'), nodo('button.enlace', { type: 'button', onclick: seguro }, 'Soltar la hora'));
    const seguro = () => { ultimo.replaceChildren(nodo('span', {}, '¿La soltamos?'), nodo('button.enlace', { type: 'button', onclick: async () => { await sueltaHora(h.id); puesta = miHora(); e.hora = null; todo(true); } }, 'Sí, soltar'), nodo('button.enlace', { type: 'button', onclick: normal }, 'No, voy igual')); ultimo.querySelector('button').focus(); }; normal();
    return [nodo('h3', { tabindex: '-1', id: 'listo' }, `Listo, ${h.nombre.split(' ')[0]}.`), nodo('p', {}, 'Si no puedes venir, suelta la hora aquí mismo y le sirve a otra persona.'),
      nodo('a.boton.negro', { href: calendario({ titulo: `${con(s, h.alto)} con Thomas Barber`, dia: h.dia, hora: h.hora, minutos: h.minutos, lugar: datos.direccion }), target: '_blank', rel: 'noopener' }, 'Agregar a Google Calendar'),
      datos.whatsapp && nodo('a.boton.negro', { href: `https://wa.me/${datos.whatsapp}?text=${encodeURIComponent(texto)}`, target: '_blank', rel: 'noopener' }, 'Avisar por WhatsApp'), ultimo, datos.ejemplo && nodo('p.muestra', {}, 'Página de muestra: esta hora quedó guardada solo en este equipo. A Thomas todavía no le llega.')].filter(Boolean);
  }

  const todo = anima => { for (const r of listaS.querySelectorAll('input')) r.checked = r.value === e.servicio; for (const r of altos.querySelectorAll('input')) r.checked = r.value === e.alto; verAltos(); pintaDias(); pintaPeineta(anima); pintaTarjeta(); };
  forma.addEventListener('input', v => {
    const { name, value } = v.target; aviso.hidden = true;
    if (name === 'servicio') { e.servicio = value; e.corte = null; if (puesta && !e.cambia && tarjeta.classList.contains('lista')) otra(); verAltos(); pintaDias(); pintaPeineta(); pintaTarjeta(); }
    else if (name === 'alto') { e.alto = value; e.corte = null; pintaTarjeta(); } else if (name === 'dia') { e.dia = value; if (puesta && !e.cambia) otra(); pintaPeineta(true); pintaTarjeta(); } else if (name === 'hora') { e.hora = +value; if (puesta && !e.cambia) otra(); marcaDientes(); pintaTarjeta(); }
    borrador.pon({ servicio: e.servicio, alto: e.alto, nombre: $('#hora-nombre')?.value, fono: $('#hora-fono')?.value });
  });
  const otra = () => { e.cambia = puesta.id; };   // ya tenía hora: elegir otra cosa la cambia, no crea una segunda
  forma.addEventListener('submit', async v => {
    v.preventDefault(); const s = servicio(e.servicio), falta = !s ? ['Falta elegir el servicio.', listaS] : e.hora == null ? ['Falta elegir la hora en la peineta.', peinetas] : null;
    if (falta) { aviso.textContent = falta[0]; aviso.hidden = false; falta[1].scrollIntoView({ block: 'center' }); falta[1].querySelector('input:not(:disabled)')?.focus({ preventScroll: true }); return; }
    const c = revisaContacto('hora'); if (!c) return; boton.disabled = true;
    try { puesta = await pideHora({ id: e.cambia, servicio: s.id, alto: s.alto ? e.alto : null, corte: e.corte, minutos: s.minutos, precio: s.precio, dia: e.dia, hora: aHora(e.hora), ...c }); e.cambia = null; borrador.pon({ nombre: c.nombre, fono: c.fono }); tarjeta.classList.add('corta'); pintaTarjeta(); pintaDias(); $('#listo').focus({ preventScroll: true }); const r = tarjeta.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight) tarjeta.scrollIntoView({ block: 'center' }); setTimeout(() => tarjeta.classList.remove('corta'), 900); }
    catch { aviso.textContent = 'Esa hora se acaba de ocupar. Elige otro diente.'; aviso.hidden = false; e.hora = null; pintaPeineta(); pintaTarjeta(); }
    boton.disabled = false;
  });
  if (puesta) { e.servicio = puesta.servicio; e.alto = puesta.alto || e.alto; e.corte = puesta.corte || null; e.dia = puesta.dia; e.hora = null; }
  const vigia = new IntersectionObserver(v => { if (v[0].isIntersecting) { todo(); vigia.disconnect(); } }, { rootMargin: '60% 0px' }); todo(); vigia.observe(forma);
  return { elige(id, { alto, corte } = {}) { e.servicio = id; if (alto) e.alto = alto; e.corte = corte || null; if (puesta && !e.cambia) otra(); todo(); } };
}
