// Renders product pictures to static/img. Usage: node render.js [all | hero | slug slug ...]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module'; import sharp from 'sharp';
import cats from '../data/categories.js'; import h from '../data/tests-health.js'; import o from '../data/tests-home.js';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const root = path.resolve(import.meta.dirname, '..'), out = root + '/static/img';
const T = [...h, ...o].map(t => { const c = cats.find(c => c.id === t.c); return { k: t.k, short: t.n.replace(/ \((?!FIT).*?\)/, '').replace(/ kit$/, ''), color: c.color, deep: c.deep, props: t.props }; });
const srv = http.createServer((q, s) => {
  const u = q.url.split('?')[0];
  if (u === '/' ) { s.setHeader('content-type', 'text/html'); return s.end(`<style>@font-face{font-family:Gabarito;src:url(/static/fonts/gabarito.woff2);font-weight:400 900}@font-face{font-family:Figtree;src:url(/static/fonts/figtree.woff2);font-weight:300 900}body{margin:0;background:transparent}</style><script type="importmap">{"imports":{"three":"/tools/node_modules/three/build/three.module.js","three/addons/":"/tools/node_modules/three/examples/jsm/"}}</script><script>window.SIZE=${q.url.includes('hero') ? '[1300,860]' : '[720,720]'}</script><script type="module" src="/tools/scene.js"></script>`); }
  const f = path.join(root, u); if (!fs.existsSync(f)) { s.statusCode = 404; return s.end(); }
  s.setHeader('content-type', f.endsWith('js') ? 'text/javascript' : 'font/woff2'); fs.createReadStream(f).pipe(s);
}).listen(0);
const base = `http://localhost:${srv.address().port}/`;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const go = async q => { const p = await b.newPage(); p.on('console', m => m.type() === 'error' && console.log(m.text())); p.on('pageerror', e => console.log(e.message)); await p.goto(base + q); await p.waitForFunction('window.ready'); return p; };
const save = async (p, t, name, w, crop) => { await p.evaluate(t => draw(t), t); const d = await p.evaluate(() => document.querySelector('canvas').toDataURL()); await sharp(Buffer.from(d.split(',')[1], 'base64')).resize(w).extract(crop || { left: 0, top: 0, width: w, height: w }).webp({ quality: 82, alphaQuality: 85 }).toFile(`${out}/${name}.webp`); };
const a = process.argv.slice(2);
if (!a.length || a.includes('all') || a.includes('hero')) {
  const p = await go('?hero'), g = k => T.find(t => t.k === k);
  await save(p, [{ ...g('tap-water-test'), x: -2.75, z: -1.2, ry: .12 }, { ...g('radon-test'), x: 2.45, z: -1.5, ry: -.2 }, { ...g('cholesterol-test'), x: .1, z: .9, ry: 0 }], 'hero', 1300, { left: 70, top: 140, width: 1180, height: 610 }); await p.close();
}
const L = a.length && !a.includes('all') ? T.filter(t => a.includes(t.k)) : T;
if (L.length) { const p = await go(''); for (const t of L) await save(p, t, t.k, 800); }
await b.close(); srv.close();
