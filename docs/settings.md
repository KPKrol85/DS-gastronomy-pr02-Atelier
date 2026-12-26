# Atelier No.02 — operational and technical reference

## Document role and sources of definitions

This document describes the details of the public npm commands, dependencies, file ownership and the contracts between files, HTTP headers, CI and deployment. Executable definitions remain in [`package.json`](../package.json) and in the scripts and configuration files referenced below; the descriptions do not replace those files.

[`README.md`](../README.md) is a bilingual overview of the project, its architecture and basic instructions. Update details here, and in the README only the affected instructions, contracts and links, always in both languages.

## Requirements

Run commands from the repository root after `npm ci`. npm and Node.js in the `^22.23.5` range (from `22.23.5` up to, but excluding, `23.0.0`) are required; the range is declared in the `engines` field of [`package.json`](../package.json) and also used by CI. The range satisfies the `engines` requirements of every package in `package-lock.json` except the optional `@img/sharp-win32-ia32` (`^20.9.0`, 32-bit Windows only). The lower bound was set in December 2026 to the then-current security release of the Node.js 22 LTS line. Other Node.js release lines have not been verified. Verified environment: Node.js `22.23.5` and npm `10.9.9` on Windows x64.

## Dependencies

The project has development dependencies only. `npm ci` also runs the Puppeteer install script, which downloads Chrome for the pa11y audits into `~/.cache/puppeteer` (about 0.7 GB unpacked on Windows). If the installation skips scripts, download the browser with `npx puppeteer browsers install`.

`overrides` in `package.json` force releases with security fixes where the parent package does not allow them in its declared range:

| Override | Reason |
| --- | --- |
| `css-what` `^8.1.0` | Fixes are available only in 8.x; `cheerio-select`, `css-select` and `svgo` declare older release lines. |
| `dom-serializer` `^3.2.0` | `cheerio` declares `^2`, while the fixes for GHSA-w993-rw2g-cjqj and GHSA-q2fm-67v7-6h8w are available from 3.1.2. `npm audit` does not report them yet, so a clean result is not sufficient grounds for removing the entry. Full HTML protection also requires `htmlparser2` 12 (10.x is installed), but `cheerio` does not serialize anything in this project. |
| `domutils` `^4.1.2` | Fixes are available only from 4.1.0; `css-select`, `cheerio-select`, `cheerio` and `htmlparser2` declare `^3`. The 4.x line does not export `isTag`, so `cheerio` selectors do not work: the `pa11y-ci --sitemap` option, which the project does not use, fails with an error. The `urls` list in `.pa11yci`, linkinator and SVGO work unchanged. |
| `parse5` `^8.1.1` | The fix is available only in 8.x; `cheerio` declares `^7`. |
| `linkinator` → `glob` `^14.0.9` | `linkinator` declares `^13`, and `npm audit` reports every release in that range. |

Remove an entry once the parent package itself allows the fixed version and `npm audit` remains clean without the entry. Change dependencies through npm; after a change, run `npm ci`, `npm audit` and the full workflow. `npm ls` may mark `@img/sharp-wasm32`, `@emnapi/runtime` and `tslib` as `extraneous`: the WASM variant of the `sharp` 0.35 package does not restrict the platform, so npm also installs it on x64.

## Public workflow

`npm run dev` → `npm run qa` → `npm run build` → `npm run preview` → `npm run qa:dist`.

Dev and preview use port 5173; run them separately. Before `qa`, `qa:dist`, `qa:server` or `qa:dist:server`, stop any manually started server so that the QA runner has a free port and can start the correct server. The direct checks `qa:links`, `qa:links:external` and `qa:a11y` instead require dev or preview running at `http://127.0.0.1:5173`. Source QA does not generate production output, and dist QA does not rebuild the package; run `npm run build` before preview or a dist check.

For sources, the QA runner starts the same composing server as `npm run dev`; for dist, it starts a plain http-server. By default it checks links, then accessibility, and shuts the server down even after a failure. Examples of selecting a single check are provided under [`qa:server`](#qaserver) and [`qa:dist:server`](#qadistserver).

The descriptions below cover configured checks, not the results of running them. The project has no unit tests. The automated audit does not confirm full WCAG compliance, form delivery, PWA installability or the operation of the deployed website.

## package.json scripts

### `dev`

- command: `npm run dev`
- definition: [`scripts/dev-server.js`](../scripts/dev-server.js)
- what it does: Serves the repository sources on 127.0.0.1:5173 without caching and without a build. It composes every page (`/`, `/page.html`, `/page`) in memory from its template and the partials on each request; a nonexistent address returns the composed 404 page with status 404. A composition error produces a 500 response with text identifying the page. CSS, ES modules, the bootstrap, data and assets are served unchanged. It writes no files, does not watch for changes and does not minify; source changes are visible after a reload. A template opened directly from disk has no header, footer or early theme script. Service Worker registration through `js/bootstrap.js` is skipped on localhost, 127.0.0.1 and ::1.

### `build`

- command: `npm run build`
- definition: [`package.json`](../package.json); the stages are described below under `build:static`, `build:css`, `build:js` and `qa:dist:integrity`.
- what it does: First checks that the required files are present and composes all 11 pages from templates and partials; a failure at this stage leaves the previous dist in place. It then replaces dist with composed pages, runtime assets and hosting configuration, transforms HTML/SW references, builds the CSS and both JS entries, and checks completeness. It does not generate images or copy assets/img-src/. The checks and the handling of a mismatched precache hash are described under [`qa:dist:integrity`](#qadistintegrity).

### `preview`

- command: `npm run preview`
- definition: [`package.json`](../package.json)
- what it does: Serves only the existing dist on 127.0.0.1:5173 without caching. Build first; stop dev.

### `qa`

- command: `npm run qa`
- definition: [`package.json`](../package.json); the individual checks are described below.
- what it does: Validates sources: ESLint, the asset and partial contract, the HTML of composed pages, and links/fragments/CSS and accessibility on the composing dev server.

### `qa:dist`

- command: `npm run qa:dist`
- definition: [`package.json`](../package.json); the individual checks are described below.
- what it does: Validates the existing production output: completeness, HTML, and links/fragments/CSS and accessibility on preview. It does not build.

### `build:static`

- command: `npm run build:static`
- definition: [`scripts/build-dist.js`](../scripts/build-dist.js), [`scripts/build-config.js`](../scripts/build-config.js)
- what it does: Composes all pages from templates and partials before deleting dist; a composition error leaves the previous dist in place. It then replaces dist with static runtime files, composed HTML pages and a copy of the SW. It does not minify.

### `build:css`

- command: `npm run build:css`
- definition: [`package.json`](../package.json), [`postcss.config.js`](../postcss.config.js)
- what it does: PostCSS/postcss-import/cssnano processes css/style.css; output goes only to dist/css/style.min.css, without a source map.

### `build:js`

- command: `npm run build:js`
- definition: [`package.json`](../package.json)
- what it does: esbuild bundles and minifies both entries, js/script.js and js/core.js, for the es2018 target; output goes only to dist/js/script-v2.min.js and dist/js/core.min.js. The published names are explained in [Release over an installed worker](#release-over-an-installed-worker).

### `images:build`

- command: `npm run images:build`
- definition: [`scripts/images/build-images.js`](../scripts/images/build-images.js)
- what it does: A separate image generator, assets/img-src/ → assets/img-optimized/, that is not part of the build. It validates the sources, creates the complete set of files in a temporary directory, verifies it and only then replaces the entire output directory with it; the output remains tracked in Git.
- sources: `.jpg`, `.jpeg` and `.png` sources produce AVIF, WebP and a file in the source format, while `.svg` is copied. Files in other formats are skipped without a message. A `-WIDTHxHEIGHT` suffix in the source name (e.g. `about-640x480.jpg`) sets the output dimensions; an image with different dimensions is scaled and center-cropped. Without this suffix, the source dimensions are kept.
- responsive masters: A source listed in [`scripts/images/responsive-masters.js`](../scripts/images/responsive-masters.js) is published in several sizes instead of under its own name. Each declared size is built like a separate source with that suffix and the declared fallback format, so `hero/hero.png` produces `hero-720x540.avif`, `.webp` and `.jpg`. The registry holds the homepage hero and the 18 menu photographs; each menu photograph is published at 480×320, 720×480 and 960×640 px. Declare only sizes that keep the proportions of the master and do not exceed it.
- revisions: An optional `revision` is added to the published name, so `subpage-menu/starters/risotto.png` with the revision `v2` produces `risotto-v2-480x320.avif`. When a photograph is replaced under the same master name, raise its revision and update its references, because browsers may reuse the old file ([HTTP cache](#http-cache)).
- source validation: A missing `assets/img-src/`, no supported images, a corrupted file or sources with the same output (e.g. `a.jpg` and `a.png`, compared case-insensitively) stop the command before any image is created. The message lists all detected problems. A JPEG that the decoder reads with a warning is also rejected; re-save it in an image editor. An SVG must have valid XML syntax, UTF-8 encoding and a root `<svg>` element in the SVG namespace. It does not need dimensions or visible content, so symbol sprites are allowed.
- output verification: Before the replacement, the generator compares the file list with the plan, fully decodes every AVIF, WebP, JPEG and PNG, and compares each SVG with its source byte for byte. WebP has no checksum, so a data change that does not alter the file length may go undetected.
- failure behavior: An error returns a non-zero exit code and names the stage. `Source validation` and `Generation` do not change `assets/img-optimized/`. `Replacement` means that the directory could not be replaced, usually because another program has locked it; the previous images remain in place. `Recovery` requires the action described in the message. Ctrl+C finishes the current image, removes the temporary files and leaves the previous output in place.
- temporary files: `assets/.img-optimized.staging` (new output) and `.img-optimized.previous` (previous output during the replacement) are ignored by Git and removed on completion. After an abrupt process termination, run the command again: it restores a missing output directory from `.previous` and removes the leftovers. Do not delete `.previous` manually while `assets/img-optimized/` is missing.
- concurrent runs: A second run on the same copy of the repository fails with a `Startup` error. The lock is held by the operating system (a named pipe on Windows, an abstract socket on Linux) and released when the process ends, even if it is killed, so there is no lock file to delete. It does not protect against simultaneous runs from Windows and WSL, from different containers or from different computers on a shared drive. On other systems, the lock is a socket file in the temporary directory; after the process is killed, delete the file as instructed in the message.
- encoder: AVIF is generated with `quality: 45` and `tune: "ssim"` (sharp 0.35 uses `iq` by default). The tracked images were generated by sharp 0.33.5, except for the `og-img/`, `hero/` and `subpage-menu/` variants generated by sharp 0.35.6. Regeneration with sharp 0.35.6 on Windows x64, where the `subpage-menu/` variants were generated, changes only the bytes of 106 other files: the 97 AVIF files from the older version, and the AVIF and PNG files in `hero/` and `og-img/`, which Linux x64 reproduces. Restore the files that the change does not concern. A change of the precached `hero/hero-720x540.avif` requires a `CACHE_VERSION` bump and a new fingerprint.

### `lint`

- command: `npm run lint`
- definition: [`package.json`](../package.json), [`eslint.config.mjs`](../eslint.config.mjs)
- what it does: ESLint for `js/**/*.js`, the Service Worker `sw.js` and `scripts/**/*.js`; the flat config sets the appropriate globals and module type for browser, worker and Node.js code.

### `qa:source`

- command: `npm run qa:source`
- definition: [`scripts/validate-dist.js`](../scripts/validate-dist.js)
- what it does: Checks the sources and composed pages without starting a server; the first error stops the check. The scope covers the contracts below.
- pages: No generated `.min.css` and `.min.js` files in css/ and js/, valid partial markers without a manually pasted header, footer or theme script, the correct JS entry for the page, agreement of the `page--<name>` class with `data-page`, and the bootstrap and theme metadata in `<head>`.
- theme script: Every composed page contains the script from `partials/theme-preload.html` exactly once, in `<head>`, as a plain `<script>` without attributes, before `js/bootstrap.js` and before the CSS stylesheet. `404.html` and `thank-you.html` (`STYLESHEET_FIRST_PAGES`) load the stylesheet before the script; the theme is still set before first render, because the stylesheet blocks rendering. The marker must have the same indentation in every template, because the indentation is part of the content covered by the CSP hash.
- metadata: A non-empty title and description for every page; unique titles, descriptions, `og:title` values, breadcrumb names and canonical addresses; and agreement of `og:url` and the breadcrumb with the canonical address.
- SEO: The author, robots directive and set of JSON-LD types for every page (`PAGE_CONTRACTS`); the shared `WebSite` entity; `@id` references; agreement of the page node with the canonical address, title and description; agreement of `FAQPage` with the visible FAQ and of `Menu` with `data/menu.json`; a `sitemap.xml` equal to the list of indexed canonical addresses; and the sitemap address in `robots.txt`. The check does not validate the Schema.org vocabulary or eligibility for rich results.
- menu: Agreement of the static cards in `menu.html` and the featured cards in `index.html` with `data/menu.json` (selection, category, price, description, tag order, image files, alternative text), and the existence of a tag for every filter. `assets/docs/menu.pdf` is not checked, because the project dependencies do not read PDF text; after a menu change, manually compare its categories, names, prices, descriptions and tags with `data/menu.json`.
- accessibility coverage: Every page in `htmlPages` has exactly one baseline audit in `.pa11yci`: the address `http://127.0.0.1:5173/<file>`, or `/` alone for `index.html`, written as a string or as an object containing only `url`. An entry with a query parameter, a fragment, `actions` or another option is an additional scenario and does not replace the baseline audit. The check rejects missing pages, addresses outside `htmlPages` or on another server, duplicate addresses and malformed entries, and lists all problems at once. It is needed because pa11y-ci ignores the HTTP status: the address of a deleted page passes as an audit of the 404 page. It does not run audits, does not evaluate the `defaults` settings and does not detect the removal of an existing additional scenario.
- image provenance: Every AVIF, WebP, JPEG, PNG and SVG file in `assets/img-optimized/` must have a corresponding source in `assets/img-src/`. A responsive master covers only its declared sizes under its current revision. The check compares names, not content, and does not detect missing variants.
- any-address pages: `404.html` and `offline.html` are served at any requested address, so every local `href`, `src`, `srcset` and `action` on these composed pages, including in the shared header and footer, must start with `/`. A relative path stops the check and identifies the page and value. `#` fragments and full URLs are also allowed.
- social images: Pages with `socialImage: true` in `PAGE_CONTRACTS` (the eight content pages) declare every entry in `SOCIAL_IMAGE_METADATA` exactly once; system pages declare no `og:image*` or `twitter:image*`. `og:image` and `twitter:image` point to the same normalized, absolute address on the production domain and to an existing file in `assets/img-optimized/`, matched case-sensitively. Sharp decodes the file and compares its format, width and height with `og:image:type`, `og:image:width` and `og:image:height`. The supported formats are PNG, JPEG, WebP and GIF. The check does not use the network and does not evaluate the image content or its preview on social media platforms.
- CSP hashes: Compares the hashes in `script-src` from `_headers` with the inline scripts of all composed pages. It reports a missing hash with the expected value and the script location (template or partial and line; for the theme script once, as `partials/theme-preload.html`), and an unneeded hash as `obsolete`. The rules and limitations are described under [Content Security Policy](#content-security-policy).

### `qa:html`

- command: `npm run qa:html`
- definition: [`scripts/qa-html.js`](../scripts/qa-html.js), [`scripts/build-config.js`](../scripts/build-config.js), [`.htmlvalidate.json`](../.htmlvalidate.json)
- what it does: Validates the 11 composed source pages, as served by `npm run dev`, using html-validate with the .htmlvalidate.json configuration. Each message keeps the page and the line and column in the composed HTML, and additionally identifies the canonical file to edit and its original line (the page template or one of the partials: partials/header.html, partials/footer.html or partials/theme-preload.html). Source columns are not recalculated; the absence of a reliable mapping is reported explicitly while the composed-page diagnostics are retained.

### `qa:links`

- command: `npm run qa:links`
- definition: [`scripts/qa-links.js`](../scripts/qa-links.js)
- what it does: Checks all 11 pages, local links, assets, fragments, CSS imports and fonts. It skips external addresses, not production bundles. It requires dev or preview running on port 5173.

### `qa:links:external`

- command: `npm run qa:links:external`
- definition: [`scripts/qa-links.js`](../scripts/qa-links.js)
- what it does: Optionally also checks external links against a running server. linkinator marks a 999 response, used by LinkedIn among others to block automated clients, as skipped, so the absence of an error does not confirm that such an address works.

### `qa:a11y`

- command: `npm run qa:a11y`
- definition: [`package.json`](../package.json), [`.pa11yci`](../.pa11yci)
- what it does: pa11y-ci, WCAG2AA/htmlcs, 12 scenarios — all 11 pages after loading and `contact.html?a11y=form-errors`. The additional scenario moves focus through three empty fields and waits for `aria-invalid="true"` and non-empty error messages for each field. It requires dev or preview running on port 5173; it does not check form submission or all form states, e.g. the message shown after a submission attempt. [`qa:source`](#qasource) checks the completeness of the page list. Puppeteer provides the browser (see [Dependencies](#dependencies)).

### `qa:server`

- command: `npm run qa:server`
- definition: [`scripts/qa-server.js`](../scripts/qa-server.js)
- what it does: Manages the composing dev server (scripts/dev-server.js) on 127.0.0.1:5173. By default it runs the link check, then pa11y; it does not require a build.
- focused usage: `npm run qa:server -- --check=links` runs only the link check; `npm run qa:server -- --check=a11y` runs only the accessibility check. The selector may be given once, only in one of these forms; an invalid selection stops the command before the server starts. A selected check does not replace the full `npm run qa`.

### `qa:dist:integrity`

- command: `npm run qa:dist:integrity`
- definition: [`scripts/validate-dist.js`](../scripts/validate-dist.js), [`scripts/build-config.js`](../scripts/build-config.js), [`sw.js`](../sw.js)
- what it does: Checks 11 pages, assets, CSS, the manifest, menu images, the bootstrap, `sitemap.xml`, `robots.txt` and the SW precache; requires `THIRD-PARTY-NOTICES.md` and `assets/fonts/OFL-1.1.txt` to match the sources; compares every dist page with its composed template after the production transformation; rejects sources, markers and partials in dist. It also calculates a SHA-256 hash from the `FILES_TO_CACHE` entries and the files they reference in dist, normalizing the line endings of text files to LF, and compares it with `PRECACHE_FINGERPRINT` in `sw.js`. A mismatch stops the check and `npm run build`, and prints `CACHE_VERSION` and the stored and calculated hashes. For a release that changes the precache, bump `CACHE_VERSION`, store the calculated fingerprint and rerun the build; the check does not verify that the version has increased since the previous release. It first runs the full [`qa:source`](#qasource) check, and then repeats the social image and CSP hash rules on the pages, images and `_headers` from `dist/`; the messages then point to `dist/` files.

### `qa:dist:html`

- command: `npm run qa:dist:html`
- definition: [`package.json`](../package.json), [`.htmlvalidate.json`](../.htmlvalidate.json)
- what it does: Validates only the HTML in dist.

### `qa:dist:server`

- command: `npm run qa:dist:server`
- definition: [`scripts/qa-server.js`](../scripts/qa-server.js)
- what it does: Manages the preview server on 127.0.0.1:5173 for the existing `dist/`. By default it runs the link check, then pa11y. It requires a prior `npm run build`; it does not build the package itself.
- focused usage: `npm run qa:dist:server -- --check=links` runs only the link check; `npm run qa:dist:server -- --check=a11y` runs only the accessibility check. The selector works together with `--dist`, which this npm script sets, and follows the same rules as in `qa:server`. A selected check does not replace the full `npm run qa:dist`.

## File ownership

| Files | Status | Rule |
| --- | --- | --- |
| Templates `*.html`, `partials/`, `css/`, `js/`, `sw.js`, `data/menu.json` | sources | Edit directly. The header, footer and early theme script exist only in `partials/`; templates reference them with the markers `<!-- partial:header -->`, `<!-- partial:footer -->` and `<!-- partial:theme-preload -->`. |
| `scripts/build-config.js` | source | Registry of pages, partials, package files and production path mappings; contains `composeHtml()`. |
| `assets/img-src/` | sources | The only input of the image generator. Confirmed image origins are recorded in [`assets/img-src/IMAGE-PROVENANCE.md`](../assets/img-src/IMAGE-PROVENANCE.md). |
| `assets/img-optimized/` | generated, tracked | Regenerate with [`images:build`](#imagesbuild) and commit to Git together with the sources. |
| `assets/docs/menu.pdf`, `assets/icons/`, `assets/fonts/` | manually maintained | The repository contains no generator for them. The package includes the four variable WOFF2 fonts listed in `scripts/build-config.js`. |
| `THIRD-PARTY-NOTICES.md`, `assets/fonts/OFL-1.1.txt`, `assets/fonts/README.md` | manually maintained | License notices, the OFL 1.1 text and the [font provenance](../assets/fonts/README.md). The build publishes the first two (`licenseFiles` in `scripts/build-config.js`) in the package; if either is missing, the build stops. |
| `dist/` | generated, ignored | Recreated by [`build`](#build). Do not edit; do not create `.min.css` or `.min.js` files in the sources. |

The build composes pages and changes only asset references in the HTML and Service Worker copies; it copies `js/bootstrap.js` unchanged.

`js/features/icons.js` contains the paths of seven Font Awesome Free icons from `assets/icons/svg-icon/` and fills `<svg data-icon="...">` elements with them. Preserve the license notices in both places. The theme toggle in `partials/header.html` contains two inline Lucide icons; when replacing them, update their notice in `THIRD-PARTY-NOTICES.md`.

### Changes that span several files

| Change | Update |
| --- | --- |
| New, removed or renamed page | `htmlPages` in `scripts/build-config.js`; `PAGE_CONTRACTS` and, for the reduced JS entry, `REDUCED_ENTRY_PAGES` in `scripts/validate-dist.js`; `urls` in `.pa11yci`; `sitemap.xml` for an indexed page; navigation in `partials/`; if needed, `sw.js`, `manifest.webmanifest` and `_redirects`. [`qa:source`](#qasource) detects a page missing from `.pa11yci`. |
| Menu items | `data/menu.json`, the cards and `Menu` JSON-LD in `menu.html`, the featured cards in `index.html`, `assets/docs/menu.pdf` (PDF consistency is checked manually). |
| Homepage hero photograph | `assets/img-src/hero/hero.png` and its record in `assets/img-src/IMAGE-PROVENANCE.md`, the sizes in `scripts/images/responsive-masters.js`, the preload and `<picture>` in `index.html` with identical `srcset` and `sizes`, and the precached variant in `sw.js`. Give a replaced photograph new file names ([HTTP cache](#http-cache)). |
| Menu photographs | One PNG master per dish in `assets/img-src/subpage-menu/<category>/` and its record in `assets/img-src/IMAGE-PROVENANCE.md`, its entry and revision in `scripts/images/responsive-masters.js`, `image` in `data/menu.json` (`slug` is the published name without the size, including the revision; also `alt` and `figcaption`), the static card and the `MenuItem` image in `menu.html`, and the featured cards in `index.html`. The checks do not compare `figcaption` between these files. |
| Published script name | `productionAssets` in `scripts/build-config.js`, `build:js` in `package.json`, the `dist/js/` file list in `scripts/validate-dist.js`, and the package description in `README.md` ([when to change it](#release-over-an-installed-worker)). |
| FAQ | The visible content and `FAQPage` JSON-LD in `about.html`. |
| Early theme script | `partials/theme-preload.html`, the hash in `_headers` ([rules](#content-security-policy)) and the precached content; when changing the `kp-theme` key or the `data-theme` attribute, also `js/features/theme.js`, `js/bootstrap.js`, the styles and the script recognition (`htmlPartials`) in `scripts/build-config.js`. |
| Precached content | `CACHE_VERSION` and `PRECACHE_FINGERPRINT` in `sw.js` ([procedure](#qadistintegrity)). This also applies to the HTML of precached pages, partials, CSS, JS, menu data and the manifest. |
| Font files | `@font-face` in `css/base/typography.css`, preload in the templates, `assetEntries` in `scripts/build-config.js`, and the notices, license text and checksums in `THIRD-PARTY-NOTICES.md`, `assets/fonts/OFL-1.1.txt` and `assets/fonts/README.md`. |
| Production domain | Addresses in the HTML templates, `sitemap.xml`, `robots.txt`, `PRODUCTION_ORIGIN` in `scripts/validate-dist.js`, the hostname in `js/features/form.js`, `homepage` in `package.json` and the README. |

## HTTP headers and caching

The canonical source is [`_headers`](../_headers); the build copies the file to `dist/` unchanged. Netlify matches rules against the request address, including for redirects and 404 responses. It applies all matching rules, and when a header repeats, the last of them in the file wins. The `/*.html` pattern does not cover `/` or extensionless addresses, so the shared policy belongs under `/*`; place exceptions after it.

### Content Security Policy

The starting point is `default-src 'none'`; each allowed category has its own directive:

| Directive | Allowed source and reason |
| --- | --- |
| `script-src` | `'self'` and two SHA-256 hashes: the early theme script from `partials/theme-preload.html` (all pages) and the retry button in `offline.html`. |
| `style-src`, `font-src`, `manifest-src`, `worker-src` | `'self'`: the CSS stylesheet, local fonts, the manifest and the Service Worker. |
| `img-src` | `'self'` and `data:`: the lightbox icons in CSS and the fallback image for the menu and gallery. |
| `connect-src` | `'self'`: `data/menu.json` and Service Worker requests. |
| `frame-src` | `https://www.google.com`: the map on the contact page. |
| `form-action`, `frame-ancestors` | `'self'`: the native Netlify Forms POST and embedding only within the same domain, consistent with `X-Frame-Options`. |
| `object-src`, `base-uri` | `'none'`: the project does not use them. |

[`qa:source`](#qasource) and [`qa:dist:integrity`](#qadistintegrity), and therefore also `npm run build`, check that the hashes match the scripts. After changing an inline script, even only the indentation in the partial or the indentation of its marker in the templates, run `npm run qa:source`, review the script change, copy the hash from the `missing` message to `script-src` and remove the hash marked as `obsolete`. The check never changes `_headers`. The hashes apply to content with LF line endings; the browser normalizes CRLF, so Windows and CI builds have the same values.

The check requires exactly one `Content-Security-Policy` policy, under `/*`, with a `script-src` directive and without `script-src-elem`. Classic scripts, modules, import maps and speculation rules require a hash; scripts with `src`, empty scripts, commented-out scripts and data blocks are skipped.

JSON-LD blocks do not require a hash. Style changes through `element.style` are allowed, while `style` attributes, `<style>` elements and event handler attributes are blocked. A new external resource requires an explicit source in the appropriate directive; do not add `'unsafe-inline'` or `'unsafe-eval'`.

### Other headers

- `Content-Type: application/manifest+json` for `/manifest.webmanifest` replaces Netlify's default `application/octet-stream`. `dev`, `preview` and the QA servers send the correct type without this rule.
- `Strict-Transport-Security` has a one-year `max-age` without `includeSubDomains` and `preload`. Netlify adds these directives to its own default value for `netlify.app`; the project makes no such declarations for the domain.
- `Cross-Origin-Embedder-Policy` is not set: `require-corp` blocks the Google map, and the project does not require cross-origin isolation.
- `ETag` and `Vary` are left to Netlify. A shared, manually set `ETag` causes 304 responses even for changed files.

### HTTP cache

| Resources | `Cache-Control` |
| --- | --- |
| HTML (including `/` and extensionless addresses), Service Worker, manifest, CSS, JS, JSON, `robots.txt`, `sitemap.xml` | `no-cache` |
| `assets/`: images, fonts, icons, PDF | `public, max-age=86400` |

File names do not contain a content hash, so do not use `immutable`; a replaced file in `assets/` may reach the browser with a delay of up to one day. The same period applies to 404 responses under `/assets/`. Netlify invalidates its own CDN cache on every deployment.

The HTTP cache is independent of the Service Worker's Cache Storage, described under [`qa:dist:integrity`](#qadistintegrity). Changing `_headers` alone does not change the precache fingerprint, and responses previously stored in Cache Storage keep their former headers until a worker with a new `CACHE_VERSION` is installed. During installation, the worker fetches the precache past the browser's HTTP cache (`cache: "reload"`): a 304 response from Netlify does not contain `Content-Type`, so revalidation would preserve the former type. The worker stores other files from `assets/` on first use through the HTTP cache, so give a replaced asset a new name.

### Release over an installed worker

A returning visitor's first visit after a release still runs under the previous worker. Pages come from the network, but any path already in that worker's cache comes from the previous release; a query string or a `fetch()` cache option does not change this. Two rules keep the visit correct until the new worker takes over:

- script name: A page that must not run the previous release's script needs a new published name. Workers up to 1.34 hold `js/script.min.js`, which would overwrite the new menu cards with cached data, so the full entry is published as `js/script-v2.min.js`.
- menu data: `js/features/menu.js` replaces the static cards only when `data/menu.json` names the same image files as the page. Otherwise the page keeps its own cards, with search and filters working, and renders from the data again on the first visit with matching data.

A document opened before a release keeps its old references. Images it has not loaded yet show the placeholder if the release removed them, until the next navigation in that tab.

### Verification limitations

The CSP hash check is static: it compares files but does not run the policy in a browser. `dev`, `preview` and the QA servers do not interpret `_headers`, so the QA commands do not detect a resource, event handler attribute or style blocked by the CSP, or the headers actually sent by Netlify. After deployment, check the response headers (e.g. `curl -I`) for `/`, `/contact`, `/sw.js`, `/manifest.webmanifest` (`Content-Type: application/manifest+json`) and a file from `/assets/`, as well as the browser console on the contact page.

## CI and manual deployment

The [CI](../.github/workflows/ci.yml) workflow runs on pushes to `main`, on pull requests targeting `main` and through `workflow_dispatch`. It runs one job on `ubuntu-latest` with a 30-minute limit and the `contents: read` permission. A newer run cancels an earlier run in the group with the same workflow name, event and Git ref.

After the repository is checked out without persisting Git credentials, the `setup-node` action reads `engines.node` from [`package.json`](../package.json) and uses an npm cache based on `package-lock.json`. The job runs `npm ci`, `npm run qa`, `npm run build` and `npm run qa:dist` in order. The checks cover ESLint, source and package integrity, HTML, local links and a Pa11y audit for the sources and production output. A failure stops the subsequent steps. Publishing to Netlify is a separate process.

Before a manual deployment through Netlify CLI, run `npm run build` and publish only `dist/`, at the domain root. Source templates with partial markers are not a complete website. The package contains `_headers` and `_redirects`; the header policy and its maintenance are described in the [HTTP headers and caching](#http-headers-and-caching) section. Netlify Forms delivery depends on the hosting configuration and is not confirmed by local checks. The publication context is described in the [Deployment](../README.md#deployment) section.
