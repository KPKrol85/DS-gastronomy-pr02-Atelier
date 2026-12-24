# Atelier No.02 — Technical Improvements

**Analysis date:** 2026-12-20\
**Project type:** Static multi-page fine dining restaurant demonstration site built with HTML templates, modular CSS, vanilla JavaScript, and Node.js build tooling.\
**Analysis mode:** Evidence-based technical improvement review\
**Focus:** Project-wide technical implementation

## Improvement overview

The development server and production build compose page templates with common header and footer partials. Browser behavior runs through two JavaScript entries, and the menu uses JSON data with static HTML fallback cards. The proposals target responsibilities maintained in multiple places and one shared image handler owned by a page feature. The existing page, bundle, and offline contracts define the scope of each change.

## Proposed improvements

### IMP-TECH-01 — Share initialization across JavaScript entries

- **Status:** COMPLETED — implemented and verified.
- **Result:** `js/app/init-common.js` defines the five shared initializers and their order for both entries. The full entry passes the connectivity initializer, which runs between miscellaneous behavior and navigation, and then dispatches page features.
- **Verification:** ESLint, source QA, the production build and production integrity passed. In Chrome, all 11 pages matched the baseline in startup order, rendered DOM, theme, navigation and connectivity behavior, with each shared initializer running once during startup. The reduced bundle, used by the same four pages, contains no connectivity or page-specific modules.
- **Impact:** Medium
- **Effort:** Small

### IMP-TECH-02 — Define featured menu selection once

- **Status:** COMPLETED — implemented and verified.
- **Result:** `js/core/featured-menu.js` owns the featured menu policy as one pure function. The homepage renderer imports it, and `scripts/validate-dist.js` loads the same ES module through `require()` on the supported Node.js range, without a module configuration change.
- **Verification:** ESLint, source QA, the production build and production integrity passed, and the selector matched both replaced implementations on 19,531 generated datasets. In Chrome, development and production rendered the same three cards as the baseline, and failed data fetches left the static cards in place. Misplaced static cards still failed source parity with unchanged messages, and the reduced bundle is byte-identical to the baseline.
- **Impact:** Medium
- **Effort:** Small

### IMP-TECH-03 — Derive scrollspy targets from category links

- **Status:** COMPLETED — implemented and verified.
- **Result:** `initScrollspy()` resolves the category links into one ordered section collection, shared by the observer and the scroll-offset fallback, and the two `ids` arrays are removed. Empty, unresolved and repeated fragments add no targets, while hidden sections stay in the collection for filtering and reset.
- **Verification:** ESLint, source QA, the production build and production integrity passed. In Chrome, development and production matched the baseline on both pages at desktop and mobile widths, with and without IntersectionObserver, covering clicks, hash changes, scrolling, resizing, filters and reset. Fixtures confirmed that an added link and section need no JavaScript change, and the reduced bundle is byte-identical to the baseline.
- **Impact:** Medium
- **Effort:** Small

### IMP-TECH-04 — Give shared image fallback behavior a dedicated module

- **Status:** COMPLETED — implemented and verified.
- **Result:** `js/core/image-fallback.js` owns the placeholder, its application and the error binding, and exports only `initImageFallbacks()`. Startup and the menu renderer import it directly, so the gallery no longer obtains this behavior through the menu feature.
- **Verification:** ESLint, source QA, the production build and production integrity passed. In Chrome, development and production matched the baseline on the home, menu and gallery pages for static, rendered, responsive, lazy-loaded and early image failures, with one error handler per image after repeated initialization. The lightbox reused loaded thumbnails and rejected placeholders, and the reduced bundle is byte-identical to the baseline.
- **Impact:** Medium
- **Effort:** Small

### IMP-TECH-05 — Compose the early theme script from one partial

- **Status:** COMPLETED — implemented and verified.
- **Result:** `partials/theme-preload.html` is the only source of the early theme script, composed into all 11 page heads through the `<!-- partial:theme-preload -->` marker. Source QA requires one plain inline script per page, before the bootstrap and the stylesheet; `404.html` and `thank-you.html` keep their original stylesheet-first order as named exceptions.
- **Verification:** ESLint, source and production QA for integrity and HTML, and the production build passed. All 11 composed pages and the 557 production files are byte-identical to the baseline in CRLF and LF builds, and 40 negative fixtures were rejected with messages naming the file to correct. In Chrome, development and production resolved stored, preset and system themes as specified on all 11 pages, and nested 404 responses and the offline fallback kept the theme.
- **Impact:** Medium
- **Effort:** Medium

## Selection summary

These five changes give responsibilities already shared across pages or tools explicit owners. They can be implemented independently, with some overlap in the startup and menu files. Changes that alter precached output use the existing release procedure in [`docs/settings.md`](docs/settings.md#qadistintegrity). The four small proposals and one medium proposal form a focused candidate backlog. Each has a bounded verification scope.

## Analysis limitations

Evidence line numbers refer to the repository at the analysis date and may differ from the current files.

The review used static source and configuration inspection, cross-checked against the changelog and archived plans, audits, and improvement reports. `npm run qa:source` passed for the current tree. Browser behavior, generated production output, and the deployed site were outside this verification.
