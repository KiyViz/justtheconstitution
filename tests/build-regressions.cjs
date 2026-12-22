const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
process.chdir(path.resolve(__dirname, '..'));
const read = p => fs.readFileSync(p, 'utf8');
function load(locale) {
  const ctx = {window:{}};
  for (const p of [`data/constitution${locale === 'es' ? '.es' : ''}.js`, `${locale}/strings.min.js`, 'citations.js']) vm.runInNewContext(read(p), ctx);
  return ctx.window;
}
for (const locale of ['en', 'es']) {
  const html = read(`${locale}/index.html`);
  assert.ok(!fs.existsSync(`${locale}/for-educators`), `${locale} educators page is gone`);
  assert.doesNotMatch(html, /for-educators/);
  for (const slash of ['', '/']) assert.match(read('_redirects'), new RegExp(`^/${locale}/for-educators${slash} /${locale}/ 301\\r?$`, 'm'));
  assert.equal((read(`${locale}/sitemap.xml`).match(/<url>/g)||[]).length, 37);
  assert.doesNotMatch(read(`${locale}/sitemap.xml`), /<lastmod>|<loc>[^<]*#/);
  const runtime = read(`${locale}/strings.min.js`);
  const hash = crypto.createHash('md5').update(runtime).digest('hex').slice(0,8);
  assert.ok(html.includes(`/${locale}/strings.min.js?v=${hash}`));
  const scripts = [...html.matchAll(/<script defer src="([^"]+)\?v=([a-f0-9]{8})"/g)];
  assert.equal(scripts.length, 3, `${locale} reader loads strings, data and one bundle`);
  for (const [, src, v] of scripts) {
    const file = src.replace(/^(\.\.\/|\/)/, '');
    assert.equal(crypto.createHash('md5').update(fs.readFileSync(file)).digest('hex').slice(0, 8), v, `${file} hash`);
  }
  const {JTC, CONSTITUTION:C} = load(locale);
  const structure = read(`data/structure.${locale}.min.js`);
  for (const text of [C.preamble.text, ...C.articles.flatMap(a => a.sections.flatMap(s => s.paragraphs)), ...C.amendments.flatMap(a => a.paragraphs)]) {
    assert.ok(!structure.includes(JSON.stringify(text).slice(1, -1)), `${locale} structure file repeats a passage`);
  }
  for (const key of ['toc.download_aria', 'toc.download_title', 'copy.passage', 'btn.share']) assert.notEqual(JTC.t(key), key);
  for (const amendment of C.amendments) {
    const source = {kind:'amendment',am:Number(amendment.id.slice(3)),anchor:amendment.id};
    assert.ok(JTC.cite.bibtex(source,'Text',{locale}).includes(`year   = {${amendment.year}}`));
  }
  assert.ok(JTC.cite.bibtex({kind:'preamble'},'Text',{}).includes('year   = {1787}'));
  assert.ok(!JTC.cite.bibtex({kind:'amendment',am:99},'Text',{}).includes('year'));
  assert.equal(JTC.cite._bluebookCite({kind:'clause',art:1,sec:8,cl:3,hasMultipleSections:true,hasMultipleClauses:true}), 'U.S. Const. art. I, § 8, cl. 3');
  const info = read(`${locale}/info/index.html`);
  assert.ok(info.includes('data-action="contact"'));
  assert.ok(info.includes('https://www.archives.gov/espanol/constitucion'));
  assert.ok(!info.includes('loc.gov'));
  assert.ok(info.includes('Web3Forms'));
}
// Search aliases: every anchor exists on both pages, and names lead where they should.
{
  const { CONSTITUTION: C } = load('en');
  const ctx = { window: {} };
  vm.runInNewContext(read('aliases.js'), ctx);
  const { ALIASES, findPlaces } = ctx.window.JTC;
  for (const locale of ['en', 'es']) {
    const html = read(`${locale}/index.html`);
    for (const { id } of ALIASES) assert.ok(html.includes(`id="${id}"`), `${locale} has ${id}`);
  }
  const expected = {
    'am-14': ['14th amendment', 'amendment 14', 'amendment xiv', 'the Fourteenth Amendment', 'enmienda 14', 'decimocuarta enmienda', 'la Décimo Cuarta Enmienda', '14ª enmienda', 'amend. XIV'],
    'am-1': ['1a', 'first amendment', 'primera enmienda', 'free speech'], 'am-21': ['twenty-first amendment', 'vigésima primera enmienda'], 'am-27': ['27th amendment'],
    'am-20': ['twentieth amendment'], 'am-19': ['decimonona enmienda', 'women vote', "women's right to vote"],
    'am-14-s1': ['U.S. Const. amend. XIV, § 1', 'birthright citizenship', 'ciudadania por nacimiento'], 'am-2': ['right to bear arms'],
    'article-2': ['article 2', 'articulo 2', 'Artículo II', 'art. two'], 'a1-s8': ['art 1 sec 8', 'article I section 8', 'artículo 1, sección 8'],
    'a1-s8-c3': ['art. I, § 8, cl. 3', 'U.S. Const. art. I, § 8, cl. 3', 'commerce clause', 'The Commerce Clause', 'cláusula de comercio'], 'a6-s1-c2': ['art. VI, cl. 2'],
    'a2-s1-c2': ['electoral college', 'colegio electoral'],
  };
  for (const [id, queries] of Object.entries(expected)) for (const q of queries) {
    const { ids, exact } = findPlaces(q, C);
    assert.equal(ids[0], id, q); assert.ok(exact, q);
  }
  const places = q => [...findPlaces(q, C).ids];
  assert.deepEqual(places('due process'), ['am-5', 'am-14-s1']);
  for (const q of ['amendment 28', '0 amendment', 'amendment 0', 'article 8', 'art 1 sec 11', 'art 1 sec 8 cl 19', 'art 1 cl 3', 'amendment 1 sec 1', 'fourteenth', '14', 'co', '', '<img src=x>']) assert.deepEqual(places(q), [], q);
  assert.ok(places('con').length <= 5);
  assert.equal(findPlaces('congress', C).exact, false);
  // Generated number words, against the document's own amendment labels.
  for (const locale of ['en', 'es']) for (const am of load(locale).CONSTITUTION.amendments) assert.equal(places(am.label)[0], am.id, am.label);
}
const es = load('es').CONSTITUTION;
// Spanish text is the National Archives translation, errors included. The only
// repair is Amendment XXVII; see docs/text-provenance.md.
assert.ok(es.preamble.text.startsWith('NOSOTROS, el Pueblo de los Estados Unidos'));
assert.ok(es.articles[0].sections[7].paragraphs[0].startsWith('El Congreso tendra facultad:'), 'source error kept');
assert.ok(es.amendments[13].paragraphs[0].includes('Ningun Estado'), 'source error kept');
assert.equal(es.amendments[26].paragraphs[0], 'Ninguna ley que varíe la remuneración de los servicios de los senadores y representantes tendrá efecto hasta después de que se haya realizado una elección de representantes.');
assert.doesNotMatch(read('data/constitution.es.js'), /ascertained|nuestros Posteridad|uno tercio/);
// AGENTS.md is CLAUDE.md for other coding agents: same text, own title and branch prefix.
{
  const lines = file => read(file).split(/\r?\n/).slice(1).join('\n');
  assert.equal(lines('AGENTS.md').replace('`Codex/', '`claude/'), lines('CLAUDE.md'), 'AGENTS.md matches CLAUDE.md');
  assert.match(read('.assetsignore'), /^AGENTS\.md\r?$/m);
}
// The site's own Spanish addresses the reader as usted.
{
  const site = [...Object.values(require('../data/strings.es.js')), ...['worker.js', 'templates/404.template.html', 'theme.js'].flatMap(f => read(f).split('\n'))];
  const informal = /(?<!\p{L})(tú|tus?|te|ti|contigo|puedas|puedes|quieres|tienes|apoya|apóyanos|mira|cuéntanos|selecciona|calificarías|escribe|intenta|inténtalo|vuelve|revisa|llévalo|dejaste|lee|comparte|busca|toca|prueba|elige)(?!\p{L})/iu;
  assert.deepEqual(site.filter(line => informal.test(line)), []);
}
for (const asset of ['styles.min.css', 'theme.min.js', 'assets/favicon-we.svg']) assert.ok(read('404.html').includes(`"/${asset}?v=`));
assert.doesNotMatch(read('sitemap.xml'), /lastmod/);
const outputs = ['index.html','404.html','sitemap.xml','styles.min.css','theme.min.js','reader.bundle.min.js', ...['en','es'].flatMap(l => [`${l}/index.html`,`${l}/info/index.html`,`${l}/strings.min.js`,`data/structure.${l}.min.js`,`${l}/sitemap.xml`,`constitution.${l}.json`,
  ...fs.readdirSync(l).filter(f => f.endsWith('.md')).flatMap(f => [`${l}/${f}`, `${l}/${f.slice(0, -3)}/index.html`])])];
assert.equal(outputs.length, 6 + 2 * (6 + 70));
const before = outputs.map(read);
// A different calendar day must not alter sitemaps or any other generated output.
execFileSync(process.execPath, ['-e', "const D=Date;global.Date=class extends D{constructor(...a){super(...(a.length?a:['2030-01-01T00:00:00Z']))}};require('./build.js')"], {stdio:'pipe'});
outputs.forEach((p,i) => assert.ok(read(p) === before[i], `${p} changed across build dates`));
console.log('PASS educators page removed and redirected, runtime labels/version, all amendment citation years, NARA Spanish text, 404 assets, cross-date build determinism');

function lum(hex) { const c=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4); return c[0]*.2126+c[1]*.7152+c[2]*.0722; }
const blocks=[...read('styles.css').matchAll(/\[data-mode="(light|dark|oled)"\]\[data-theme="(parchment|modern|civic)"\]\s*\{([^}]+)\}/g)];
let combinations=0;
for (const [,mode,theme,body] of blocks) {
  const color=k=>body.match(new RegExp('--'+k+':\\s*(#[a-f0-9]{6})'))?.[1];
  if(!color('ink-faint')) continue;
  combinations++;
  for(const ink of ['ink','ink-soft','ink-faint']) for(const bg of ['bg','bg-elev','bg-sunken']) {
    const values=[lum(color(ink)),lum(color(bg))].sort((a,b)=>b-a);
    const ratio=(values[0]+.05)/(values[1]+.05);
    assert.ok(ratio>=4.5, `${mode} ${theme} ${ink}/${bg}: ${ratio.toFixed(2)}`);
  }
}
assert.equal(combinations,9);
console.log('PASS normal text contrast >= 4.5:1 for all 9 theme/mode palettes and 3 surfaces');
