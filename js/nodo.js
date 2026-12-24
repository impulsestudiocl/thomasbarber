/** Crea un elemento: nodo('p.clase', { atributos }, hijos...). Los textos entran como texto, nunca como HTML */
export function nodo(que, atr = {}, ...hijos) {
  const [t, ...c] = que.split('.'), n = document.createElement(t); if (c.length) n.className = c.join(' ');
  for (const [k, v] of Object.entries(atr)) { if (v == null || v === false) continue; if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (k in n && typeof v !== 'string') n[k] = v; else n.setAttribute(k, v === true ? '' : v); }
  n.append(...hijos.flat().filter(h => h != null && h !== false)); return n;
}
/** Deja solo los 8 números que van después del +56 9, aunque se pegue el número completo */
export const celular = t => { let d = t.replace(/\D/g, ''); if (d.length > 9 && d.startsWith('56')) d = d.slice(2); if (d.length > 8 && d.startsWith('9')) d = d.slice(1); return d.slice(0, 8); };
/** Así se lee el número en el campo: 1234 5678 */
const ordena = c => { const d = celular(c.value); c.value = d.length > 4 ? d.slice(0, 4) + ' ' + d.slice(4) : d; };
/** Muestra u oculta el error de un campo */
export function reclama(campo, texto) { const e = document.getElementById(campo.id + '-error'); campo.setAttribute('aria-invalid', !!texto); e.textContent = texto || ''; e.hidden = !texto; return !texto; }
/** Nombre y WhatsApp, iguales en la reserva y en los cursos */
export function contacto(p, previo = {}) {
  return [
    nodo('div.campo', {}, nodo('label', { for: p + '-nombre' }, 'Tu nombre'), nodo('input', { id: p + '-nombre', name: 'nombre', autocomplete: 'name', value: previo.nombre || '', 'aria-describedby': p + '-nombre-error' }), nodo('p.error', { id: p + '-nombre-error', hidden: true })),
    nodo('div.campo', {}, nodo('label', { for: p + '-fono' }, 'Tu WhatsApp'), nodo('div.fono', {}, nodo('span', { 'aria-hidden': 'true' }, '+56 9'), nodo('input', { id: p + '-fono', name: 'fono', type: 'tel', inputmode: 'numeric', autocomplete: 'tel-national', placeholder: '1234 5678', value: previo.fono || '', onchange: e => ordena(e.target), onpaste: e => { const t = e.target; setTimeout(() => { ordena(t); t.dispatchEvent(new Event('input', { bubbles: true })); }); }, 'aria-describedby': p + '-fono-error' })), nodo('p.error', { id: p + '-fono-error', hidden: true })),
  ];
}
export function revisaContacto(p) {
  const a = document.getElementById(p + '-nombre'), b = document.getElementById(p + '-fono'), nombre = a.value.trim().replace(/\s+/g, ' '), fono = celular(b.value);
  const x = reclama(a, nombre ? '' : 'Escribe tu nombre para anotarte.'), y = reclama(b, fono.length === 8 ? '' : fono ? `Van ${fono.length} números y son 8 después del 9.` : 'Escribe tu WhatsApp para confirmarte.');
  if (!x) a.focus(); else if (!y) b.focus(); return x && y ? { nombre, fono } : null;
}
/** Lo escrito a medias se recupera si la página se recarga */
export const borrador = { lee() { try { return JSON.parse(sessionStorage.getItem('thomas-borrador')) || {}; } catch { return {}; } }, pon(d) { try { sessionStorage.setItem('thomas-borrador', JSON.stringify({ ...this.lee(), ...d })); } catch { /* sin permiso */ } } };
