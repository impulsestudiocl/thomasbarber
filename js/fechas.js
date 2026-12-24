// Fechas en hora de Chile, sin librerías. Un día se guarda como 'AAAA-MM-DD' y se calcula siempre a mediodía para esquivar los cambios de hora.
export const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const dos = n => String(n).padStart(2, '0');
export const aFecha = d => { const [a, m, x] = d.split('-').map(Number); return new Date(a, m - 1, x, 12); };
export const aDia = f => `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}`;
export const suma = (d, n) => { const f = aFecha(d); f.setDate(f.getDate() + n); return aDia(f); };
export const semana = d => DIAS[aFecha(d).getDay()];
/** Hoy y la hora actual en Santiago, aunque el equipo esté en otro país */
export function ahora() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(q => [q.type, q.value]));
  return { dia: `${p.year}-${p.month}-${p.day}`, minuto: +p.hour * 60 + +p.minute };
}
export const aMin = h => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
export const aHora = m => `${dos(Math.floor(m / 60))}:${dos(m % 60)}`;
/** 'viernes 8 de enero' */
export const largo = d => { const f = aFecha(d); return `${DIAS[f.getDay()]} ${f.getDate()} de ${MESES[f.getMonth()]}`; };
/** Convierte en(3, 'sábado') en un día real; una fecha escrita se deja igual */
export function resuelve(e) { if (typeof e === 'string') return e; const h = suma(ahora().dia, e.semanas * 7); return suma(h, (DIAS.indexOf(e.dia) - DIAS.indexOf(semana(h)) + 7) % 7); }
export const pesos = n => '$' + String(n).replace(/\B(?=(\d{3})+$)/g, '.');
export const mayus = t => t[0].toUpperCase() + t.slice(1);
/** Enlace para guardar en Google Calendar. veces: se repite cada semana */
export function calendario({ titulo, dia, hora, minutos, lugar, texto = '', veces = 1 }) {
  const f = m => dia.replace(/-/g, '') + 'T' + aHora(m).replace(':', '') + '00', a = aMin(hora), u = new URL('https://calendar.google.com/calendar/render'); u.search = new URLSearchParams({ action: 'TEMPLATE', text: titulo, dates: `${f(a)}/${f(a + minutos)}`, ctz: 'America/Santiago', location: lugar || '', details: texto, ...(veces > 1 && { recur: `RRULE:FREQ=WEEKLY;COUNT=${veces}` }) }); return u.href;
}
