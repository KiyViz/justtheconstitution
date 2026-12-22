/* Run after node build.js. Uses an externally installed Playwright, no app dependency.
   NODE_PATH may point to the bundled runtime; JTC_BROWSER defaults to msedge. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const vm = require('node:vm');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  let file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
  if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  fs.readFile(file, (error, body) => {
    if (error) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' }); res.end(body);
  });
});
let browser, base;
const errors = [];
async function fresh(width = 1440, setup) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  if (setup) await setup(page);
  return page;
}
async function ready(page, url) {
  await page.goto(base + url);
  await page.waitForFunction(() => window.JTC?.readerReady);
  await page.waitForTimeout(400);
}
async function atPassage(page, id) {
  const state = await page.evaluate(id => ({
    hash: decodeURIComponent(location.hash),
    top: document.getElementById(id).getBoundingClientRect().top,
    offset: JTC.scrollOffset(),
  }), id);
  assert.equal(state.hash, '#' + id);
  assert.ok(Math.abs(state.top - state.offset) < 3, JSON.stringify(state));
}
// A phone: touch input, no hover, clipboard writes captured in window.copied.
async function phone(url, { share = false, reader = true } = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(share => {
    window.copied = []; window.shared = [];
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async text => { window.copied.push(text); } } });
    Object.defineProperty(navigator, 'share', { value: share ? async data => { window.shared.push(data); } : undefined });
  }, share);
  if (reader) await ready(page, url); else await page.goto(base + url);
  return page;
}
async function close(page) { await page.context().close(); }
// JTC_TEST=<regex> runs only the matching tests.
const only = new RegExp(process.env.JTC_TEST || '');
async function test(name, run) { if (!only.test(name)) return; await run(); console.log('PASS ' + name); }
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ channel: process.env.JTC_BROWSER || 'msedge', headless: true });

  for (const locale of ['en', 'es']) for (const width of [390, 1440]) {
    await test(`${locale} ${width}: fresh clause link, fonts/settings, language`, async () => {
      const page = await fresh(width, async page => {
        await page.addInitScript(() => localStorage.setItem('jtc:tweaks', JSON.stringify({ fontSize: 22, font: 'serif', pane: 'closed' })));
        await page.route('**/*.woff2*', async route => { await new Promise(resolve => setTimeout(resolve, 250)); await route.continue(); });
      });
      await ready(page, `/${locale}/#a1-s8-c3`);
      await atPassage(page, 'a1-s8-c3');
      assert.ok((await page.locator('#a1-s8-c3 .copy-btn').getAttribute('aria-label')).startsWith(locale === 'es' ? 'Copiar pasaje' : 'Copy passage'));
      assert.ok((await page.locator('#a1-s8-c3 .share-btn-passage').getAttribute('aria-label')).startsWith(locale === 'es' ? 'Compartir' : 'Share'));
      await page.evaluate(() => document.getElementById('lang-btn').click());
      await page.waitForURL(`**/${locale === 'en' ? 'es' : 'en'}/#a1-s8-c3`);
      await page.waitForFunction(() => JTC.readerReady);
      await page.waitForTimeout(400);
      await atPassage(page, 'a1-s8-c3');
      await close(page);
    });
  }
  for (const [locale, file] of [['en', 'constitution.js'], ['es', 'constitution.es.js']]) {
    await test(`${locale}: text rebuilt from the page equals the source data`, async () => {
      const ctx = { window: {} };
      vm.runInNewContext(fs.readFileSync(path.join(root, 'data', file), 'utf8'), ctx);
      const page = await fresh();
      await ready(page, `/${locale}/`);
      assert.deepEqual(await page.evaluate(() => window.CONSTITUTION), JSON.parse(JSON.stringify(ctx.window.CONSTITUTION)));
      await close(page);
    });
  }
  await test('local passage resume, changed locale/layout, deep-link priority, invalid resume', async () => {
    const page = await fresh();
    await ready(page, '/en/#a1-s8-c3');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('jtc:readingPosition')).id), 'a1-s8-c3');
    await page.setViewportSize({ width: 390, height: 850 });
    await ready(page, '/es/');
    await atPassage(page, 'a1-s8-c3');
    await ready(page, '/es/#am-14-s2');
    await atPassage(page, 'am-14-s2');
    await page.addInitScript(() => localStorage.setItem('jtc:readingPosition', JSON.stringify({ version: 1, id: 'no-such-passage' })));
    await ready(page, '/en/');
    assert.equal(await page.evaluate(() => scrollY), 0);
    await close(page);
  });
  for (const value of ['{broken', 'null', '[]', '42', '{"fontSize":"huge","reader":"bad","pane":false}']) {
    await test('malformed preferences ' + value, async () => {
      const page = await fresh(390, page => page.addInitScript(value => localStorage.setItem('jtc:tweaks', value), value));
      await ready(page, '/en/#a1-s8-c3');
      await atPassage(page, 'a1-s8-c3');
      assert.equal(await page.evaluate(() => JTC.getTweaks().fontSize), 17);
      await close(page);
    });
  }
  await test('storage denial: preferences, reset, progress, language and reading remain functional', async () => {
    const page = await fresh(390, page => page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } });
    }));
    await ready(page, '/en/#a1-s8-c3');
    await atPassage(page, 'a1-s8-c3');
    await page.evaluate(() => { JTC.setTweak('fontSize', 20); JTC.setTweak('mode', 'dark'); });
    assert.deepEqual(await page.evaluate(() => [JTC.getTweaks().fontSize, JTC.getTweaks().mode]), [20, 'dark']);
    await page.evaluate(() => JTC.resetTweaks());
    assert.equal(await page.evaluate(() => JTC.getTweaks().fontSize), 17);
    await page.evaluate(() => document.getElementById('lang-btn').click());
    await page.waitForURL('**/es/**');
    await close(page);
  });
  await test('panel focus entry, Tab, Escape, return, and mutual exclusion', async () => {
    const page = await fresh(390);
    await ready(page, '/en/');
    await page.locator('#tweaks-btn').click();
    assert.equal(await page.evaluate(() => document.getElementById('tweaks').contains(document.activeElement)), true);
    assert.equal(await page.locator('#tweaks').getAttribute('aria-modal'), null);
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.getElementById('tweaks').contains(document.activeElement)), true);
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'tweaks-btn');
    await page.locator('#menu-btn').click();
    assert.equal(await page.evaluate(() => document.activeElement.id), 'drawer-close');
    await page.keyboard.press('Shift+Tab');
    assert.equal(await page.evaluate(() => document.getElementById('toc-drawer').contains(document.activeElement)), true);
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'menu-btn');
    await page.locator('#search-btn').click();
    assert.equal(await page.evaluate(() => document.activeElement.id), 'search-input');
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'search-btn');
    // Phones reach page-level Share through Settings.
    await page.locator('#tweaks-btn').click();
    await page.locator('#tools-share-btn').click();
    assert.equal(await page.evaluate(() => document.getElementById('share-pop').contains(document.activeElement)), true);
    assert.equal(await page.locator('#share-pop').getAttribute('role'), 'region');
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'tweaks-btn');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator('#share-btn').click();
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'share-btn');
    await page.setViewportSize({ width: 390, height: 900 });
    await page.locator('#tweaks-btn').click();
    await page.evaluate(() => JTC.openSearch());
    assert.equal(await page.locator('#tweaks').evaluate(el => el.classList.contains('is-open')), false);
    await close(page);
  });
  await test('phrase search across drop cap/inline nodes; inert input; clearing preserves text and controls', async () => {
    const page = await fresh();
    await ready(page, '/en/');
    const original = await page.locator('#preamble').textContent();
    const buttons = await page.locator('#text-pane button').count();
    await page.locator('#search-btn').click();
    await page.locator('#search-input').fill('We the People of');
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#preamble mark.search-hit').allTextContents().then(parts => parts.join('')), 'We the People of');
    assert.match(await page.locator('#search-count').textContent(), /1 of 1/);
    await page.locator('#search-input').fill('<img src=x onerror=alert(1)>');
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#text-pane img[src="x"]').count(), 0);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#preamble').textContent(), original);
    assert.equal(await page.locator('#text-pane button').count(), buttons);
    // A queued search must not run after dismissal.
    await page.locator('#search-btn').click();
    await page.locator('#search-input').fill('Congress');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    assert.equal(await page.locator('mark.search-hit').count(), 0);
    await close(page);
  });
  await test('hidden mobile images defer until page chip; resize and pane reopening load current scan', async () => {
    const page = await fresh(390);
    const requests = [];
    page.on('request', req => { if (/\/images\/.*\.(webp|jpg)/.test(req.url())) requests.push(req.url()); });
    await ready(page, '/en/');
    assert.equal(requests.length, 0);
    await page.locator('#article-1 > .section-drop .page-chip').click();
    await page.waitForFunction(() => document.getElementById('lb-img').naturalWidth > 0);
    assert.equal(requests.length, 1);
    await page.keyboard.press('Escape');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForFunction(() => document.getElementById('page-img').dataset.pageKey === '1');
    await page.evaluate(() => { JTC.setTweak('pane', 'closed'); JTC.setCurrentPage(3); });
    const before = requests.length;
    await page.waitForTimeout(200);
    assert.equal(requests.length, before);
    await page.evaluate(() => JTC.setTweak('pane', 'open'));
    await page.waitForFunction(() => document.getElementById('page-img').src.includes('Pg3of4'));
    await close(page);
  });
  await test('failed scan has bounded fallback and no undefined URL', async () => {
    const page = await fresh(390);
    const requests = [];
    page.on('request', req => requests.push(req.url()));
    await page.route('**/images/**', route => route.abort());
    await ready(page, '/en/');
    await page.evaluate(() => { JTC.setCurrentPage('am-11'); JTC.openLightbox(); });
    await page.waitForFunction(() => document.getElementById('lb-img').hidden);
    assert.ok(!requests.some(url => url.endsWith('/undefined')));
    await close(page);
  });
  await test('late layout cannot undo newer navigation; overlapping smooth navigation preserves final target', async () => {
    const page = await fresh(1440, page => page.route('**/*.woff2*', async route => {
      await new Promise(resolve => setTimeout(resolve, 800)); await route.continue();
    }));
    await page.goto(base + '/en/#a1-s8-c3', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => JTC.scrollToId('am-14-s2'));
    await page.waitForFunction(() => JTC.readerReady);
    await page.waitForTimeout(400);
    await atPassage(page, 'am-14-s2');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.evaluate(() => JTC.scrollToId('preamble'));
    await page.waitForTimeout(300);
    await page.evaluate(() => JTC.scrollToId('a1-s8-c3'));
    await page.waitForTimeout(1800);
    await atPassage(page, 'a1-s8-c3');
    await close(page);
  });
  await test('height-only resize (phone address bar) does not snap mid-paragraph reading position', async () => {
    const context = await browser.newContext({ viewport: { width: 390, height: 788 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await ready(page, '/en/#a1-s8-c1');
    await atPassage(page, 'a1-s8-c1');
    await page.mouse.wheel(0, 40);
    await page.waitForTimeout(400);
    const before = await page.evaluate(() => ({ y: scrollY, current: JTC.currentPassage }));
    assert.equal(before.current, 'a1-s8-c1', JSON.stringify(before));
    for (const height of [844, 788]) {
      await page.setViewportSize({ width: 390, height });
      await page.waitForTimeout(300);
      const y = await page.evaluate(() => scrollY);
      assert.ok(Math.abs(y - before.y) < 2, `height ${height}: scrollY ${before.y} -> ${y}`);
    }
    await context.close();
  });
  await test('quota failure preserves in-memory preferences over stale stored settings', async () => {
    const page = await fresh(1440, page => page.addInitScript(() => {
      localStorage.setItem('jtc:tweaks', JSON.stringify({ fontSize: 15 }));
      Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };
      Storage.prototype.removeItem = () => { throw new DOMException('blocked', 'SecurityError'); };
    }));
    await ready(page, '/en/');
    await page.evaluate(() => JTC.setTweak('fontSize', 20));
    assert.equal(await page.evaluate(() => JTC.getTweaks().fontSize), 20);
    await page.evaluate(() => JTC.resetTweaks());
    assert.equal(await page.evaluate(() => JTC.getTweaks().fontSize), 17);
    await close(page);
  });
  await test('header: site name shown, nothing clipped, one tap switches language', async () => {
    for (const locale of ['en', 'es']) {
      const page = await fresh(1440);
      await ready(page, `/${locale}/`);
      for (const [width, name] of [[1440, 'justtheconstitution.org'], [1101, 'justtheconstitution.org'], [768, 'justtheconstitution.org'], [721, 'justtheconstitution.org'], [720, 'justtheconstitution'], [390, 'justtheconstitution'], [351, 'justtheconstitution'], [350, ''], [320, '']]) {
        await page.setViewportSize({ width, height: 900 });
        const state = await page.evaluate(() => {
          const row = document.querySelector('.site-header__row').getBoundingClientRect();
          const items = [...document.querySelectorAll('.site-header button, .site-header .wordmark')].filter(n => n.getClientRects().length)
            .map(n => { const r = n.getBoundingClientRect(); return { id: n.id || 'wordmark', left: r.left, right: r.right }; }).sort((a, b) => a.left - b.left);
          return {
            name: document.querySelector('.wordmark__text').getClientRects().length ? document.querySelector('.wordmark__text').innerText.trim() : '',
            fits: items.every(i => i.left >= 0 && i.right <= row.right) && items.every((i, n) => !n || i.left >= items[n - 1].right),
            overflow: document.documentElement.scrollWidth > innerWidth, items,
          };
        });
        assert.equal(state.name, name, `${locale} ${width}`);
        assert.ok(state.fits && !state.overflow, `${locale} ${width} ${JSON.stringify(state)}`);
      }
      await close(page);
    }
    for (const suffix of ['', 'info/']) {
      const page = await phone('/en/' + suffix, { reader: !suffix });
      const button = page.getByRole('button', { name: 'Español', exact: true });
      assert.equal(await button.locator('[lang="es"]').count(), 1);
      await button.tap();
      await page.waitForURL('**/es/' + suffix);
      assert.ok(await page.getByRole('button', { name: 'English', exact: true }).isVisible());
      await close(page);
    }
  });
  await test('leaving without reading: the page opens at the title, with no notice', async () => {
    const page = await fresh(390);
    await ready(page, '/en/');
    await page.goto('about:blank');
    await ready(page, '/en/');
    assert.deepEqual(await page.evaluate(() => [scrollY, location.hash, document.querySelectorAll('.resume-bar').length, localStorage.getItem('jtc:readingPosition')]), [0, '', 0, null]);
    await close(page);
  });
  await test('a jump from the very top lands on the passage and keeps its link', async () => {
    for (const width of [390, 768, 1440]) {
      const page = await fresh(width);
      await ready(page, '/en/');
      assert.ok(await page.evaluate(() => Math.abs(document.querySelector('.site-header').offsetHeight - document.querySelector('.progress').getBoundingClientRect().top) <= 1), 'progress bar meets the header');
      await page.evaluate(() => JTC.scrollToId('am-14-s1'));
      await page.waitForTimeout(500);
      await atPassage(page, 'am-14-s1');
      await close(page);
    }
  });
  await test('resume notice: named passage, start from the top, one-screen dismissal, never on a link', async () => {
    for (const [locale, notice, top] of [['en', 'Resumed at Article I, Section 8, ¶ 3', 'Start from the top'], ['es', 'Continúa en Artículo I, Sección 8, ¶ 3', 'Empezar desde el principio']]) {
      const page = await fresh(390);
      await ready(page, `/${locale}/#a1-s8-c3`);
      assert.equal(await page.locator('.resume-bar').count(), 0);
      await page.goto('about:blank');
      await ready(page, `/${locale}/`);
      await atPassage(page, 'a1-s8-c3');
      assert.equal(await page.locator('.resume-bar__text').textContent(), notice);
      await page.mouse.wheel(0, 300);
      await page.waitForTimeout(300);
      assert.equal(await page.locator('.resume-bar').count(), 1);
      await page.mouse.wheel(0, 900);
      await page.waitForTimeout(300);
      assert.equal(await page.locator('.resume-bar').count(), 0);
      await page.goto('about:blank');
      await ready(page, `/${locale}/`);
      await page.getByRole('button', { name: top }).click();
      await page.waitForTimeout(500);
      assert.deepEqual(await page.evaluate(() => [scrollY, location.hash, localStorage.getItem('jtc:readingPosition'), document.querySelectorAll('.resume-bar').length]), [0, '', null, 0]);
      await close(page);
    }
  });
  await test('passage bar: tap selects, each action gives the right text, citation and link', async () => {
    for (const [locale, id, cite] of [['en', 'a1-s8-c3', 'U.S. Const. art. I, § 8, cl. 3'], ['es', 'am-14-s2', null]]) {
      const page = await phone(`/${locale}/#${id}`);
      const passage = page.locator('#' + id);
      const text = await page.evaluate(id => JTC.passageOf(document.getElementById(id)).getText(), id);
      const link = `https://justtheconstitution.org/${locale}/${locale === 'en' ? 'article-1' : 'enmienda-14'}/#${id}`;
      await passage.tap({ position: { x: 20, y: 10 } });
      const shown = await page.locator('.passage-bar__cite').textContent();
      if (cite) assert.equal(shown, cite); else assert.ok(shown.includes('XIV'), shown);
      const names = locale === 'en' ? ['Copy text', 'Copy citation', 'Copy link', 'Share', 'Close'] : ['Copiar texto', 'Copiar cita', 'Copiar enlace', 'Compartir', 'Cerrar'];
      const bar = page.getByRole('region', { name: locale === 'en' ? 'Selected passage' : 'Pasaje seleccionado' });
      for (const name of names) {
        const box = await bar.getByRole('button', { name, exact: true }).boundingBox();
        assert.ok(box.width >= 44 && box.height >= 44, name + JSON.stringify(box));
      }
      const tap = name => bar.getByRole('button', { name, exact: true }).tap();
      const last = () => page.evaluate(() => window.copied.at(-1));
      await tap(names[0]); assert.equal(await last(), text);
      await tap(names[1]); // Plain in Settings falls back to Bluebook.
      assert.ok((await last()).startsWith(`"${text}" ${shown}`), await last());
      await page.evaluate(() => JTC.setTweak('copyMode', 'mla'));
      await tap(names[1]); assert.match(await last(), locale === 'en' ? /\(US Const\. art\. 1, sec\. 8, cl\. 3\)\.$/ : /\(.*14.*\)\.$/);
      await tap(names[2]); assert.equal(await last(), link);
      await tap(names[3]); // No native sheet here: the popover opens and the bar closes.
      assert.equal(await page.locator('#share-pop').isVisible(), true);
      assert.equal(await page.locator('.passage-bar').isVisible(), false);
      const rows = await page.locator('.share-row').evaluateAll(nodes => nodes.map(n => n.dataset.action));
      assert.deepEqual(rows, ['copy', 'email', 'x', 'reddit', 'native']);
      await page.locator('.share-row[data-action="copy"]').tap();
      assert.equal(await last(), link);
      await close(page);
    }
    const page = await phone('/en/#a1-s8-c3', { share: true });
    await page.locator('#a1-s8-c3').tap({ position: { x: 20, y: 10 } });
    await page.locator('.passage-bar').getByRole('button', { name: 'Share' }).tap();
    const shared = await page.evaluate(() => window.shared[0]);
    assert.equal(shared.url, 'https://justtheconstitution.org/en/article-1/#a1-s8-c3');
    assert.ok(shared.text.includes('regulate Commerce') && shared.text.includes('art. I, § 8, cl. 3'), shared.text);
    await close(page);
  });
  await test('passage bar: ways to close it, taps it ignores, and the last line stays clear', async () => {
    const page = await phone('/en/#a1-s8-c3');
    const bar = page.locator('.passage-bar');
    const passage = page.locator('#a1-s8-c3');
    const tap = () => passage.tap({ position: { x: 20, y: 10 } });
    await tap(); await tap();
    assert.equal(await bar.isVisible(), false);
    await tap(); await page.keyboard.press('Escape');
    assert.equal(await bar.isVisible(), false);
    await tap(); await bar.getByRole('button', { name: 'Close' }).tap();
    assert.equal(await bar.isVisible(), false);
    assert.equal(await page.locator('.is-selected').count(), 0);
    for (const button of ['#search-btn', '#menu-btn', '#tweaks-btn']) {
      await tap();
      assert.equal(await bar.isVisible(), true, button);
      await page.locator(button).tap();
      assert.equal(await bar.isVisible(), false, button);
      await page.keyboard.press('Escape');
    }
    // Selecting text is not a tap on the passage.
    await page.evaluate(() => {
      const p = document.getElementById('a1-s8-c3');
      getSelection().selectAllChildren(p);
      p.click();
    });
    assert.equal(await bar.isVisible(), false);
    await page.evaluate(() => getSelection().removeAllRanges());
    // The paragraph whose last line sits lowest on screen is lifted above the bar.
    const id = await page.evaluate(() => {
      const last = [...document.querySelectorAll('#text-pane p[id]')].filter(p => p.getBoundingClientRect().bottom < innerHeight).at(-1);
      scrollBy(0, last.getBoundingClientRect().bottom - innerHeight + 4);
      last.click();
      return last.id;
    });
    await page.waitForTimeout(300);
    const gap = await page.evaluate(id => document.querySelector('.passage-bar').getBoundingClientRect().top - document.getElementById(id).getBoundingClientRect().bottom, id);
    assert.ok(gap >= 8, 'gap ' + gap);
    // Paragraph icons are off screen but focusable, and appear on focus.
    const icon = page.locator('#a1-s8-c3 .copy-btn');
    assert.ok((await icon.boundingBox()).width <= 1);
    await page.keyboard.press('Tab');
    await icon.focus();
    assert.ok((await icon.boundingBox()).width > 10);
    const heading = await page.locator('#article-1 h2 .copy-btn').boundingBox();
    assert.ok(heading.width >= 44 && heading.height >= 44, JSON.stringify(heading));
    assert.equal(await page.locator('.passage-hint').isVisible(), true);
    await close(page);
    const desktop = await fresh();
    await ready(desktop, '/en/#a1-s8-c3');
    await desktop.locator('#a1-s8-c3').click();
    assert.equal(await desktop.locator('.passage-bar').isVisible(), false);
    assert.equal(await desktop.locator('.passage-hint').isVisible(), false);
    await close(desktop);
  });
  await test('parchment scan fits inside its frame; phone footer sits at the end of the page', async () => {
    for (const [width, height] of [[1440, 900], [1024, 768], [1920, 1080], [1280, 640]]) {
      const page = await fresh(width);
      await page.setViewportSize({ width, height });
      await ready(page, '/en/');
      await page.waitForFunction(() => { const i = document.getElementById('page-img'); return i.naturalWidth > 100 && i.complete && !i.closest('.is-loading'); });
      const box = await page.evaluate(() => {
        const f = document.getElementById('image-frame').getBoundingClientRect(), i = document.getElementById('page-img').getBoundingClientRect(), n = document.getElementById('page-img');
        const pane = document.getElementById('image-pane').getBoundingClientRect(), meta = document.querySelector('.image-pane__meta').getBoundingClientRect();
        return { inside: i.top >= f.top && i.bottom <= f.bottom && i.left >= f.left && i.right <= f.right && meta.bottom <= pane.bottom, ratio: (i.width / i.height) / (n.naturalWidth / n.naturalHeight), frame: [f.width, f.height], img: [i.width, i.height] };
      });
      assert.ok(box.inside, `${width}x${height} ${JSON.stringify(box)}`);
      console.log('  scan', width, height, box.img.map(Math.round).join('x'), 'in', box.frame.map(Math.round).join('x'));
      await close(page);
    }
    const page = await phone('/en/');
    assert.deepEqual(await page.evaluate(() => {
      const f = document.getElementById('site-footer'), r = f.getBoundingClientRect(), full = f.querySelector('.footer-full');
      return [getComputedStyle(f).position, Math.abs(r.bottom + scrollY - document.documentElement.scrollHeight) < 2, full.clientHeight === full.scrollHeight && full.clientHeight > 100];
    }), ['static', true, true]);
    await close(page);
  });
  await test('search places: names and numbers lead to the passage in both languages', async () => {
    const cases = { '14th amendment': 'am-14', 'amendment 14': 'am-14', 'article 2': 'article-2', 'free speech': 'am-1', 'right to bear arms': 'am-2', 'commerce clause': 'a1-s8-c3', 'electoral college': 'a2-s1-c2', 'women vote': 'am-19', 'birthright citizenship': 'am-14-s1', 'enmienda 14': 'am-14' };
    for (const locale of ['en', 'es']) {
      const page = await fresh(390);
      await ready(page, `/${locale}/`);
      for (const [query, id] of Object.entries(cases)) {
        await page.keyboard.press('/');
        await page.locator('#search-input').fill(query);
        await page.keyboard.press('Enter'); // before the debounce has run
        await page.waitForTimeout(250);
        await atPassage(page, id);
        assert.equal(await page.locator('#search-bar').isVisible(), false);
      }
      await close(page);
    }
  });
  await test('search places: typing does not scroll, keys, announcements, old spelling, no matches, inert input', async () => {
    const page = await fresh(1440);
    await ready(page, '/en/');
    const input = page.locator('#search-input'), rows = page.locator('[data-place]');
    const type = async text => { await input.fill(text); await page.waitForTimeout(500); };
    await page.keyboard.press('/');
    await type('due process');
    assert.equal(await page.evaluate(() => scrollY), 0);
    assert.deepEqual(await rows.evaluateAll(n => n.map(r => r.dataset.place)), ['am-5', 'am-14-s1']);
    const said = await page.locator('#search-status').textContent();
    assert.ok(said.startsWith('Go to: Amendment V; Amendment XIV, Section 1.') && said.includes('0 of 3'), said);
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown');
    assert.equal(await page.evaluate(() => document.activeElement.dataset.place), 'am-14-s1');
    await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowUp');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'search-input');
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    await atPassage(page, 'am-14-s1');
    await page.keyboard.press('/');
    await page.locator('#search-input').fill('due process'); await page.waitForTimeout(400);
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('Escape');
    assert.equal(await page.locator('#search-bar').isVisible(), false);
    await page.keyboard.press('/');
    // The start of a name only suggests: the text match is still found, clear of the list.
    await type('congress');
    assert.match(await page.locator('#search-count').textContent(), /^1 of /);
    assert.ok(await page.evaluate(() => document.querySelector('.search-hit--active').getBoundingClientRect().top >= document.getElementById('search-places').getBoundingClientRect().bottom));
    for (const [modern, old] of [['defense', 'defence'], ['labor', 'Labour'], ['choose', 'chuse'], ['choosing', 'chusing']]) {
      await type(modern);
      assert.ok((await page.locator('mark.search-hit').allTextContents()).some(t => t === old), modern);
    }
    await type('amendment 28');
    assert.equal(await rows.count(), 0);
    await type('<img src=x onerror=alert(1)>');
    assert.equal(await page.locator('#search-bar img').count(), 0);
    const help = page.getByRole('button', { name: 'No matches. Try the contents.' });
    await help.click();
    assert.equal(await page.locator('#toc-drawer').evaluate(d => d.classList.contains('is-open') && d.getClientRects().length > 0), true);
    await close(page);
  });
  await test('provision pages: language button, shared links, scans load late, nothing clipped', async () => {
    const page = await fresh(390);
    await page.goto(base + '/en/amendment-14/');
    await page.click('#lang-btn');
    await page.waitForURL('**/es/enmienda-14/');
    assert.equal(await page.evaluate(() => localStorage.getItem('jtc:lang')), 'es');
    await page.goto(base + '/es/articulo-1/#a1-s8-c3');
    await page.keyboard.press('Shift+L');
    await page.waitForURL('**/en/article-1/#a1-s8-c3');
    // Links made by the reader open the same passage on its own page.
    for (const [locale, id] of [['en', 'preamble'], ['en', 'a1-s8-c3'], ['es', 'a5-s1-c1'], ['es', 'am-1-s1'], ['en', 'am-14-s2']]) {
      await ready(page, `/${locale}/`);
      const [url, text] = await page.evaluate(([locale, id]) => {
        const el = document.getElementById(id);
        const { source, getText } = JTC.passageOf(el.matches('p') ? el : el.querySelector('p'));
        return [JTC.cite._urlFor(source, { locale, url: JTC.SITE_URL }), getText()];
      }, [locale, id]);
      await page.goto(base + url.replace('https://justtheconstitution.org', ''));
      const shown = await page.evaluate(() => {
        const el = location.hash ? document.getElementById(location.hash.slice(1)) : document.querySelector('.provision__text');
        return { text: el.textContent, top: el.getBoundingClientRect().top };
      });
      assert.ok(shown.text.includes(text), url);
      assert.ok(shown.top >= 0 && shown.top < 400, `${url} at ${shown.top}`);
    }
    const scans = [];
    page.on('request', r => { if (/\/images\//.test(r.url())) scans.push(r.url()); });
    for (const width of [320, 390, 768, 1024, 1440]) for (const url of ['/en/article-1/', '/es/enmienda-14/', '/es/preambulo/']) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(base + url);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${url} at ${width}`);
      if (url === '/en/article-1/') assert.deepEqual(scans.splice(0), [], 'scans wait until they are near');
      scans.length = 0;
    }
    await ready(page, '/en/');
    await page.click('#am-14 .amendment__num');
    await page.waitForURL('**/en/amendment-14/');
    await page.click('.provision__full a');
    await page.waitForURL('**/en/#am-14');
    await close(page);
  });
  await test('EN/ES source text remains readable without JavaScript', async () => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    for (const locale of ['en', 'es']) {
      await page.goto(base + '/' + locale + '/#a1-s8-c3');
      assert.ok((await page.locator('#a1-s8-c3').textContent()).length > 50);
    }
    await context.close();
  });
  assert.deepEqual(errors, [], 'uncaught browser errors');
})().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  if (browser) await browser.close();
  server.close();
});
