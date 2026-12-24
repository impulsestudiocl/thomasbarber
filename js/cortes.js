// Qué corte recomendar. Junta las medidas de la cara, las respuestas sobre el pelo y el catálogo, y devuelve los cortes y las barbas ordenados, cada uno con su porqué.
// Son reglas de barbería, no ciencia: aquí están escritas para que Thomas las pueda discutir y cambiar.
import { ARRIBA, LADOS, ALTURAS, FINES, NUCAS, DETALLES, BARBAS, FOTOS, FOTOS_BARBA } from './catalogo.js';

const tope = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** como: cómo reconocerla · busca: qué conviene, en simple · barba: qué tiene que hacer la barba en esa cara */
export const TIPOS = {
  ovalado: { es: 'ovalada', como: 'Un poco más larga que ancha y con curvas suaves.', busca: 'Te funciona casi todo. Mandan tu tipo de pelo y tu gusto.', barba: 'Como prefieras: ninguna te descuadra.' },
  alargado: { es: 'alargada', como: 'Bastante más larga que ancha, con los lados rectos.', busca: 'Te conviene pelo sobre la frente y algo de cuerpo a los lados. Lo que suma altura la alarga más.', barba: 'Con cuerpo a los lados y corta en el mentón, para no sumar largo.' },
  redondo: { es: 'redonda', como: 'Casi tan ancha como larga y sin esquinas.', busca: 'Te conviene altura arriba y los lados cortos: las dos cosas la estiran.', barba: 'Más larga en el mentón y corta en las mejillas, para estirar.' },
  cuadrado: { es: 'cuadrada', como: 'La mandíbula es casi tan ancha como los pómulos y tiene esquinas.', busca: 'Te conviene textura suelta arriba y los lados cortos, para que se luzca la mandíbula.', barba: 'Corta y sin esquinas, para no endurecer más la mandíbula.' },
  diamante: { es: 'de diamante', como: 'Los pómulos son lo más ancho: la frente y la mandíbula son angostas.', busca: 'Te conviene dejar pelo en las sienes y algo sobre la frente.', barba: 'Con cuerpo en la mandíbula, para acompañar a los pómulos.' },
  corazon: { es: 'de corazón', como: 'La frente es ancha y el mentón termina en punta.', busca: 'Te conviene llevar el pelo hacia adelante y no rapar tanto los lados.', barba: 'Con cuerpo en la mandíbula, para darle peso abajo.' },
};

/* ---------- las reglas de cada cara ---------- */
// [rasgo del corte, 'mas' o 'menos', hasta dónde, cuánto pesa, qué se dice si cumple, qué se dice si no]
// Rasgos: alto = altura arriba · cubre = frente tapada · pega = lados pegados · ancho = cuerpo a los lados · recto = líneas marcadas · atras = largo en la nuca
const REGLAS = {
  redondo: [
    ['alto', 'mas', .60, 1, 'La altura arriba estira la cara.', 'No suma altura, que es lo que más estira una cara redonda.'],
    ['pega', 'mas', .66, 1, 'Los lados pegados le quitan ancho.', 'Deja cuerpo a los lados y la cara se ve más ancha.'],
    ['cubre', 'menos', .45, .7, 'Deja la frente a la vista, así la cara no se acorta.', 'La chasquilla tapa la frente y acorta la cara.'],
    ['ancho', 'menos', .40, .5, 'No abulta a los lados.', 'El volumen a los lados ensancha.'],
  ],
  alargado: [
    ['alto', 'menos', .40, 1, 'No suma altura, así la cara no se ve más larga.', 'Suma altura y estira todavía más la cara.'],
    ['cubre', 'mas', .45, .9, 'La chasquilla le quita largo a la frente.', 'Deja toda la frente a la vista y la cara se ve larga.'],
    ['pega', 'menos', .50, .8, 'Los lados con cuerpo dan ancho donde falta.', 'Los lados tan cortos afinan más la cara.'],
    ['ancho', 'mas', .30, .4, 'El pelo cae hacia los lados y suma ancho.', 'No aporta ancho a los lados.'],
  ],
  cuadrado: [
    ['recto', 'menos', .45, .9, 'La textura suelta suaviza las esquinas de la mandíbula.', 'Sus líneas rectas repiten el ángulo de la mandíbula y endurecen la cara.'],
    ['pega', 'mas', .40, .6, 'Los lados cortos dejan que se luzca la mandíbula.', 'Los lados con cuerpo le quitan fuerza a la mandíbula.'],
    ['ancho', 'menos', .50, .6, 'No suma ancho, y la mandíbula ya lo tiene.', 'Suma ancho a una cara que ya es ancha abajo.'],
    ['alto', 'mas', .30, .4, 'Algo de altura equilibra una mandíbula ancha.', 'Muy bajo arriba, deja todo el peso en la mandíbula.'],
  ],
  diamante: [
    ['pega', 'menos', .55, 1, 'Deja pelo en las sienes y los pómulos dejan de ser lo más ancho.', 'Los lados tan cortos dejan los pómulos como lo más ancho.'],
    ['cubre', 'mas', .40, .8, 'Con pelo sobre la frente, se nota menos que es angosta.', 'Deja a la vista una frente angosta.'],
    ['ancho', 'mas', .25, .5, 'Da cuerpo arriba de los pómulos.', 'No da cuerpo arriba de los pómulos.'],
    ['alto', 'menos', .70, .4, 'La altura justa: no afina más la cara.', 'Tanta altura afina más la frente.'],
  ],
  corazon: [
    ['pega', 'menos', .50, .8, 'Los lados con pelo emparejan la frente con el mentón.', 'Los lados tan cortos agrandan la frente.'],
    ['cubre', 'mas', .35, .8, 'El pelo hacia adelante le quita ancho a la frente.', 'Deja la frente entera a la vista, que es lo más ancho de tu cara.'],
    ['alto', 'menos', .55, .7, 'Sin tanta altura, la frente no crece.', 'El volumen arriba agranda la frente y afina el mentón.'],
    ['atras', 'mas', .30, .25, 'El largo atrás da peso abajo, cerca del mentón.', ''],
  ],
  ovalado: [
    ['cubre', 'menos', .70, .45, 'Deja ver una frente proporcionada.', 'Tapa casi toda la frente y te acorta la cara sin necesidad.'],
    ['alto', 'menos', .85, .35, 'La altura justa: no cambia tus proporciones.', 'Tanta altura alarga una cara que ya está equilibrada.'],
    ['ancho', 'menos', .75, .25, 'Acompaña la forma sin ensancharla.', 'Suma bastante ancho a los lados.'],
  ],
};
/** Lo que agregan tus medidas exactas, aunque tu tipo de cara sea otro. Pesan más mientras más te salgas del medio */
const porMedida = m => {
  const L = [], mucho = (v, d = 70) => tope((v - d) / 25) * .8, { largo, frente, mandibula } = Object.fromEntries(['largo', 'frente', 'mandibula'].map(k => [k, m[k].de100])), de = p => `${p} de cada 100`;
  if (largo > 70) L.push(['alto', 'menos', .45, mucho(largo), `Tu cara es más larga que ${de(largo)} y este corte no le suma altura.`, `Tu cara ya es más larga que ${de(largo)} y este corte la estira.`], ['cubre', 'mas', .40, mucho(largo) * .7, `El pelo sobre la frente acorta una cara más larga que ${de(largo)}.`, 'Con toda la frente a la vista, la cara se ve más larga.']);
  if (largo < 30) L.push(['alto', 'mas', .50, mucho(100 - largo), `Tu cara es más corta que ${de(100 - largo)}: la altura la estira.`, `Tu cara es más corta que ${de(100 - largo)} y a este corte le falta altura.`]);
  if (frente > 70) L.push(['cubre', 'mas', .30, mucho(frente) * .8, `Tu frente es más ancha que ${de(frente)}: el pelo hacia adelante la suaviza.`, `Tu frente es más ancha que ${de(frente)} y queda entera a la vista.`]);
  if (mandibula > 70) L.push(['recto', 'menos', .50, mucho(mandibula) * .6, `Tu mandíbula es más ancha que ${de(mandibula)}: la textura suelta la equilibra.`, `Con una mandíbula más ancha que ${de(mandibula)}, tanta línea recta endurece.`]);
  return L.map(r => [...r, 1]);
};
/** Las reglas de una persona: las de sus tipos de cara, según cuánto tiene de cada uno, más las de sus medidas */
function reglas(tipos, medidas) {
  const L = new Map(); for (const { tipo, parte } of tipos) if (parte > .07) for (const [rasgo, hacia, meta, peso, si, no] of REGLAS[tipo]) { const k = rasgo + hacia + meta + tipo; L.set(k, { rasgo, hacia, meta, peso: peso * parte, si, no }); }
  for (const [rasgo, hacia, meta, peso, si, no] of porMedida(medidas)) if (peso > .05) L.set('m' + rasgo + hacia, { rasgo, hacia, meta, peso, si, no, mia: true }); return [...L.values()];
}

/* ---------- las preguntas sobre el pelo ---------- */
export const PREGUNTAS = {
  tipo: { corta: 'Tipo de pelo', pregunta: '¿Cómo queda tu pelo cuando se seca solo?', opciones: {
    liso: { t: 'Liso', d: 'Cae derecho' }, ondulado: { t: 'Ondulado', d: 'Hace ondas sueltas' }, rizado: { t: 'Con rulos', d: 'Se arma en rulos' }, afro: { t: 'Afro', d: 'Rulo muy apretado, crece hacia afuera' } } },
  largo: { corta: 'Largo hoy', pregunta: '¿Qué tan largo lo tienes hoy, arriba?', opciones: {
    corto: { t: 'Corto', d: 'Hasta 4 cm. Casi no lo alcanzas a agarrar' }, medio: { t: 'Medio', d: 'De 5 a 10 cm. Lo agarras con la mano' }, largo: { t: 'Largo', d: 'Más de 10 cm. Te pasa los ojos' } } },
  cantidad: { corta: 'Cantidad', pregunta: '¿Tienes harto pelo?', opciones: {
    normal: { t: 'Sí, harto', d: 'No se te ve la piel de la cabeza' }, fino: { t: 'Es fino o poco', d: 'Con luz se te ve la piel' }, entradas: { t: 'Tengo entradas', d: 'La frente sube en las esquinas' } } },
  estilo: { corta: 'Estilo', pregunta: '¿Qué tan llamativo lo quieres?', opciones: {
    tranquilo: { t: 'Sobrio', d: 'Que no llame la atención' }, moderno: { t: 'De moda', d: 'Lo que más se pide hoy' }, atrevido: { t: 'Que se note', d: 'Algo que pocos llevan' } } },
  barba: { corta: 'Barba', pregunta: '¿Usas barba?', opciones: {
    no: { t: 'No', d: 'Me afeito o no me sale' }, poca: { t: 'Sí, con espacios', d: 'No me crece pareja' }, llena: { t: 'Sí, pareja', d: 'Me crece completa' } } },
  cada: { corta: 'Barbería', pregunta: '¿Cada cuánto te cortas el pelo?', opciones: {
    14: { t: 'Cada 2 semanas', d: 'Siempre recién hecho' }, 28: { t: 'Una vez al mes', d: 'Lo más común' }, 45: { t: 'Más de un mes', d: 'Lo dejo crecer' } } },
};
export const PELO = { tipo: 'liso', largo: 'medio', cantidad: 'normal', estilo: 'moderno', cada: '28', barba: 'no' };
const TIENE = { corto: 3, medio: 8, largo: 18 };

/* ---------- cada corte ---------- */
export const base = id => ARRIBA.find(a => a.id === id), alturas = a => a.alturas || [0, 1, 2];
/** Un corte completo a partir de sus piezas; lo que falte se rellena con lo habitual */
export function arma({ id, familia, altura, fin = 'sombra', nuca, detalle = 'nada' }) { const a = base(id), f = a.lados.includes(familia) ? familia : a.lados[0], al = alturas(a); return { id, familia: f, altura: LADOS[f].alturas ? (al.includes(altura) ? altura : al[al.length >> 1]) : 1, fin: LADOS[f].fines ? fin : 'suave', nuca: a.atras || a.forma[0] === 'caida' ? null : nuca || (f === 'tijera' ? 'redonda' : 'difuminada'), detalle }; }
export const nombreLado = c => LADOS[c.familia].nombre[c.altura];
export function nombre(c) { const a = base(c.id); if (c.familia === 'parejo' || (c.familia === 'tijera' && a.lados.length === 1) || (c.id === 'twoblock' && c.familia === 'undercut') || c.id === 'mono') return a.nombre; return a.nombre + (c.familia === 'tijera' ? ' a tijera' : (/ con /.test(a.nombre) ? ' y ' : ' con ') + nombreLado(c).toLowerCase()); }
const google = q => `https://www.google.com/search?udm=2&q=${encodeURIComponent(q)}`;
/** Google Imágenes con ese corte y sus lados */
export const fotos = c => google(FOTOS[c.id] + (/^(taper|fade|drop|burst|sienes|undercut)$/.test(c.familia) && !(c.id === 'twoblock' && c.familia === 'undercut') ? ' ' + nombreLado(c).toLowerCase() : ''));
export const fotosBarba = id => google(FOTOS_BARBA[id]);
/** Cada cuántos días hay que repasarlo para que siga prolijo */
export const dura = c => LADOS[c.familia].dias[c.altura] + (LADOS[c.familia].fines ? FINES[c.fin].dias : 0);
/** El guion para decirle al barbero */
export function guion(c, tipoPelo) {
  const a = base(c.id), l = LADOS[c.familia], q = typeof l.que === 'string' ? l.que : l.que[c.altura], rulo = (tipoPelo === 'rizado' || tipoPelo === 'afro') && a.cm[1] > 2;
  return { arriba: a.arriba + (rulo ? ' Mídelo con el rulo estirado: al secarse se encoge.' : ''), lados: `${nombreLado(c)}${l.fines ? ` ${FINES[c.fin].pide}` : ''}. ${q}`, nuca: c.nuca ? NUCAS[c.nuca].pide : null, detalle: DETALLES[c.detalle].pide || null };
}
/** Servicio de datos.js que le corresponde */
export const servicio = (c, conBarba) => (['tijera', 'parejo', 'undercut'].includes(c.familia) ? { id: 'corte' } : { id: conBarba ? 'completo' : 'degradado', alto: ALTURAS[c.altura].toLowerCase() });

/* ---------- la barba ---------- */
/** Las barbas ordenadas para una persona, cada una con su nivel (0 a 3) y su porqué */
export function barbas({ tipos }, pelo) {
  const crece = pelo.barba; return BARBAS.map(b => {
    const cara = tipos.reduce((s, t) => s + t.parte * b.cara[t.tipo], 0), puede = crece === 'poca' ? b.poca : 1, v = cara * (.35 + .65 * puede), mia = b.cara[tipos[0].tipo], T = TIPOS[tipos[0].tipo];
    const porque = puede < .5 ? 'Necesita que te crezca pareja: con espacios se notan los vacíos.' : b.id === 'afeitado' ? (mia >= .85 ? 'Tu mandíbula se sostiene sola.' : `Si te dejas barba: ${T.barba[0].toLowerCase() + T.barba.slice(1)}`) : mia >= .85 ? `Le hace bien a una cara ${T.es}.` : mia >= .65 ? `Va bien con una cara ${T.es}.` : `En una cara ${T.es} no es lo que más favorece.`;
    return { ...b, v, nivel: v >= .86 ? 3 : v >= .70 ? 2 : v >= .50 ? 1 : 0, porque };
  }).sort((x, y) => y.v - x.v);
}

const rasgos = c => { const a = base(c.id), pega = tope(LADOS[c.familia].pega[c.altura] + (LADOS[c.familia].fines ? FINES[c.fin].pega : 0)); return { alto: a.alto, cubre: a.cubre, pega, ancho: a.ancho * (1 - .3 * pega), recto: tope(a.recto + (c.detalle === 'contorno' ? .15 : 0)), atras: a.atras ? tope(a.atras * 2.4) : 0 }; };
const cumple = (r, R) => { const falta = r.hacia === 'mas' ? r.meta - R[r.rasgo] : R[r.rasgo] - r.meta; return 1 - tope(falta / .45); };

/** El recomendador de una persona */
export function recomendador({ tipos, medidas }, pelo) {
  const L = reglas(tipos, medidas), total = Math.max(1.7, L.reduce((s, r) => s + r.peso, 0)), hay = TIENE[pelo.largo], cada = +pelo.cada, barato = pelo.cantidad !== 'normal' && pelo.cantidad;
  const cara = c => { const R = rasgos(c); return 1 - L.reduce((s, r) => s + r.peso * (1 - cumple(r, R)), 0) / total; };
  const cabello = a => { let h = a.pelo[pelo.tipo]; if (a.permanente && h < .7 && pelo.tipo !== 'afro') h = .66; if (barato) h *= 1 + (a[barato] < 0 ? .45 : .10) * a[barato]; return Math.min(1.05, h); };
  const meses = a => Math.max(0, Math.round((a.cm[0] - hay) / 1.2)), largo = a => (meses(a) ? 1 - Math.min(.6, .06 + meses(a) * .055) : 1 - Math.min(.12, Math.max(0, hay - a.cm[1]) * .007));
  const onda = c => { const a = base(c.id), l = LADOS[c.familia], o = a.onda * .7 + l.onda[c.altura] * .3, m = a.moda * .7 + l.moda[c.altura] * .3; return pelo.estilo === 'tranquilo' ? 1 - .75 * Math.max(0, o - .28) : pelo.estilo === 'atrevido' ? .62 + .30 * o + .14 * m : .70 + .32 * m - .12 * Math.max(0, o - .75); };
  const repaso = c => 1 - Math.min(.22, Math.max(0, cada / dura(c) - 1.15) * .09);
  /** Qué tan bien queda, sin mirar la moda: cara y pelo */
  const calce = c => cara(c) * Math.min(1, cabello(base(c.id)));
  const puntaje = c => { const a = base(c.id); return Math.pow(cara(c), 1.5) * Math.pow(cabello(a), 1.2) * largo(a) * onda(c) * repaso(c) * (1 - .018 * a.lados.indexOf(c.familia)); };
  const fin = pelo.estilo === 'tranquilo' ? 'suave' : pelo.estilo === 'atrevido' || cada === 14 ? 'piel' : 'sombra';
  /** Los mejores lados para un corte. fijo = { familia, altura } si la persona ya los eligió */
  function mejor(id, fijo = {}) { const a = base(id), P = []; for (const familia of fijo.familia ? [fijo.familia] : a.lados) if (a.lados.includes(familia)) for (const altura of LADOS[familia].alturas ? alturas(a) : [1]) if (fijo.altura == null || !LADOS[familia].alturas || altura === fijo.altura) P.push(arma({ id, familia, altura, fin })); return P.map(c => ({ c, p: puntaje(c) })).sort((x, y) => y.p - x.p)[0]; }
  const posible = a => (a.permanente ? pelo.tipo !== 'afro' || a.pelo.afro >= .35 : a.pelo[pelo.tipo] >= .35);
  const nivel = c => { const v = calce(c); return v >= .86 ? 3 : v >= .72 ? 2 : v >= .56 ? 1 : 0; };

  return {
    nivel, puntaje, calce, mejor, meses,
    /** Todos los cortes que tu pelo permite, del mejor al peor */
    lista(fijo) { return ARRIBA.filter(posible).map(a => mejor(a.id, fijo)).filter(Boolean).sort((x, y) => y.p - x.p).map(x => x.c); },
    /** Los primeros n, sin repetir la misma idea */
    primeros(n) { const Q = ARRIBA.filter(posible).map(a => mejor(a.id)), E = []; while (E.length < n && Q.length) { const v = q => { const a = base(q.c.id); return q.p * E.reduce((f, e) => { const b = base(e.id); return f * (a.familia === b.familia ? .88 : 1) * (a.forma[0] === b.forma[0] ? .93 : 1) * (e.familia === q.c.familia && e.altura === q.c.altura ? .97 : 1); }, 1); }; Q.sort((x, y) => v(y) - v(x)); E.push(Q.shift().c); } return E; },
    /** Por qué sí y a qué ponerle ojo, con las reglas que más pesan en esta persona */
    porque(c) {
      const a = base(c.id), R = rasgos(c), si = [], ojo = [], visto = new Set(); for (const { r, k } of L.map(r => ({ r, k: cumple(r, R) })).sort((x, y) => y.r.peso * (y.k > .5 ? y.k : 1 - y.k) - x.r.peso * (x.k > .5 ? x.k : 1 - x.k))) { if (visto.has(r.rasgo)) continue; if (k >= .8 && r.si && r.peso > .12 && !(r.rasgo === 'atras' && !a.atras)) { visto.add(r.rasgo); si.push(r.si); } else if (k < .5 && r.no && r.peso * (1 - k) / total > .07) { visto.add(r.rasgo); ojo.push(r.no); } }
      if (tipos[0].tipo === 'ovalado' && si.length < 2) si.unshift('Tus proporciones son parejas y casi todo te funciona: aquí manda tu pelo y tu gusto.');
      const T = { liso: 'liso', ondulado: 'ondulado', rizado: 'con rulos', afro: 'afro' }[pelo.tipo], extra = []; if (barato === 'entradas' && a.entradas >= .6) extra.push('Disimula las entradas: el pelo va hacia adelante.'); else if (barato === 'fino' && a.fino >= .6) extra.push('Con pelo fino se ve más lleno.'); else if (['rizado', 'afro'].includes(pelo.tipo) && a.pelo[pelo.tipo] === 1) extra.push(`Está pensado para pelo ${T}: no lo pelea.`);
      const m = meses(a); if (a.permanente && a.pelo[pelo.tipo] < .8) ojo.unshift(`Con pelo ${T} necesita permanente. Dura de 3 a 6 meses y reseca un poco.`); else if (a.pelo[pelo.tipo] < .7) ojo.unshift(`En pelo ${T} cuesta que mantenga la forma.`); if (barato && a[barato] <= -.4) ojo.unshift(barato === 'fino' ? 'Con pelo fino se separa y se ve el cuero cabelludo.' : 'Deja las entradas a la vista.');
      if (m) ojo.push(`Te falta largo: ${m === 1 ? 'cerca de un mes' : `unos ${m} meses`} sin cortar arriba.`); if (cada > dura(c) * 1.5) ojo.push(`Para que se vea prolijo hay que repasarlo cada ${dura(c)} días.`);
      return { si: [...si.slice(0, 2), ...extra], ojo: ojo.slice(0, 3) };
    },
    /** Lo que más le juega en contra a un corte en esta cara */
    contra(c) { const a = base(c.id), R = rasgos(c), L2 = L.map(r => ({ r, v: r.no ? r.peso * (1 - cumple(r, R)) : 0 })).sort((x, y) => y.v - x.v), E = [], v = new Set(); for (const { r, v: q } of L2) if (E.length < 2 && q > .06 && !v.has(r.rasgo)) { v.add(r.rasgo); E.push(r.no); } if (barato && a[barato] <= -.4) E.splice(1, 1, barato === 'fino' ? 'Con pelo fino se separa y se ve el cuero cabelludo.' : 'Deja las entradas a la vista.'); return E; },
    /** Los que menos convienen, entre los que la gente suele pedir */
    evita(n = 2) { const Q = ARRIBA.filter(a => a.moda >= .45 && a.pelo[pelo.tipo] >= .7).map(a => a.lados.flatMap(f => (LADOS[f].alturas ? alturas(a) : [1]).map(h => arma({ id: a.id, familia: f, altura: h, fin }))).map(c => ({ c, v: cara(c) * Math.min(1, cabello(a)) })).sort((x, y) => x.v - y.v)[0]).sort((x, y) => x.v - y.v), E = []; for (const q of Q) if (E.length < n && q.v < .72 && !E.some(e => base(e.id).forma[0] === base(q.c.id).forma[0])) E.push(q.c); return E; },
  };
}
export const NIVELES = ['No te lo recomiendo', 'Con reparos', 'Te queda bien', 'Te queda muy bien'], NIVEL_CORTO = ['No conviene', 'Con reparos', 'Bien', 'Muy bien'];
/** Cuántas formas distintas hay de pedir los cortes de la lista, contando lados, altura y terminación */
export const formas = () => ARRIBA.reduce((s, a) => s + a.lados.reduce((n, f) => n + (LADOS[f].alturas ? alturas(a).length : 1) * (LADOS[f].fines ? Object.keys(FINES).length : 1), 0), 0);

const coma = (n, d = 2) => n.toFixed(d).replace('.', ','), cien = v => Math.round(v * 100);
/** Lo que dicen las medidas, en palabras y con los números de la persona */
export function lectura(tipo, m) {
  const mas = k => m[k].de100, menos = k => 100 - m[k].de100, L = `Mide de largo ${coma(m.largo.valor)} veces su ancho`;
  if (tipo === 'alargado' && mas('largo') >= 60) return `${L}, más que ${mas('largo')} de cada 100 personas. Por eso el corte no debería sumarle altura.`;
  if (tipo === 'redondo' && menos('largo') >= 55) return `${L}, menos que ${menos('largo')} de cada 100 personas, y baja con curvas suaves. Conviene darle altura y quitarle lados.`;
  if (tipo === 'cuadrado' && mas('mandibula') >= 60) return `La mandíbula tiene el ${cien(m.mandibula.valor)}\u00a0% del ancho de los pómulos, más que la de ${mas('mandibula')} de cada 100 personas. Es un rasgo fuerte: el corte puede lucirlo o suavizarlo.`;
  if (tipo === 'diamante') return `Mandan los pómulos: son un ${cien(1 / m.frente.valor - 1)}\u00a0% más anchos que la frente y un ${cien(1 / m.mandibula.valor - 1)}\u00a0% más que la mandíbula. Conviene sumar cuerpo arriba y abajo de ellos.`;
  if (tipo === 'corazon' && menos('punta') >= 60) return `El mentón termina más en punta que el de ${menos('punta')} de cada 100 personas, y eso agranda la frente. Conviene quitarle peso arriba y dárselo abajo.`;
  const cosas = { largo: ['larga', 'corta', 'la cara'], frente: ['ancha', 'angosta', 'la frente'], mandibula: ['ancha', 'angosta', 'la mandíbula'] }, [k, v] = Object.entries(cosas).map(([k]) => [k, m[k].de100]).sort((a, b) => Math.abs(b[1] - 50) - Math.abs(a[1] - 50))[0];
  if (Math.abs(v - 50) < 25) return 'Ninguna medida se escapa: largo, frente y mandíbula están cerca del medio. Casi cualquier corte funciona; el límite lo pone tu tipo de pelo.';
  return `Lo que más te distingue es ${cosas[k][2]}: más ${v > 50 ? cosas[k][0] : cosas[k][1]} que en ${Math.max(v, 100 - v)} de cada 100 personas. El resto está cerca del medio.`;
}
