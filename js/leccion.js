// La primera lección: tomar la máquina y hacer un degradado sobre el pelo de la sección de cursos.
import { Pelo } from './pelo.js';
const LARGO = { 4: 1.05, 3: .74, 2: .44, 1: .22, 0: .005 }, TOPE = { 4: .165, 3: .315, 2: .465, 1: .615, 0: .775 }, FIN = { 4: .315, 3: .465, 2: .615, 1: .775, 0: .92 };   // hasta dónde sube cada peine y dónde lo releva el siguiente
const NOMBRE = n => `la ${n}`;

export function leccion({ raiz, alMedir }) {
  const $ = s => raiz.querySelector(s), caja = $('.degradado'), lienzo = $('#pelo'), pelo = new Pelo(lienzo), motas = $('#motas'), mx = motas.getContext('2d'), maquina = $('#maquina'), marca = $('#maquina b'), linea = $('.linea'), dice = $('#dice'), nota = $('#nota'), numeros = [...raiz.querySelectorAll('.numeros button')], calma = matchMedia('(prefers-reduced-motion: reduce)');
  let activa = false, n = 4, pos = null, corta = false, cola = [], viva = false, M = [], hechas = new Set(), id = null, crece = 0;
  const ancho = () => (pelo.W < 700 ? 92 : 156);
  const di = t => { dice.textContent = t; };

  function pasa(a, b) { // corta todo lo que toca la máquina entre dos puntos
    const { H, W, dy, p, C, F, px, py, l, b: base } = pelo, L = LARGO[n], hw = ancho() / 2, al = H * .15, ra = H * .05, pasos = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 14)); let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1, k = 0;
    for (let s = 1; s <= pasos; s++) { const x = a.x + (b.x - a.x) * s / pasos, y = a.y + (b.y - a.y) * s / pasos, f0 = Math.max(0, Math.floor((H * .95 - y - al) / dy) - 1), f1 = Math.min(F - 1, Math.ceil((H * .95 - y + ra) / dy) + 1), c0 = Math.max(0, Math.floor((x - hw) / p) - 1), c1 = Math.min(C - 1, Math.ceil((x + hw) / p) + 1);
      for (let f = f0; f <= f1; f++) for (let c = c0; c <= c1; c++) { const i = f * C + c, Y = py[i], X = px[i]; if (Math.abs(X - x) > hw || Y < y - ra || Y > y + al) continue; const tope = L + (Y < y ? (y - Y) / ra * .32 : 0); if (l[i] > tope + .004) { if (l[i] - tope > .12 && k++ % 5 === 0 && M.length < 260 && !calma.matches) M.push({ x: X, y: Y, a: pelo.a[i], h: (l[i] - tope) * base * .5, vx: (Math.random() - .5) * 90, vy: -30 - Math.random() * 60, g: (Math.random() - .5) * 9, t: 0 }); l[i] = tope; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } } }
    if (x1 >= 0) pelo.pinta(x0 - base * 1.25, y0 - 4, x1 + base * 1.25, y1 + base * 1.95);
  }
  let antes = 0; function cuadro(t) {
    const dt = Math.min(.04, (t - antes) / 1000 || .016); antes = t;
    if (cola.length) { let a = pos || cola[0]; for (const q of cola) { if (corta) pasa(a, q); a = q; } pos = a; cola = []; maquina.style.transform = `translate(${pos.x}px,${pos.y}px)`; }
    if (M.length || motas._sucia) { mx.clearRect(0, 0, pelo.W, pelo.H); mx.lineWidth = 1.3; mx.strokeStyle = '#17120F'; mx.beginPath(); for (const m of M) { m.t += dt; m.vy += 900 * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.a += m.g * dt; const dx = Math.sin(m.a) * m.h / 2, dy = Math.cos(m.a) * m.h / 2; mx.moveTo(m.x - dx, m.y - dy); mx.lineTo(m.x + dx, m.y + dy); } mx.stroke(); M = M.filter(m => m.y < pelo.H + 30); motas._sucia = M.length > 0; }
    if (cola.length || M.length || motas._sucia) requestAnimationFrame(cuadro); else viva = false;
  }
  const despierta = () => { if (!viva) { viva = true; antes = performance.now(); requestAnimationFrame(cuadro); } };

  /** Cuánto de la franja de un peine ya quedó a su largo, y si alguien se pasó */
  function franja(q) { const { H, py, k, l, meta } = pelo; let hay = 0, bien = 0, dif = 0; for (let i = 0; i < l.length; i++) { const v = py[i] / H; if (!k[i] || v < TOPE[q] + .02 || v > FIN[q] || pelo.px[i] < 0 || pelo.px[i] > pelo.W) continue; hay++; if (l[i] <= LARGO[q] + .1) bien++; dif += l[i] - meta[i]; } return { hecho: bien / hay, dif: dif / hay }; }
  function toma(q) { n = q; marca.textContent = q; for (const b of numeros) b.setAttribute('aria-pressed', activa && +b.value === q); linea.style.top = TOPE[q] * 100 + '%'; linea.dataset.n = `Hasta aquí con ${NOMBRE(q)}`; if (activa) di(q === 0 ? 'La 0 llega a la piel: solo abajo, hasta la línea roja.' : `Con ${NOMBRE(q)}: pasa la máquina de lado a lado, sin subir de la línea roja.`); }
  function sigue() { if (franja(n).hecho > .84 && !hechas.has(n)) { hechas.add(n); numeros.find(b => +b.value === n).classList.add('hecha'); const f = [4, 3, 2, 1, 0].find(q => !hechas.has(q)); di(f === undefined ? 'Listo. Aprieta «Revisar» y mira cómo quedó.' : `Bien. Ahora cambia a ${NOMBRE(f)}.`); } }
  function revisa() {
    const { l, meta, k, py, px, H, W } = pelo; let e = 0, d = 0; for (let i = 0; i < l.length; i++) { const v = py[i] / H; if (!k[i] || v < .10 || v > .92 || px[i] < 0 || px[i] > W) continue; const q = l[i] - meta[i]; e += Math.abs(q) * (q < -.12 ? 1.6 : 1); d += 1.5 - meta[i]; }
    const r = e / d, puntos = Math.round(100 * Math.min(1, Math.max(0, 1 - Math.max(0, r - .10) / .62))), F = [4, 3, 2, 1, 0].map(q => ({ q, ...franja(q) })), falta = F.find(f => f.dif > .2), paso = F.filter(f => f.dif < -.16).sort((a, b) => a.dif - b.dif)[0];
    nota.hidden = false; nota.replaceChildren(Object.assign(document.createElement('b'), { textContent: puntos }), ' de 100'); di(puntos >= 90 ? 'Parejo de arriba abajo. Eso es un degradado.' : paso ? `Te pasaste en la franja de ${NOMBRE(paso.q)}: quedó más corto de lo que tocaba, y eso no se pega de vuelta.` : falta ? `Falta pasar ${NOMBRE(falta.q)}: ahí se nota el escalón.` : 'Se ve la idea. Repasa las orillas de la foto y queda.');
  }
  function enchufa(q = 4) {
    pelo.mide(); alMedir?.(); activa = true; raiz.classList.add('cortando'); hechas.clear(); numeros.forEach(b => b.classList.remove('hecha')); nota.hidden = true; const r = Math.min(2, devicePixelRatio || 1); motas.width = pelo.W * r; motas.height = pelo.H * r; mx.setTransform(r, 0, 0, r, 0, 0); toma(q); if (q === 4) di('Con la 4: pasa la máquina de lado a lado, sin subir de la línea roja.');
    pos = { x: pelo.W * (pelo.W < 700 ? .34 : .5), y: pelo.H * .52 }; maquina.style.transform = `translate(${pos.x}px,${pos.y}px)`; maquina.style.setProperty('--w', ancho() / .70 + 'px');
    const total = calma.matches ? 1 : 9, v = ++crece; let k = 0; const sube = () => { if (v !== crece) return; k++; const u = 1 - (1 - k / total) ** 2; for (let i = 0; i < pelo.l.length; i++) { const h = pelo.py[i] / pelo.H, largo = h > .86 ? 1.5 - (h - .86) * 8 : 1.5; pelo.l[i] = Math.max(pelo.meta[i], largo * u); } pelo.pinta(); if (k < total) requestAnimationFrame(sube); }; sube(); scrollTo(0, raiz.getBoundingClientRect().top + scrollY); lienzo.focus({ preventScroll: true });
  }
  function guarda() { crece++; activa = corta = false; raiz.classList.remove('cortando'); numeros.forEach(b => { b.classList.remove('hecha'); b.setAttribute('aria-pressed', false); }); pelo.l.set(pelo.meta); pelo.pinta(); $('#toma').focus({ preventScroll: true }); }

  const punto = e => { const r = lienzo.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top - (e.pointerType === 'mouse' ? 0 : 74) }; };
  lienzo.addEventListener('pointerdown', e => { if (!activa || e.button) return; e.preventDefault(); crece++; id = e.pointerId; lienzo.setPointerCapture?.(id); pos = punto(e); corta = true; maquina.classList.add('zumba'); cola.push(pos, { x: pos.x, y: pos.y + .01 }); despierta(); });
  lienzo.addEventListener('pointermove', e => { if (!activa || (e.pointerType !== 'mouse' && e.pointerId !== id)) return; for (const q of e.getCoalescedEvents?.().slice(-6) ?? [e]) cola.push(punto(q)); if (!cola.length) cola.push(punto(e)); despierta(); });
  const suelta = e => { if (e.pointerId !== id) return; id = null; if (corta) { cuadro(performance.now()); corta = false; sigue(); } maquina.classList.remove('zumba'); }; lienzo.addEventListener('pointerup', suelta); lienzo.addEventListener('pointercancel', suelta);
  lienzo.addEventListener('keydown', e => { const D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!activa) return; if (e.key === 'Escape') return guarda(); if (!D) return; e.preventDefault(); corta = true; cola.push({ x: Math.min(pelo.W, Math.max(0, pos.x + D[0] * 30)), y: Math.min(pelo.H, Math.max(0, pos.y + D[1] * 18)) }); cuadro(performance.now()); corta = false; sigue(); });
  numeros.forEach(b => b.addEventListener('click', () => (activa ? toma(+b.value) : enchufa(+b.value)))); $('#toma').onclick = () => enchufa(); $('#revisa').onclick = revisa; $('#denuevo').onclick = () => enchufa(); $('#salir').onclick = guarda;

  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { pelo.mide(); pelo.dePoco(); o.disconnect(); new ResizeObserver(() => { if (pelo.mide()) { if (activa) guarda(); pelo.dePoco(); } }).observe(lienzo); } }, { rootMargin: '150% 0px' }).observe(caja);
  return { pelo, enchufa, guarda, revisa };
}
