/* Run after node build.js. Checks every provision page, its Markdown copy and
   the JSON files against the source data. No dependencies or network. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
process.chdir(path.resolve(__dirname, '..'));
const read = p => fs.readFileSync(p, 'utf8');
const SITE = 'https://justtheconstitution.org';
const unescape = s => s.replace(/&(lt|gt|quot|#39|amp);/g, (_, e) => ({ lt: '<', gt: '>', quot: '"', '#39': "'", amp: '&' }[e]));
const attr = (html, re) => unescape(html.match(re)?.[1] ?? '');
const all = (html, re) => [...html.matchAll(re)].map(m => m[1]);
const SLUGS = { en: ['preamble', 'article-', 'amendment-'], es: ['preambulo', 'articulo-', 'enmienda-'] };

const pages = { en: [], es: [] };
for (const locale of ['en', 'es']) {
  const ctx = { window: {} };
  vm.runInNewContext(read(`data/constitution${locale === 'es' ? '.es' : ''}.js`), ctx);
  const C = JSON.parse(JSON.stringify(ctx.window.CONSTITUTION)); // plain arrays, for deepEqual
  const [pre, art, amend] = SLUGS[locale];
  pages[locale] = [
    { slug: pre, id: 'preamble', passages: [['preamble', C.preamble.text]] },
    ...C.articles.map((a, i) => ({ slug: art + (i + 1), id: a.id, passages: a.sections.flatMap(s => s.paragraphs.map((t, j) => [`${s.id}-c${j + 1}`, t])) })),
    ...C.amendments.map((a, i) => ({ slug: amend + (i + 1), id: a.id, year: a.year, passages: a.paragraphs.map((t, j) => [`${a.id}-s${j + 1}`, t]) }))
  ];
}

const seen = { title: new Set(), description: new Set(), canonical: new Set() };
const ids = {};      // path → every id on that page
const links = [];    // [from, href]
for (const locale of ['en', 'es']) {
  assert.equal(pages[locale].length, 35);
  const json = JSON.parse(read(`constitution.${locale}.json`));
  assert.equal(json.language, locale);
  assert.equal(json.notes?.length, locale === 'es' ? 3 : undefined);
  for (const key of ['title', 'sources', 'license']) assert.ok(json[key]?.length, key);
  const expected = pages[locale].flatMap(p => p.passages);
  assert.deepEqual(json.passages.map(p => [p.id, p.text]), expected, `${locale} JSON text`);
  for (const p of json.passages) for (const key of ['label', 'url', 'citation', 'source']) assert.ok(p[key], `${p.id} ${key}`);
  assert.ok(json.passages.every(p => p.id.startsWith('am-') === Number.isInteger(p.ratified)));

  const reader = read(`${locale}/index.html`);
  const sitemap = read(`${locale}/sitemap.xml`);
  pages[locale].forEach((p, i) => {
    const url = `/${locale}/${p.slug}/`;
    const twin = ['en', 'es'].map(l => `${SITE}/${l}/${pages[l][i].slug}/`);
    const html = read(`${locale}/${p.slug}/index.html`);
    assert.ok(!/<!-- (S|BUILD):|\{\w+\}<|undefined|\[object/.test(html), `${url} is fully rendered`);
    assert.ok(html.includes(`<html lang="${locale}"`));
    const head = {
      title: attr(html, /<title>([^<]*)</), description: attr(html, /name="description" content="([^"]*)"/), canonical: attr(html, /rel="canonical" href="([^"]*)"/)
    };
    for (const [k, v] of Object.entries(head)) { assert.ok(v && !seen[k].has(v), `${url} unique ${k}: ${v}`); seen[k].add(v); }
    assert.equal(head.canonical, SITE + url);
    // Same three alternates on both pages of a pair, so each points at the other.
    assert.deepEqual([...html.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map(m => [m[1], m[2]]), [['en', twin[0]], ['es', twin[1]], ['x-default', twin[0]]]);
    const entry = sitemap.split('<url>').find(u => u.includes(`<loc>${SITE}${url}</loc>`));
    assert.ok(twin.every(t => entry.includes(`href="${t}"`)), `${url} in sitemap`);
    assert.equal(attr(html, /data-alt-href="([^"]*)"/), new URL(twin[locale === 'en' ? 1 : 0]).pathname);
    const ld = JSON.parse(html.match(/ld\+json">(.*?)<\/script>/)[1])['@graph'];
    assert.deepEqual(ld.map(x => x['@type']), ['Legislation', 'BreadcrumbList']);
    for (const og of ['type', 'url', 'title', 'description', 'image', 'locale']) assert.ok(html.includes(`property="og:${og}"`), og);
    assert.deepEqual(all(html, /<script defer src="\.\.\/\.\.\/([\w.]+)\?/g), ['theme.min.js'], `${url} loads only the theme script`);

    // Text, in order: page, Markdown.
    const paragraphs = all(html.slice(html.indexOf('<article'), html.indexOf('</article>')), /<p(?: id="[^"]*")?>([^<]*)<\/p>/g).map(unescape);
    assert.deepEqual(paragraphs, p.passages.map(x => x[1]), `${url} text`);
    const md = read(`${locale}/${p.slug}.md`);
    let at = 0;
    for (const [id, text] of p.passages) { at = md.indexOf(`\n${text}\n`, at); assert.ok(at > 0, `${url} Markdown ${id}`); }
    assert.ok(md.includes(SITE + url));
    // Spanish pages say that errors in the source are kept.
    for (const copy of [html, md]) {
      assert.equal(copy.includes('contiene erratas'), locale === 'es', `${url} source note`);
      assert.equal(copy.includes('letras dañadas'), locale === 'es' && p.id === 'am-27');
      assert.equal(copy.includes('no figuran en esa página'), locale === 'es' && ['article-2', 'article-7'].includes(p.id));
    }
    if (p.year) assert.ok(html.includes(p.year) && md.includes(p.year));

    // Scans: real files with their true shape.
    const imgs = [...html.matchAll(/<img src="([^"]+)" alt="([^"]+)" width="(\d+)" height="(\d+)" loading="lazy"/g)];
    assert.ok(imgs.length, `${url} scan`);
    const n = Number(p.id.slice(3));
    if (p.id.startsWith('am-')) assert.equal(imgs.length, { 14: 2, 20: 2, 25: 2, 27: 3 }[n] || 1);
    imgs.forEach(m => { assert.ok(fs.existsSync('.' + m[1]), m[1]); assert.ok(m[3] > 300 && m[4] > 300); });

    ids[url] = new Set(all(html, / id="([^"]+)"/g));
    assert.equal(ids[url].size, all(html, / id="([^"]+)"/g).length, `${url} duplicate ids`);
    for (const [id] of p.passages) assert.ok(ids[url].has(id), `${url}#${id}`);
    links.push(...all(html, /<a[^>]* href="([^"]+)"/g).map(h => [url, unescape(h)]), [url, `/${locale}/${p.slug}.md`]);
    if (p.id !== 'preamble') assert.ok(reader.includes(`href="${url}"`), `reader links to ${url}`);
  });
  ids[`/${locale}/`] = new Set(all(reader, / id="([^"]+)"/g));
  assert.equal(all(sitemap, /<loc>([^<]*)</g).length, 37);
  links.push(...json.passages.map(p => ['json', p.url]), ...all(reader, /<a[^>]* href="([^"]+)"/g).map(h => [`/${locale}/`, unescape(h)]));
}

// Every link inside the site leads to a real file, and to a real passage in it.
let checked = 0;
for (const [from, href] of links) {
  const url = new URL(href, SITE + (from === 'json' ? '/' : from));
  if (url.origin !== SITE) continue;
  const file = '.' + decodeURIComponent(url.pathname) + (url.pathname.endsWith('/') ? 'index.html' : '');
  assert.ok(fs.existsSync(file), `${from} → ${href}`);
  if (url.hash && ids[url.pathname]) assert.ok(ids[url.pathname].has(url.hash.slice(1)), `${from} → ${href}`);
  checked++;
}

// Hosting rules: no redirect swallows a page; copies are kept out of search results.
const redirects = read('_redirects').split(/\r?\n/).filter(l => l && !l.startsWith('#')).map(l => l.split(/\s+/)[0]);
const rules = [];
for (const line of read('_headers').split(/\r?\n/)) {
  if (line.startsWith('/')) rules.push({ re: new RegExp('^' + line.trim().replace(/[.]/g, '\\.').replace(/\*/g, '.*').replace(/:\w+/g, '[^/]+') + '$'), set: [] });
  else if (/^\s+\S/.test(line)) rules.at(-1).set.push(line.trim());
}
const headersFor = url => rules.filter(r => r.re.test(url)).flatMap(r => r.set);
for (const locale of ['en', 'es']) for (const url of [`/constitution.${locale}.json`, ...pages[locale].flatMap(p => [`/${locale}/${p.slug}/`, `/${locale}/${p.slug}.md`])]) {
  assert.ok(!redirects.includes(url) && !redirects.includes(url.replace(/\/$/, '')), `${url} is redirected`);
  const headers = headersFor(url);
  assert.deepEqual(headers.filter(h => /^Cache-Control/.test(h)), ['Cache-Control: public, max-age=3600, must-revalidate'], url);
  assert.equal(headers.includes('X-Robots-Tag: noindex'), !url.endsWith('/'), url);
  assert.equal(headers.includes('Content-Type: text/markdown; charset=utf-8'), url.endsWith('.md'), url);
}
console.log(`PASS 35 provision pages per language: text, Markdown, JSON, head, sitemap, scans, ${checked} internal links, hosting rules`);
