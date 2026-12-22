# Architecture

Build pipeline, file layout, and deploy for justtheconstitution.org.
Referenced from `CLAUDE.md` and `AGENTS.md` (the same text for other coding agents;
a test keeps them in step). Read this before any build or file-structure work.

## Tech stack

- **No framework.** Plain HTML/CSS/vanilla-JS, assembled by `build.js` (custom
  Node.js script). Not Jekyll/Hugo/Next/etc.
- **`esbuild`** is the only npm dependency — JS/CSS minification.
- Output is static files, served as-is by a Cloudflare Worker.

## Source vs generated

### Source — edit these

| File / dir | What it is |
|---|---|
| `index.template.html` | Main page shell. Contains `<!-- BUILD:* -->` markers and `<!-- S:key -->` string placeholders. |
| `templates/*.template.html` | Subpage shells: `404`, `info`, `provision`. |
| `styles.css` | All CSS. Single file. |
| `*.js` (repo root) | JS modules — see map below. |
| `data/constitution.js` | English document text. Edit with care. |
| `data/constitution.es.js` | Spanish document text. |
| `data/strings.en.js`, `data/strings.es.js` | UI string tables that resolve `<!-- S:key -->`. |
| `build.js`, `_scripts/provisions.js` | The build. `provisions.js` writes the provision pages. |
| `_scripts/extract-fonts.js`, `_scripts/render-og.js` | One-off tools, run by hand. |
| `worker.js` | Cloudflare Worker entry — see below. Bundled by wrangler, untouched by `build.js`. |
| `_headers`, `_redirects`, `wrangler.jsonc`, `.assetsignore` | Cloudflare config. |
| `fonts/*.woff2`, `images/*`, `assets/*` | Static assets. |

### Generated — never hand-edit

`build.js` writes all of these. All are gitignored except `robots.txt`:

- `index.html` (a copy of `en/index.html`, the root fallback)
- `en/index.html`, `es/index.html`
- `en/info/index.html`, `es/info/index.html`
- `{en,es}/<provision>/index.html` and `{en,es}/<provision>.md` — 35 per language
- `constitution.en.json`, `constitution.es.json` — every passage, for machines
- `404.html`
- `reader.bundle.min.js` (every reader module, joined in load order),
  `theme.min.js` (subpages), `styles.min.css`
- `data/structure.en.min.js`, `data/structure.es.min.js` — document structure
  without the text. The text is in the page; `fillText()` in `reader.js` reads it
  back into `window.CONSTITUTION` at startup.
- `en/strings.min.js`, `es/strings.min.js` — runtime string tables
- `sitemap.xml`, `en/sitemap.xml`, `es/sitemap.xml`, `robots.txt`

When a task says "change X on the page," find X in `index.template.html` /
`styles.css` / a `*.js` module — never in `index.html` or `en/index.html`.

## Build

```
npm install      # one-time — installs esbuild
node build.js    # regenerates every output file (~200ms, idempotent)
```

Run `npm install` first. The build stops with an error if `esbuild` is missing.

The build bumps `?v=<hash>` cache-busting query strings on every asset
reference, and the hash reflects the *minified* file's content.

## Pre-commit hook

`.githooks/pre-commit` auto-runs `node build.js` before each commit. Enable
once per clone:

```
git config core.hooksPath .githooks
```

The hook only checks that the build succeeds. It stages nothing: generated files
are gitignored, and Cloudflare builds them on deploy. Do not force-add them.

Regression checks: `npm test` (build, output and contact tests) and
`npm run test:browser` (Playwright reader checks). `.github/workflows/test.yml`
runs both on every pull request and on pushes to `main`. The browser reader restores stable
passage IDs through guarded local storage; explicit links take precedence.
Locale runtime scripts use content-versioned URLs with conservative revalidation.
Sitemaps list 37 pages per locale (reader, info and 35 provision pages). Sitemaps and schema do not
stamp builds as content changes.

## Provision pages

The preamble, each article and each amendment has its own page, e.g.
`/en/amendment-14/` and `/es/enmienda-14/`. `_scripts/provisions.js` builds them
from `data/` and `templates/provision.template.html`, plus a Markdown copy beside
each page and one JSON file per language. It runs `citations.js` and `images.js`
in Node, so citations, links and scans match the reader's.

- **Links.** `urlFor()` in `citations.js` is the only place that builds a passage
  URL. Copied and shared links go to the provision page; signatures stay in the
  reader. Old reader links such as `/en/#am-14` still work. Slugs come from the
  `prov.slug_*` strings.
- **Language button.** Slugs differ, so each page names its match in
  `data-alt-href`; `theme.js` falls back to swapping `/en` and `/es`.
- **Search engines.** `_headers` sends `noindex` for `.md` and `.json`, so only the
  HTML page ranks.
- **Preview images.** A page uses `assets/og/{locale}/<slug>.png` if it exists,
  otherwise `og-image.png`. Redraw them with `node _scripts/render-og.js` after
  changing a name, the opening words or the Civic colors, then commit the files.
- `tests/provision-pages.cjs` compares every page, Markdown and JSON passage with
  the source data and follows every internal link.

## JS module map

`READER_MODULES` in `build.js` sets the load order and joins these into
`reader.bundle.min.js`; add a new reader module there. The reader page loads three
scripts: strings, data, bundle. Subpages load only `theme.js`, which is not in the
bundle. `app.js` is the orchestrator. By area:

| Module | Responsibility |
|---|---|
| `core.js` | Shared utilities. |
| `theme.js` | Theme + mode toggles (`data-theme`, `data-mode`). |
| `tweaks.js` | Settings ("tweaks") panel. |
| `progress.js` | Reading progress bar, chapter ticks, labels, saved reading position and the resume notice. |
| `nav.js` | Table of contents and the share popover. |
| `passage.js` | Touch screens: tap a paragraph for the copy / cite / link / share bar. |
| `aliases.js` | Maps names and numbers ("commerce clause", "14th amendment") to anchors for search. Neutral names only. |
| `search.js` | In-page search (`/`): "Go to" places from `aliases.js`, then text matches. Ctrl/Cmd+F stays with the browser. |
| `share.js` | Builds what each share target receives. |
| `reader.js` | Reader mode. |
| `images.js` | Parchment image pane and the scan list. Also run by the build. |
| `lang.js` | Locale switching. |
| `citations.js` | Citation engine, passage URLs, and `JTC.sources` (what each copy point cites). Also run by the build. |

## The Worker (`worker.js`)

The site is static assets, with one exception: `POST /api/contact`.

The contact form used to post straight to Web3Forms with the access key
visible in the page. Bots scraped the key and posted to Web3Forms directly,
bypassing the page and every client-side check (see `docs/pr-log.md`).
`worker.js` now sits in front: it verifies the form's Cloudflare Turnstile
token server-side, re-validates every field, and only then relays to
Web3Forms using a key held as a Worker secret. Everything else falls through
to `env.ASSETS.fetch()` — and `run_worker_first: ["/api/*"]` in
`wrangler.jsonc` means non-API routes never invoke the Worker at all.

**Rotate the Web3Forms key before setting it.** A Web3Forms access key is a
bearer credential with no origin binding: whoever holds it can post to
`api.web3forms.com` directly and set `subject`, `from_name`, `ccemail`, and
`redirect` — none of which the Worker can prevent, because the request never
reaches us. The key this site shipped in its HTML (and which still sits in git
history) is public forever. Moving a key into a Worker secret does **not**
invalidate it. Regenerate it in the Web3Forms dashboard first, then put the
*new* value in the secret; otherwise the Worker, the field validation, the
honeypot, and Turnstile are all decoration and the original attack path stays
wide open.

**Secrets** (Worker, set once — the Worker returns a 503 `not_configured`
until they exist):

```
npx wrangler secret put TURNSTILE_SECRET_KEY
npx wrangler secret put WEB3FORMS_ACCESS_KEY   # the NEW key, post-rotation
```

**Local dev:** `Copy-Item .dev.vars.example .dev.vars` — pre-filled with
Turnstile's always-pass test secret and a dummy Web3Forms key, so a local
submission uses no real mail key. Dummy Turnstile metadata may fail the strict
hostname/action checks, so use the mocked contact tests for repeatable development
validation. See [security-delivery-implementation.md](security-delivery-implementation.md)
for explicit local/preview configuration and the required production HTTPS rule.

⚠️ **`npx wrangler dev` does not work in this repo.** `assets.directory` is
the repo root, and wrangler writes its own bundle to `.wrangler/tmp/` — inside
that watched directory. Each write retriggers the watcher, so the server
reload-loops several times a second and never serves a request.
`--persist-to` and `--no-bundle` don't avoid it (the tmp bundle is written
either way). Deploys are unaffected — `wrangler deploy` doesn't watch.

To exercise the Worker locally, copy `worker.js` and a minimal config into a
scratch directory outside the repo and run `wrangler dev` there:

```jsonc
// <scratch>/wrangler.jsonc — plus a copy of worker.js and .dev.vars
{ "name": "jtc-worker-test", "main": "worker.js",
  "compatibility_date": "2026-04-29", "compatibility_flags": ["nodejs_compat"] }
```

`/api/contact` then behaves exactly as in production (there is no ASSETS
binding, so non-API paths throw — that path is a one-line passthrough). Keep
the scratch directory's path short: workerd fails to open its SQLite state
under very long Windows paths.

The Turnstile **sitekey** is public and lives in
`templates/info.template.html`. `build.js` warns if the placeholder is still
in place; unreplaced, the widget never renders and every submission is
rejected.

## Deploy

Cloudflare Workers Builds watches the repo. On push it runs `npm run build`
then `npx wrangler deploy`, uploading the repo root as static assets behind
the Worker — except paths listed in `.assetsignore` (build inputs,
`node_modules/`, `docs/`, `CLAUDE.md`, other repo docs). `wrangler.jsonc` has
`main: worker.js`, so script and assets deploy together.

- Non-`main` branches → preview URLs (posted as a PR check).
- Merge to `main` → production.

## Analytics

Cloudflare Web Analytics is switched on in the dashboard and injected at the
edge, so nothing in this repo loads it. The `cloudflareinsights.com` entries in
the CSP (`_headers`) must stay.

## Troubleshooting

**CSP violation on live site after deploy.** Open DevTools Console on the
live URL — the browser logs which resource was blocked. If it's legit (a new
third-party script you added intentionally), amend the
`Content-Security-Policy` line in `_headers`. If it's unexpected, figure out
what introduced the external request.

**Roll back CSP to Report-Only if things break.** In `_headers`, change the
`Content-Security-Policy:` header back to `Content-Security-Policy-Report-Only:`,
commit, push. Violations will be logged to the browser console instead of
blocking resources while you investigate.
