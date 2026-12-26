// Builds the whole website into dist/. Run: node build.js   (Node 18 or newer, nothing to install)
import fs from 'node:fs'; import path from 'node:path';
import site from './data/site.js'; import cats from './data/categories.js'; import methods from './data/methods.js';
import health from './data/tests-health.js'; import home from './data/tests-home.js';
import guides from './data/guides.js'; import pages from './data/pages.js'; import situations from './data/situations.js';

const root = import.meta.dirname, dist = path.join(root, 'dist');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Buy links: data/affiliate-links.csv (test, url, seller, price, photo)
const parse = l => [...l.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].map(m => m[1].replace(/^"|"$/g, '').replace(/""/g, '"').trim());
const links = {};
for (const line of fs.readFileSync(root + '/data/affiliate-links.csv', 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).slice(1)) {
  if (!line.trim()) continue;
  const [test, url, seller, price, photo] = parse(line);
  if (url && !/^https:\/\//.test(url)) throw new Error(`Link for ${test} must start with https://`);
  if (photo && !fs.existsSync(`${root}/static/img/${photo}`)) throw new Error(`Photo ${photo} for ${test} is not in static/img`);
  links[test] = { url, seller, price, photo };
}
const cat = id => cats.find(c => c.id === id);
const tests = [...health, ...home].map(t => ({ ...t, cat: cat(t.c), sample: t.sample || methods[t.m].sample, steps: t.steps || methods[t.m].steps, link: links[t.k] || {}, u: `/tests/${t.k}/` }));
const T = k => tests.find(t => t.k === k) || (() => { throw new Error('Unknown test ' + k); })();
for (const k in links) T(k);
const where = { home: 'At home', lab: 'By mail, from a lab', both: 'At home or from a lab' };
const cu = c => `/${c.slug}/`, of = id => tests.filter(t => t.c === id);
const pic = t => `/img/${t.link.photo || t.k + '.webp'}`;

const mark = `<svg viewBox="0 0 30 30" aria-hidden="true"><path fill="currentColor" d="M15 1 1 12v15a2 2 0 0 0 2 2h24a2 2 0 0 0 2-2V12z"/><path fill="#F2C230" d="M7 13h4.6v4.6H7z"/><path fill="#D9503F" d="M12.7 13h4.6v4.6h-4.6z"/><path fill="#3FA79B" d="M18.4 13H23v4.6h-4.6z"/><path fill="#fff" d="M7 20h16v3H7z"/></svg>`;
const find = (id, hint = 'Search tests') => `<form class="find" action="/tests/" role="search"><input id="${id}" type="search" name="q" placeholder="${hint}" aria-label="Search tests"><button>Search</button></form>`;
const nav = `<a href="/tests/">All tests</a>${['wellness', 'infections', 'water', 'home'].map(i => `<a href="${cu(cat(i))}">${cat(i).nav}</a>`).join('')}<a href="/guides/">Guides</a>`;

const out = [];
function write(url, { title, desc, body, ld = [], noindex, full }) {
  const t = full || `${title} | ${site.name}`;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(t)}</title><meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${site.url}${url}">`}
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${site.url}/img/share.jpg"><meta property="og:type" content="website">
<meta name="theme-color" content="#ffcb3d"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/gabarito.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/style.css">
${ld.map(x => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...x }).replace(/</g, '\\u003c')}</script>`).join('')}</head><body>
<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="w"><a class="logo" href="/">${mark}Home-tests</a><nav class="main" aria-label="Main">${nav}</nav>${find('s1')}
<details class="menu"><summary>Menu</summary><nav aria-label="Menu">${find('s2')}<a href="/tests/">All tests</a>${cats.map(c => `<a href="${cu(c)}">${c.name}</a>`).join('')}<a href="/guides/">Guides</a><a href="/how-it-works/">How it works</a></nav></details></div></header>
<main id="main">${body}</main>
<footer><div class="w"><div class="f"><div><a class="logo" href="/">${mark}Home-tests</a><p>A plain guide to the tests you can do at home, for your health, water, air and pets.</p></div>
<div><h2>Tests</h2><ul>${cats.map(c => `<li><a href="${cu(c)}">${c.name}</a></li>`).join('')}</ul></div>
<div><h2>Help</h2><ul>${[['guides', 'Guides'], ['how-it-works', 'How it works'], ['faq', 'Common questions'], ['about', 'About'], ['contact', 'Contact']].map(([k, n]) => `<li><a href="/${k}/">${n}</a></li>`).join('')}</ul></div>
<div><h2>Legal</h2><ul>${['affiliate-disclosure', 'medical-disclaimer', 'privacy-policy', 'terms'].map(k => `<li><a href="/${k}/">${pages.find(p => p.k === k).n}</a></li>`).join('')}</ul></div></div>
<div class="fine"><p>We may earn a commission when you buy through links on this site. Information here is not medical advice. In an emergency, call 911.</p><p>© ${new Date().getFullYear()} ${site.name}</p></div></div></footer>
<script src="/site.js" defer></script></body></html>`;
  const f = path.join(dist, url.endsWith('.html') ? url : url + 'index.html');
  fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html);
  if (!noindex) out.push(url);
}
const style = c => `style="--c:${c.color};--d:${c.deep}"`;
const card = (t, lazy = true) => `<article class="card" ${style(t.cat)} data-c="${t.c}" data-w="${t.where === 'both' ? 'home lab' : t.where}" data-s="${kind(t)}" data-t="${esc([t.n, t.s, t.cat.name, ...t.t, t.sample].join(' ').toLowerCase())}"><div class="pic"><img src="${pic(t)}" width="800" height="800" alt="${esc(t.n)}"${lazy ? ' loading="lazy"' : ''}></div><h3><a href="${t.u}">${esc(t.n)}</a></h3><p>${esc(t.s)}</p><p class="m">${where[t.where]}</p></article>`;
const kinds = { urine: 'Urine', blood: 'Blood', swab: 'Swab', saliva: 'Saliva', stool: 'Stool', water: 'Water', air: 'Air', other: 'Other' };
const kind = t => { const s = t.sample.toLowerCase(); return Object.keys(kinds).find(k => s.includes(k)) || 'other'; };
const crumbs = a => `<nav class="crumb" aria-label="Breadcrumb"><a href="/">Home</a>${a.map(([n, u]) => `<span>/</span>${u ? `<a href="${u}">${esc(n)}</a>` : esc(n)}`).join('')}</nav>`;
const crumbLd = a => ({ '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], ...a].map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, ...(u && { item: site.url + u }) })) });
const li = a => a.map(x => `<li>${esc(x)}</li>`).join('');
const faqHtml = q => q.map(([a, b]) => `<details class="q"><summary>${esc(a)}</summary><p>${esc(b)}</p></details>`).join('');
const faqLd = q => ({ '@type': 'FAQPage', mainEntity: q.map(([a, b]) => ({ '@type': 'Question', name: a, acceptedAnswer: { '@type': 'Answer', text: b } })) });
const prose = b => (b || []).map(([k, v]) => k === 'h' ? `<h2>${esc(v)}</h2>` : k === 'l' ? `<ul>${li(v)}</ul>` : `<p>${esc(v).replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2">$1</a>')}</p>`).join('');
const buy = t => t.link.url ? `<a class="btn" href="${esc(t.link.url)}" target="_blank" rel="sponsored nofollow noopener">Buy now</a>` : `<a class="btn" href="/buy/${t.k}/" rel="nofollow">Buy now</a>`;
const guideCards = g => g.map((x, i) => `<a href="/guides/${x.k}/" style="--c:${['#FFD98A', '#A9E0F2', '#FFC2CF', '#BFD7FF', '#DDE39A', '#D9C8F5'][guides.indexOf(x) % 6]}"><h3>${esc(x.n)}</h3><p>${esc(x.s)}</p></a>`).join('');

fs.rmSync(dist, { recursive: true, force: true }); fs.cpSync(path.join(root, 'static'), dist, { recursive: true });

// Home page
write('/', { full: 'Home tests for health, water, air and pets | Home-tests.com', title: 'Home tests for health, water, air and pets', desc: `Compare ${tests.length} types of home test for your health, water, air and pets. See how each works, what it can miss and where to buy.`,
  ld: [{ '@type': 'WebSite', name: site.name, url: site.url + '/', potentialAction: { '@type': 'SearchAction', target: site.url + '/tests/?q={q}', 'query-input': 'required name=q' } }],
  body: `<section class="hero"><div class="w"><div><h1>Home tests for your health, water, air and pets</h1><p>${tests.length} kinds of test, each explained in plain words: how it works, what it can miss, and what to do with the result.</p>${find('s3', 'Search, for example lead')}<small>Try <a href="/tests/radon-test/">radon</a>, <a href="/tests/cholesterol-test/">cholesterol</a> or <a href="/tests/dog-dna-test/">dog DNA</a></small></div><img src="/img/hero.webp" width="1180" height="610" alt="Boxes and parts of three home test kits: tap water, cholesterol and radon" fetchpriority="high"></div></section>
<nav class="pads" aria-label="Departments">${cats.map(c => `<a href="${cu(c)}" style="--c:${c.color}">${c.name}<span>${of(c.id).length} tests</span></a>`).join('')}</nav>
<section class="band"><div class="w"><div class="head"><div><h2>Good first tests</h2><p>Simple to do, and useful in most homes.</p></div><a class="btn alt" href="/tests/">See all ${tests.length} tests</a></div><div class="grid">${['radon-test', 'cholesterol-test', 'tap-water-test', 'colon-cancer-screening-test', 'covid-flu-test', 'a1c-test', 'lead-water-test', 'dog-dna-test'].map(k => card(T(k))).join('')}</div></div></section>
<section class="two"><div><h2>Answer in minutes</h2><p>You do the test and read it yourself. Good for a quick yes or no, and nobody else sees the result.</p><ul>${['pregnancy-test', 'covid-19-test', 'uti-test', 'water-hardness-test'].map(k => `<li><a href="${T(k).u}">${T(k).n}</a></li>`).join('')}</ul></div><div><h2>Answer from a lab</h2><p>You collect the sample and post it. It takes days or weeks, but you get exact numbers.</p><ul>${['thyroid-test', 'pfas-water-test', 'celiac-test', 'ancestry-dna-test'].map(k => `<li><a href="${T(k).u}">${T(k).n}</a></li>`).join('')}</ul></div></section>
<section class="band"><div class="w"><div class="head"><h2>Start from your situation</h2></div><div class="sit">${situations.map(s => `<div><h3>${s.n}</h3>${s.t.map(k => `<a href="${T(k).u}">${T(k).n}</a>`).join('')}</div>`).join('')}</div></div></section>
<section class="band tint"><div class="w"><div class="head"><h2>Read before you buy</h2><a class="btn alt" href="/guides/">All guides</a></div><div class="guides">${guideCards(guides.slice(0, 3))}</div></div></section>
<section class="band honest"><div class="w"><h2>We tell you when a test is weak</h2><div><p>Some popular kits promise more than they can deliver. Food sensitivity and pet allergy tests are two examples, and their pages say so at the top.</p><p>We may earn a commission when you buy through our links. That never decides what we write about a test.</p><p><a href="/affiliate-disclosure/">How we make money</a></p></div></div></section>` });

// All tests
write('/tests/', { title: 'All home tests', desc: `Browse all ${tests.length} home tests. Filter by department, sample type and how you get the result.`, ld: [crumbLd([['All tests']])],
  body: `<div class="cathead" style="--c:var(--sun)"><div class="w">${crumbs([['All tests']])}<h1>All home tests</h1></div></div><section class="band"><div class="w"><form class="filters" id="filters"><input id="q" type="search" placeholder="Search tests" aria-label="Search tests"><select id="cat" aria-label="Department"><option value="">All departments</option>${cats.map(c => `<option value="${c.id}">${c.name}</option>`).join('')}</select><select id="where" aria-label="Where you get the result"><option value="">Any result type</option><option value="home">Read at home</option><option value="lab">From a lab</option></select><select id="sample" aria-label="Sample"><option value="">Any sample</option>${Object.entries(kinds).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></form><p class="count" id="count" aria-live="polite">${tests.length} tests</p><div class="grid" id="list">${tests.map((t, i) => card(t, i > 3)).join('')}</div></div></section>` });

// Departments
for (const c of cats) { const L = of(c.id);
  write(cu(c), { title: `${c.name} tests`, desc: `${c.blurb} See how each home test works and compare them.`, ld: [crumbLd([[c.name]])],
    body: `<div class="cathead" ${style(c)}><div class="w">${crumbs([[c.name]])}<h1>${c.name}</h1><p>${esc(c.intro)}</p></div></div><section class="band"><div class="w"><div class="grid">${L.map((t, i) => card(t, i > 3)).join('')}</div></div></section>
<section class="band tint"><div class="w"><div class="head"><h2>Compare at a glance</h2></div><table class="stack"><thead><tr><th>Test</th><th>Sample</th><th>Result</th><th>Time</th></tr></thead><tbody>${L.map(t => `<tr><td><a href="${t.u}"><b>${esc(t.n)}</b></a></td><td data-l="Sample">${t.sample}</td><td data-l="Result">${where[t.where]}</td><td data-l="Time">${t.time}</td></tr>`).join('')}</tbody></table></div></section>` }); }

// Tests, and the page behind Buy now while a test has no seller link
for (const t of tests) { const c = t.cat, tr = [[c.name, cu(c)], [t.n]];
  const rel = of(t.c).filter(x => x !== t), i = of(t.c).indexOf(t), near = [0, 1, 2, 3].map(j => rel[(i + j) % rel.length]).filter((x, j, a) => a.indexOf(x) === j);
  const offer = t.link.url && +t.link.price > 0;
  write(t.u, { title: `${t.n}: how it works and where to buy`, desc: t.s, ld: [crumbLd(tr), faqLd(t.q), ...(offer ? [{ '@type': 'Product', name: t.n, description: t.s, image: site.url + pic(t), offers: { '@type': 'Offer', price: t.link.price, priceCurrency: 'USD', url: site.url + t.u } }] : [])],
    body: `<section class="prod" ${style(c)}><div class="w">${crumbs(tr)}<div class="g"><figure><img src="${pic(t)}" width="800" height="800" alt="${esc(t.n)}" fetchpriority="high">${t.link.photo ? '' : '<figcaption>Illustration. The pack you receive depends on the seller.</figcaption>'}</figure><div><h1>${esc(t.n)}</h1><p class="lead">${esc(t.s)}</p>${t.caution ? `<p class="caution"><b>Caution.</b> ${esc(t.caution)}</p>` : ''}<dl><div><dt>Sample</dt><dd>${t.sample}</dd></div><div><dt>Result</dt><dd>${where[t.where]}</dd></div><div><dt>Time</dt><dd>${t.time}</dd></div></dl>${buy(t)}${offer ? ` <b>About $${esc(t.link.price)}</b>` : ''}<p class="note">${t.link.seller ? `Sold by ${esc(t.link.seller)}. ` : ''}We may earn a commission if you buy through this link. <a href="/affiliate-disclosure/">Details</a></p></div></div></div></section>
<div class="band"><div class="w cols" ${style(c)}><div class="prose"><h2>What it is</h2>${t.d.map(p => `<p>${esc(p)}</p>`).join('')}<h2>What it checks</h2><ul>${li(t.t)}</ul><h2>Who it suits</h2><ul>${li(t.g)}</ul><h2>When to test</h2><p>${esc(t.when)}</p><h2>How to do it</h2><ol class="steps">${li(t.steps)}</ol><p>Kits differ, so always follow the leaflet in yours.</p><h2>What it cannot tell you</h2><p>${esc(t.l)}</p><h2>What to do next</h2><p>${esc(t.a)}</p><h2>Common question${t.q.length > 1 ? 's' : ''}</h2>${faqHtml(t.q)}</div>
<aside class="side"><h2>Check before you buy</h2><ul>${li(t.b)}</ul>${buy(t)}<p>This page is general information, not medical or professional advice. Updated ${site.updated}.</p></aside></div></div>
<section class="band tint"><div class="w"><div class="head"><h2>More in ${c.name.toLowerCase().replace('dna', 'DNA')}</h2><a class="btn alt" href="${cu(c)}">See all</a></div><div class="grid">${near.map(x => card(x)).join('')}</div></div></section>
<div class="stickybuy"><span>${esc(t.n)}</span>${buy(t)}</div>` });
  if (!t.link.url) write(`/buy/${t.k}/`, { noindex: true, title: `Buy a ${t.n}`, desc: t.s, body: `<section class="cathead" ${style(c)}><div class="w">${crumbs([[t.n, t.u], ['Buy']])}<h1>Seller coming soon</h1><p>We are still choosing a seller for this test: ${esc(t.n)}. Until then, use this list to judge any kit you find elsewhere.</p></div></section><div class="band"><div class="w page prose" ${style(c)}><h2>What to check before you buy</h2><ul>${li(t.b)}</ul><p><a class="btn alt" href="${t.u}">Back to the test</a></p></div></div>` }); }

// Guides
write('/guides/', { title: 'Guides to home testing', desc: 'Short guides on choosing a home test, reading results, taking a sample and testing your water and home.', ld: [crumbLd([['Guides']])], body: `<div class="cathead" style="--c:var(--sun)"><div class="w">${crumbs([['Guides']])}<h1>Guides to home testing</h1><p>Short reads that help you pick the right test and make sense of the result.</p></div></div><section class="band"><div class="w guides">${guideCards(guides)}</div></section>` });
for (const g of guides) write(`/guides/${g.k}/`, { title: g.n, desc: g.s, ld: [crumbLd([['Guides', '/guides/'], [g.n]]), { '@type': 'Article', headline: g.n, description: g.s, author: { '@type': 'Organization', name: site.name } }], body: `<div class="cathead" style="--c:var(--sun)"><div class="w">${crumbs([['Guides', '/guides/'], [g.n]])}<h1>${esc(g.n)}</h1><p>${esc(g.s)}</p></div></div><div class="band"><article class="w page prose">${prose(g.body)}</article></div><section class="band tint"><div class="w"><div class="head"><h2>Tests in this guide</h2></div><div class="grid">${g.tests.map(k => card(T(k))).join('')}</div></div></section>` });

// Other pages
for (const p of pages) write(`/${p.k}/`, { title: p.n, desc: p.s, ld: p.faq ? [faqLd(p.faq)] : [], body: `<div class="cathead" style="--c:var(--sun)"><div class="w">${crumbs([[p.n]])}<h1>${esc(p.n)}</h1><p>${esc(p.s)}</p></div></div><div class="band"><div class="w page prose">${p.contact ? `<p>Email us at <a href="mailto:${site.email}"><b>${site.email}</b></a>. Please do not send medical details.</p>` : ''}${p.faq ? faqHtml(p.faq) : prose(p.body)}</div></div>` });
write('/404.html', { noindex: true, title: 'Page not found', desc: 'This page does not exist.', body: `<div class="cathead" style="--c:var(--sun)"><div class="w"><h1 style="padding-top:48px">This page does not exist</h1><p>Try a search, or <a href="/tests/">browse all tests</a>.</p><div style="max-width:460px;margin-top:22px">${find('s4')}</div></div></div>` });

fs.writeFileSync(dist + '/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${out.map(u => `<url><loc>${site.url}${u}</loc></url>`).join('')}</urlset>`);
fs.writeFileSync(dist + '/robots.txt', `User-agent: *\nAllow: /\nDisallow: /buy/\nSitemap: ${site.url}/sitemap.xml\n`);
fs.writeFileSync(dist + '/favicon.svg', mark.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace('currentColor', '#2a1533'));
const missing = tests.filter(t => !t.link.url).length;
console.log(`Built ${out.length} pages and ${tests.length} tests. ${missing} tests still need a buy link.`);
