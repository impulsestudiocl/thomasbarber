// Saca las tres imágenes de servicios para la versión sin 3D. Uso: node fotos.cjs http://127.0.0.1:8123/ <carpeta de salida>
const { chromium } = require('playwright'), fs = require('fs'); (async () => {
  const [url, sal] = process.argv.slice(2), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1000, height: 1000 } });
  await p.goto(url); await p.waitForFunction(() => window.__escena && /lista/.test(document.documentElement.className)); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => { const E = __escena, o = []; E.mide(1600, 900, 1.6); E.tubos = 1; E._abre = 1; for (const x of [4.75, 6.2, 7.6]) { E.historia(x); o.push(E.lienzo.toDataURL('image/png')); } return o; });
  r.forEach((d, i) => fs.writeFileSync(`${sal}/servicio-${['corte', 'degradado', 'barba'][i]}.png`, Buffer.from(d.split(',')[1], 'base64'))); await b.close(); })();
