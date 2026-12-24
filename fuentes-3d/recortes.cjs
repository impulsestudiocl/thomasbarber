const { chromium } = require('playwright'), fs = require('fs'); (async () => { const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 900, height: 900 } }); await p.goto('http://127.0.0.1:8140/pg/index.html'); await p.waitForFunction(() => window.__escena && /lista/.test(document.documentElement.className), null, { timeout: 40000 }); await p.waitForTimeout(800);
  const r = await p.evaluate(async () => { const { junta, mueve, escala, giraX, giraY, giraZ } = await import('/pg/js/gl.js'), E = __escena, o = {}; E.mide(1100, 1100, 1.35); const D = Math.PI / 180;
    const d = (n, h, m, op) => { E.empieza(); E.herramienta(h, m, op); o[n] = E.lienzo.toDataURL('image/png'); };
    d('mano', 'maquina', junta(giraZ(0), giraY(.0), giraX(-.12), escala(.115)), { brillo: 1.9 }); d('mano2', 'maquina', junta(giraY(Math.PI), giraX(.12), escala(.115)), { brillo: 1.9 });
    d('maquina', 'maquina', junta(giraZ(18 * D), giraY(.45), giraX(-.25), escala(.112)), { brillo: 1.9 });
    d('tijera', 'tijera', junta(giraZ(-16 * D), giraY(-.35), giraX(.15), escala(.108)), { brillo: 1.9, giro: [0, .9, .20, -.20] });
    d('navaja', 'navaja', junta(giraZ(-24 * D), giraY(-.35), giraX(.30), escala(.108)), { brillo: 1.9, giro: [4.2, 1.2, 0, 0] });
    d('navaja2', 'navaja', junta(giraZ(62 * D), giraY(-.2), giraX(.25), escala(.108)), { brillo: 1.9, giro: [4.2, 1.2, 0, -.9] }); return o; });
  for (const n in r) fs.writeFileSync(`v/s_${n}.png`, Buffer.from(r[n].split(',')[1], 'base64')); await b.close(); })();
