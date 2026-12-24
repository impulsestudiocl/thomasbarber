// Dónde se guardan las reservas y los cupos. Hoy: en el navegador de quien visita, para mostrar cómo funciona.
// Para usarla de verdad se cambian estas funciones por llamadas a un servidor; el resto de la página no se toca.
import datos from './datos.js';
import { aMin, semana, ahora } from './fechas.js';

const CLAVE = 'thomas-barber'; let memoria = { horas: [], cupos: [] };
try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (Array.isArray(g?.horas) && Array.isArray(g?.cupos)) memoria = g; } catch { /* sin permiso para guardar: queda en memoria */ }
const guarda = () => { try { localStorage.setItem(CLAVE, JSON.stringify(memoria)); } catch { /* igual funciona hasta cerrar la página */ } };

/** Bloques de un día: [{ m: minuto en que parte, tarde: después de colación }]. Vacío = cerrado */
export function bloques(dia) {
  const h = datos.horario[semana(dia)]; if (!h || datos.cerrado.includes(dia.slice(5))) return []; const [a, b] = h.map(aMin), [c, d] = (datos.colacion || ['24:00', '24:00']).map(aMin), r = [];
  for (let m = a; m + datos.bloque <= b; m += datos.bloque) if (m + datos.bloque <= c || m >= d) r.push({ m, tarde: m >= d }); return r;
}
/** Bloques tomados de un día, como minutos. En la muestra se inventan, siempre los mismos para el mismo día */
export function tomados(dia, menos) {
  const s = new Set(); if (datos.ejemplo) { let x = [...dia].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 2147483647, 7); const lleno = .28 + (x % 100) / 260; for (const b of bloques(dia)) { x = (x * 16807) % 2147483647; if (x / 2147483647 < lleno) s.add(b.m); } }
  for (const h of memoria.horas) if (h.dia === dia && h.id !== menos) for (let m = aMin(h.hora); m < aMin(h.hora) + h.minutos; m += datos.bloque) s.add(m); return s;
}
/** Horas en que se puede partir un servicio de tantos minutos: Map(minuto → 'libre' | 'tomada' | 'corta' | 'pasada') */
export function estado(dia, minutos, menos) {
  const B = bloques(dia), t = tomados(dia, menos), hoy = ahora(), hay = new Set(B.map(b => b.m)), r = new Map();
  for (const { m } of B) { if (t.has(m)) r.set(m, 'tomada'); else if (dia < hoy.dia || (dia === hoy.dia && m < hoy.minuto + 20)) r.set(m, 'pasada'); else { let ok = true; for (let q = m; q < m + minutos; q += datos.bloque) if (!hay.has(q) || t.has(q)) ok = false; r.set(m, ok ? 'libre' : 'corta'); } } return r;
}
export const miHora = () => { const h = ahora(); return memoria.horas.filter(q => q.dia > h.dia || (q.dia === h.dia && aMin(q.hora) + q.minutos > h.minuto)).sort((a, b) => (a.dia + a.hora < b.dia + b.hora ? -1 : 1))[0] || null; };
export async function pideHora(h) { if (estado(h.dia, h.minutos, h.id).get(aMin(h.hora)) !== 'libre') throw new Error('tomada'); const n = { ...h, id: h.id || Date.now().toString(36) }; memoria.horas = [...memoria.horas.filter(q => q.id !== n.id), n]; guarda(); return n; }
export async function sueltaHora(id) { memoria.horas = memoria.horas.filter(q => q.id !== id); guarda(); }

export const miCupo = curso => memoria.cupos.find(c => c.curso === curso) || null;
export async function tomaCupo(c) { memoria.cupos = [...memoria.cupos.filter(q => q.curso !== c.curso), c]; guarda(); return c; }
export async function sueltaCupo(curso) { memoria.cupos = memoria.cupos.filter(q => q.curso !== curso); guarda(); }
