// Packs dist/ into a single clickable preview page. Usage: node preview.js <folder>
import fs from 'node:fs'; import path from 'node:path';
const d = path.resolve(import.meta.dirname, '../dist'), out = process.argv[2];
fs.mkdirSync(out, { recursive: true });
for (const f of ['img', 'fonts', 'style.css', 'site.js']) fs.cpSync(`${d}/${f}`, `${out}/${f}`, { recursive: true });
fs.rmSync(`${out}/img/share.jpg`, { force: true });
const id = u => u.replace(/^\/|\/$/g, '').replace(/\//g, '-') || 'home', pages = {};
let shell;
const fix = h => h.replace(/href="(\/[^"]*)"/g, (_, u) => `href="#${id(u)}"`).replace(/src="\/img\//g, 'src="img/');
for (const f of fs.readdirSync(d, { recursive: true }).filter(f => f.endsWith('index.html'))) {
  const h = fs.readFileSync(`${d}/${f}`, 'utf8'), u = '/' + path.dirname(f).replace(/^\.$/, '');
  if (u === '/') shell = h;
  pages[id(u)] = [h.match(/<title>(.*?)<\/title>/)[1], fix(h.match(/<main id="main">([\s\S]*)<\/main>/)[1])];
}
fs.writeFileSync(`${out}/pages.json`, JSON.stringify(pages));
const body = fix(shell.match(/<body>([\s\S]*)<script src="\/site.js"/)[1]).replace(/href="#main"/, 'href="#home"');
fs.writeFileSync(`${out}/index.html`, `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Home tests store</title><meta name="claude:search" content="Preview of an online store and guide for home test kits covering health, water, air, DNA and pets. Browse departments, search and filter tests, and open product pages. Bright yellow and multi-color retail design. Also called a shop, catalog or affiliate website."><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="style.css"></head><body>${body}
<script>window.PREVIEW=1</script><script src="site.js"></script><script>
{ const main=document.getElementById('main'); let pages, q='';
const show=async()=>{ pages??=await (await fetch('pages.json')).json(); const k=decodeURIComponent(location.hash.slice(1))||'home', p=pages[k]; if(!p) return;
  main.innerHTML=p[1]; document.querySelector('.menu').open=false; scrollTo(0,0); initTests(q); q=''; };
addEventListener('hashchange',show);
document.addEventListener('submit',e=>{ if(!e.target.matches('.find')) return; e.preventDefault(); q=e.target.q.value; e.target.reset(); if(location.hash==='#tests') show(); else location.hash='tests'; });
if(location.hash.length>1) show(); }
</script></body></html>`);
console.log(Object.keys(pages).length + ' pages packed');
