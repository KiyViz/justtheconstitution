/* ===== justtheconstitution — provision pages =====
   One page per provision (Preamble, 7 articles, 27 amendments) in each
   language, with a Markdown copy beside it and one JSON file per language.
   Called by build.js. Writes files; output depends only on the source data. */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const LICENSE = 'https://www.usa.gov/government-works';
const SOURCES = {
  articles: 'https://www.archives.gov/founding-docs/constitution-transcript',
  amendments: 'https://constitutioncenter.org/the-constitution/full-text',
  es: 'https://www.archives.gov/espanol/constitucion'
};

const fill = (text, values) => text.replace(/\{(\w+)\}/g, (_, k) => values[k]);
const period = s => (/[.!?]$/.test(s) ? s : s + '.');

// Run the browser's own citation and scan modules, so pages, copy buttons and
// share links can never disagree.
function loadModules(C, S) {
  const JTC = { t: k => S[k] || k, el: () => null };
  const ctx = { window: { JTC, CONSTITUTION: C } };
  for (const file of ['citations.js', 'images.js']) {
    vm.runInNewContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), ctx, { filename: file });
  }
  return JTC;
}

function webpSize(file) {
  const b = fs.readFileSync(path.join(ROOT, file));
  const kind = b.toString('latin1', 12, 16);
  if (kind === 'VP8 ') return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  if (kind === 'VP8X') return { width: b.readUIntLE(24, 3) + 1, height: b.readUIntLE(27, 3) + 1 };
  if (kind === 'VP8L') { const n = b.readUInt32LE(21); return { width: (n & 0x3fff) + 1, height: ((n >> 14) & 0x3fff) + 1 }; }
  throw new Error(`${file}: not a WebP file`);
}

function ordinal(n) {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  return n + ((!teen && ['th', 'st', 'nd', 'rd'][n % 10]) || 'th');
}

// ── Page model ──
// Every page in reading order. blocks are the sections of an article; the
// preamble and amendments have a single block without a heading.
// What a reader of this page should know about the Spanish source.
function sourceNotes(locale, id, S) {
  if (locale !== 'es') return [];
  const keys = ['translation.errors'];
  if (id === 'am-27') keys.push('translation.repair');
  if (id === 'article-2' || id === 'article-7') keys.push('translation.gaps');
  return keys.map(k => S[k]);
}

function listPages(C, S, locale, siteUrl) {
  const JTC = loadModules(C, S);
  const { sources, PAGE_IMAGES } = JTC;
  const opts = { locale, url: siteUrl.replace(/\/$/, '') };
  const marker = S['cite.translation_marker'] ? ` ${S['cite.translation_marker']}` : '';
  const link = (key, url) => ({ name: S[key], url });
  const translation = link('footer.translation', SOURCES.es);
  const scansOf = keys => keys.flatMap(key => {
    const info = PAGE_IMAGES[key];
    const files = info.pages || [info.local];
    return files.map((src, i) => ({
      src,
      alt: `${S['prov.scan']}: ${info.title}${files.length > 1 ? ` (${i + 1}/${files.length})` : ''}`,
      caption: info.caption,
      ...webpSize(src)
    }));
  });
  const passage = (id, source, text) => ({ id, source, text, label: source.label, url: JTC.cite._urlFor(source, opts), citation: period(JTC.cite._bluebookCite(source) + marker) });

  const page = (source, p) => {
    const url = JTC.cite._urlFor(source, opts);
    return {
      locale, url, path: new URL(url).pathname, slug: url.split('/').at(-2), readerUrl: `/${locale}/#${source.anchor}`,
      title: fill(S['prov.title'], { name: p.name }),
      cites: ['_bluebookCite', '_mlaCite', '_chicagoCite'].map(fn => period(JTC.cite[fn](source) + marker)),
      id: source.anchor, notes: sourceNotes(locale, source.anchor, S), ...p
    };
  };

  const articles = locale === 'es' ? translation : link('footer.national_archives', SOURCES.articles);
  const amendments = locale === 'es' ? translation : link('footer.ncc', SOURCES.amendments);
  return [
    page(sources.preamble(), {
      name: C.preamble.label, label: C.preamble.label, source: articles, scans: scansOf([C.preamble.page]),
      description: S['prov.desc_preamble'],
      blocks: [{ passages: [passage(C.preamble.id, sources.preamble(), C.preamble.text)] }]
    }),
    ...C.articles.map(a => page(sources.article(a), {
      name: a.label, label: a.label, subtitle: a.subtitle, source: articles,
      scans: scansOf([...new Set([a.page, ...a.sections.map(s => s.page || a.page)])]),
      description: fill(S['prov.desc_article'], { name: a.label, subtitle: a.subtitle }),
      blocks: a.sections.map(s => ({
        id: s.id, heading: [s.label, s.heading].filter(Boolean).join(' · '),
        passages: s.paragraphs.map((text, i) => passage(`${s.id}-c${i + 1}`, sources.paragraph(a, s, i), text))
      }))
    })),
    ...C.amendments.map(am => {
      const n = Number(am.id.slice(3));
      const name = fill(S['prov.amendment_name'], { n: locale === 'en' ? ordinal(n) : n });
      return page(sources.amendment(am), {
        name, label: am.label, subtitle: am.subtitle, ratified: Number(am.year), source: amendments,
        scans: scansOf([n <= 10 ? 'bor' : am.id]),
        description: fill(S['prov.desc_amendment'], { name, subtitle: am.subtitle, year: am.year }),
        blocks: [{ passages: am.paragraphs.map((text, i) => passage(`${am.id}-s${i + 1}`, sources.amendmentParagraph(am, i), text)) }]
      });
    })
  ];
}

// ── HTML ──
function renderBody(page, prev, next, S, esc) {
  const L = [];
  const p = x => `<p${x.id === page.id ? '' : ` id="${esc(x.id)}"`}>${esc(x.text)}</p>`;
  L.push(`<article class="provision__text" id="${esc(page.id)}">`);
  L.push(`  <h1>${esc(page.label)}</h1>`);
  if (page.subtitle) L.push(`  <p class="provision__sub">${esc(page.subtitle)}</p>`);
  if (page.ratified) L.push(`  <p class="provision__year">${esc(S['prefix.ratified'])} ${page.ratified}</p>`);
  page.blocks.forEach(b => {
    if (b.id) L.push(`  <section id="${esc(b.id)}">`);
    if (b.heading) L.push(`    <h2>${esc(b.heading)}</h2>`);
    b.passages.forEach(x => L.push(`    ${p(x)}`));
    if (b.id) L.push('  </section>');
  });
  L.push('</article>');
  L.push(`<p class="provision__full"><a href="${esc(page.readerUrl)}">${esc(S['prov.full'])}</a></p>`);
  L.push(`<section class="provision__aside">\n  <h2>${esc(S['prov.cite'])}</h2>\n  <dl class="provision__cites">`);
  ['Bluebook', 'MLA', 'Chicago'].forEach((style, i) => L.push(`    <div><dt>${style}</dt><dd>${esc(page.cites[i])}</dd></div>`));
  L.push('  </dl>\n</section>');
  L.push(`<section class="provision__aside">\n  <h2>${esc(S['prov.source'])}</h2>\n  <p><a href="${esc(page.source.url)}" target="_blank" rel="noopener">${esc(page.source.name)}</a></p>${page.notes.map(n => `\n  <p>${esc(n)}</p>`).join('')}\n</section>`);
  L.push(`<section class="provision__aside">\n  <h2>${esc(S['prov.scan'])}</h2>`);
  page.scans.forEach(s => L.push(`  <figure><a href="${esc(s.src)}"><img src="${esc(s.src)}" alt="${esc(s.alt)}" width="${s.width}" height="${s.height}" loading="lazy" decoding="async" /></a><figcaption>${esc(s.caption)}</figcaption></figure>`));
  L.push('</section>');
  const step = (to, rel) => (to ? `<a class="provision__${rel}" rel="${rel}" href="${esc(to.path)}"><span>${esc(S[`prov.${rel}`])}</span> ${esc(to.label)}</a>` : '');
  L.push(`<nav class="provision__nav" aria-label="${esc(S['prov.prev'])} / ${esc(S['prov.next'])}">${step(prev, 'prev')}${step(next, 'next')}</nav>`);
  return L.map(l => l.replace(/^/gm, '    ')).join('\n');
}

function renderHead(page, twins, S, esc, siteUrl) {
  // One image per page once _scripts/render-og.js has drawn it.
  const own = `assets/og/${page.locale}/${page.slug}.png`;
  const ownFile = path.join(ROOT, own);
  const image = fs.existsSync(ownFile)
    ? `${siteUrl}${own}?v=${crypto.createHash('md5').update(fs.readFileSync(ownFile)).digest('hex').slice(0, 8)}`
    : `${siteUrl}og-image.png`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Legislation', name: `${page.label}${page.subtitle ? `: ${page.subtitle}` : ''}`,
        legislationIdentifier: page.cites[0], inLanguage: page.locale, url: page.url,
        datePublished: page.ratified ? String(page.ratified) : '1787-09-17',
        isPartOf: { '@type': 'Legislation', name: S['schema.name'], legislationType: 'Constitution', url: `${siteUrl}${page.locale}/` },
        isBasedOn: page.source.url, isAccessibleForFree: true, license: LICENSE
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: S['doc.title'], item: `${siteUrl}${page.locale}/` },
          { '@type': 'ListItem', position: 2, name: page.label, item: page.url }
        ]
      }
    ]
  };
  const meta = (attr, key, value) => `  <meta ${attr}="${key}" content="${esc(value)}" />`;
  return [
    `  <link rel="canonical" href="${page.url}" />`,
    ...Object.entries(twins).map(([l, t]) => `  <link rel="alternate" hreflang="${l}" href="${t.url}" />`),
    `  <link rel="alternate" hreflang="x-default" href="${twins.en.url}" />`,
    `  <link rel="alternate" type="text/markdown" href="${page.path.slice(0, -1)}.md" />`,
    meta('property', 'og:type', 'article'),
    meta('property', 'og:url', page.url),
    meta('property', 'og:title', page.title),
    meta('property', 'og:description', page.description),
    meta('property', 'og:image', image),
    meta('property', 'og:image:width', '1200'),
    meta('property', 'og:image:height', '630'),
    meta('property', 'og:image:alt', page.title),
    meta('property', 'og:site_name', 'justtheconstitution.org'),
    meta('property', 'og:locale', page.locale === 'es' ? 'es_ES' : 'en_US'),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', page.title),
    meta('name', 'twitter:description', page.description),
    meta('name', 'twitter:image', image),
    `  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`
  ].join('\n');
}

// ── Machine copies ──
function renderMarkdown(page, S) {
  const L = [`# ${page.label}`, ''];
  if (page.subtitle) L.push(`*${page.subtitle}*`, '');
  if (page.ratified) L.push(`${S['prefix.ratified']} ${page.ratified}`, '');
  page.blocks.forEach(b => {
    if (b.heading) L.push(`## ${b.heading}`, '');
    b.passages.forEach(x => L.push(x.text, ''));
  });
  L.push('---', '', `${S['prov.cite']}: ${page.cites[0]}`, '', `URL: ${page.url}`, '', `${S['prov.source']}: [${page.source.name}](${page.source.url})`, '', ...page.notes.flatMap(n => [n, '']));
  return L.join('\n');
}

function renderJson(pages, S, locale) {
  const sources = [...new Map(pages.map(p => [p.source.url, p.source])).values()];
  return JSON.stringify({
    title: S['schema.name'], language: locale, sources, license: LICENSE,
    ...(locale === 'es' ? { notes: ['errors', 'repair', 'gaps'].map(k => S[`translation.${k}`]) } : {}),
    passages: pages.flatMap(page => page.blocks.flatMap(b => b.passages.map(x => ({
      id: x.id, label: x.label, text: x.text, url: x.url, citation: x.citation, source: page.source.url,
      ...(page.ratified ? { ratified: page.ratified } : {})
    }))))
  }, null, 2) + '\n';
}

// ── Build ──
// site: { [locale]: { S, pages } } with pages from listPages().
function buildProvisions(site, { esc, assets, faviconHash, siteUrl, injectStrings }) {
  const template = fs.readFileSync(path.join(ROOT, 'templates', 'provision.template.html'), 'utf8');
  for (const [locale, { S, pages }] of Object.entries(site)) {
    const other = Object.keys(site).find(l => l !== locale);
    pages.forEach((page, i) => {
      const twins = Object.fromEntries(Object.entries(site).map(([l, s]) => [l, s.pages[i]]));
      const parts = {
        TITLE: esc(page.title),
        DESCRIPTION: esc(page.description),
        HEAD: renderHead(page, twins, S, esc, siteUrl),
        CONTENT: renderBody(page, pages[i - 1], pages[i + 1], S, esc),
        SCRIPTS: `  <script defer src="../../${assets.theme}"></script>`,
        ALT: esc(twins[other].path)
      };
      const html = injectStrings(template
        .replace('lang="en"', `lang="${locale}"`)
        .replace('href="styles.css"', `href="../../${assets.css}"`)
        .replace('href="assets/favicon-we.svg"', `href="../../assets/favicon-we.svg?v=${faviconHash}"`), S)
        .replace(/[ ]*<!-- BUILD:(\w+) -->/g, (_, key) => parts[key]);
      const dir = path.join(ROOT, locale, page.slug);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'index.html'), html);
      fs.writeFileSync(`${dir}.md`, renderMarkdown(page, S));
    });
    fs.writeFileSync(path.join(ROOT, `constitution.${locale}.json`), renderJson(pages, S, locale));
    console.log(`  wrote ${pages.length} ${locale} provision pages, their .md copies and constitution.${locale}.json`);
  }
}

module.exports = { listPages, buildProvisions };
