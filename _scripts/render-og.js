/* One-off tool: draws the 70 link-preview images (1200×630) for the provision
   pages into assets/og/{en,es}/<slug>.png. Not run during deploy; commit the
   result. Needs Playwright on the module path (JTC_BROWSER defaults to msedge).
   Usage: node _scripts/render-og.js */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { chromium } = require('playwright');
const { listPages } = require('./provisions.js');

const ROOT = path.join(__dirname, '..');
const HOST = 'http://og.test';
const MAX_BYTES = 100 * 1000;
const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

function opening(text, max) {
  if (text.length <= max) return text;
  return text.slice(0, text.lastIndexOf(' ', max)).replace(/[\s,;:.—]+$/, '') + '…';
}

// Colors and fonts come from styles.css, so the images follow the Civic theme.
const html = (page, site, max) => `<!DOCTYPE html>
<html lang="${page.locale}" data-mode="light" data-theme="civic"><head><meta charset="utf-8"><link rel="stylesheet" href="/styles.css"><style>
  body { width: 1200px; height: 630px; box-sizing: border-box; padding: 72px 84px 60px; display: flex; flex-direction: column; font-family: var(--font-sans); border-top: 14px solid var(--accent); }
  h1 { margin: 0; font-size: 76px; line-height: 1.05; letter-spacing: -0.02em; font-weight: 600; }
  h2 { margin: 16px 0 0; font-size: 30px; line-height: 1.3; font-weight: 400; color: var(--ink-soft); }
  p { margin: 40px 0 0; font-family: var(--font-serif); font-size: 35px; line-height: 1.42; text-wrap: pretty; }
  footer { margin-top: auto; padding-top: 20px; font-size: 26px; font-weight: 600; }
</style></head><body><h1>${esc(page.label)}</h1>${page.subtitle ? `<h2>${esc(page.subtitle)}</h2>` : ''}
<p>${esc(opening(page.blocks[0].passages[0].text, max))}</p><footer>${esc(site)}</footer></body></html>`;

(async () => {
  const browser = await chromium.launch({ channel: process.env.JTC_BROWSER || 'msedge' });
  try {
    await Promise.all(['en', 'es'].map(async locale => {
      const S = require(`../data/strings.${locale}.js`);
      const ctx = { window: {} };
      vm.runInNewContext(fs.readFileSync(path.join(ROOT, `data/constitution${locale === 'es' ? '.es' : ''}.js`), 'utf8'), ctx);
      const pages = listPages(ctx.window.CONSTITUTION, S, locale, 'https://justtheconstitution.org/');
      const dir = path.join(ROOT, 'assets', 'og', locale);
      fs.mkdirSync(dir, { recursive: true });
      const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
      let current;
      await tab.route(HOST + '/**', route => {
        const { pathname } = new URL(route.request().url());
        return pathname === '/' ? route.fulfill({ contentType: 'text/html', body: current }) : route.fulfill({ path: path.join(ROOT, pathname) });
      });
      for (const page of pages) {
        // Trim the opening words until they clear the site name.
        for (let max = 170, spill = true; spill; max -= 15) {
          if (max < 60) throw new Error(`${locale}/${page.slug}: text does not fit`);
          current = html(page, 'justtheconstitution.org', max);
          await tab.goto(HOST + '/');
          await tab.evaluate(() => document.fonts.ready);
          spill = await tab.evaluate(() => {
            const box = s => document.querySelector(s).getBoundingClientRect();
            return box('footer').bottom > 575 || box('p').bottom > box('footer').top;
          });
        }
        if (await tab.locator('h1').textContent() !== page.label) throw new Error(`${locale}/${page.slug}: garbled text`);
        const image = await tab.screenshot();
        if (image.length >= MAX_BYTES) throw new Error(`${locale}/${page.slug}: ${image.length} bytes`);
        fs.writeFileSync(path.join(dir, `${page.slug}.png`), image);
      }
      console.log(`wrote ${pages.length} images to assets/og/${locale}/`);
    }));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
