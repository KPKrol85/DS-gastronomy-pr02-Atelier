# Atelier No.02 — Technical Improvements

**Analysis date:** 2026-12-20\
**Project type:** Static multi-page fine dining restaurant demonstration site built with HTML templates, modular CSS, vanilla JavaScript, and Node.js build tooling.\
**Analysis mode:** Evidence-based technical improvement review\
**Focus:** Project-wide technical implementation

## Improvement overview

The development server and production build compose page templates with common header and footer partials. Browser behavior runs through two JavaScript entries, and the menu uses JSON data with static HTML fallback cards. The proposals target responsibilities maintained in multiple places and one shared image handler owned by a page feature. The existing page, bundle, and offline contracts define the scope of each change.

## Proposed improvements

### IMP-TECH-01 — Share initialization across JavaScript entries

- **Affected area:** Full and reduced browser entry points.
- **Evidence:** `js/script.js:1-4`, `js/app/init.js:1-26`, `js/app/init.js:37-58`, `js/core.js:1-15`, `scripts/validate-dist.js:505-516`.
- **Current implementation:** Both entries initialize icons, miscellaneous behavior, navigation, reveal animations, and the theme toggle on `DOMContentLoaded`. The full entry also initializes connectivity notices between miscellaneous behavior and navigation, then dispatches page-specific features.
- **Proposed improvement:** Define the five shared initializers and their order in one module that both entries consume. Supply connectivity initialization from the full entry at its current position in the sequence.
- **Expected engineering value:** Maintainers can change shared startup in one place while keeping the reduced entry free of connectivity and page-specific modules.
- **Implementation scope:** Limit changes to startup wiring in `js/app/init.js`, `js/core.js`, and a shared initializer module. Preserve both entry paths, the `html.js` class timing, and page dispatch.
- **Acceptance criteria:** During `DOMContentLoaded` startup, each shared initializer runs once and in the existing order for its entry. The same four templates load the reduced entry, which still imports no full-entry-only feature modules. Connectivity notices and page-specific initialization still run on the full entry, and `build:js` emits both existing bundles.
- **Impact:** Medium
- **Effort:** Small

### IMP-TECH-02 — Define featured menu selection once

- **Affected area:** Homepage menu rendering and static fallback parity validation.
- **Evidence:** `js/features/menu.js:175-198`, `scripts/validate-dist.js:16-20`, `scripts/validate-dist.js:203-213`, `scripts/validate-dist.js:257-277`, `index.html:223`.
- **Current implementation:** The homepage renderer and the Node.js validator independently select the first item from each preferred category in a fixed order. Both use the first three dataset items when the preferred categories yield fewer than three matches.
- **Proposed improvement:** Use one pure selection function in the browser renderer and the validator.
- **Expected engineering value:** One implementation owns category order and fallback selection, so a change to the featured menu policy reaches both consumers together.
- **Implementation scope:** Share only the selection rule in a source module usable by the current browser bundle and supported Node.js runtime. Keep JSON fetching, card rendering, the static homepage cards, and parity assertions in their existing owners.
- **Acceptance criteria:** Both consumers call the same selector. The current dataset yields the same three cards in the same order, and a dataset missing a preferred category yields its first three items. A static card in the wrong position still fails source parity validation, and an unavailable data fetch leaves the static cards in place.
- **Impact:** Medium
- **Effort:** Small

### IMP-TECH-03 — Derive scrollspy targets from category links

- **Affected area:** Sticky category navigation on the menu and gallery pages.
- **Evidence:** `menu.html:630-642`, `gallery.html:136-140`, `js/features/menu.js:228-240`, `js/features/gallery.js:1-12`, `js/core/scrollspy.js:1-34`, `js/core/scrollspy.js:77-104`, `js/core/scrollspy.js:117-135`.
- **Current implementation:** Both page modules list section IDs in the same order as their HTML category links. Scrollspy already reads the links for hash handling, while the separate ID lists drive section observation and the scroll-offset fallback.
- **Proposed improvement:** Derive the ordered targets in `initScrollspy()` from the existing category links, resolving each fragment to its section.
- **Expected engineering value:** Category links own scrollspy membership and order. A section added and linked in a template needs no parallel ID entry in JavaScript.
- **Implementation scope:** Adjust target discovery in the shared scrollspy and remove the two `ids` arrays. Preserve fragment URLs, page-specific observer geometry, history behavior, and the menu filter's visibility refresh.
- **Acceptance criteria:** Scrollspy resolves the same six menu and four gallery targets in the same order from markup alone. Clicks, hash changes, and scrolling still update `is-active` and `aria-current="location"`. Both the observer and scroll-offset paths skip sections hidden by menu filters and consider them again after reset.
- **Impact:** Medium
- **Effort:** Small

### IMP-TECH-04 — Give shared image fallback behavior a dedicated module

- **Affected area:** Menu-card images and gallery thumbnails on the home, menu, and gallery pages.
- **Evidence:** `js/features/menu.js:1-24`, `js/features/menu.js:189-223`, `js/app/init.js:1-19`, `js/features/lightbox.js:158-167`.
- **Current implementation:** `menu.js` exports the placeholder setup for both menu-card images and gallery thumbnails. Startup calls it for existing markup, and menu rendering binds it again on newly rendered lists. The lightbox checks the thumbnail's `data-fallback-applied` flag before reusing it.
- **Proposed improvement:** Move the placeholder and its binding logic into a shared image fallback module, imported by startup and the menu renderer.
- **Expected engineering value:** Shared image handling has a clear owner, and gallery startup no longer obtains that behavior through the menu feature.
- **Implementation scope:** Move the existing logic and update its imports. Keep the image selectors, binding and applied flags, placeholder, and handling of full-size lightbox failures.
- **Acceptance criteria:** The shared module owns the placeholder and error binding. Initial and newly rendered target images receive one handler each and show the same placeholder on error. The lightbox still excludes placeholder thumbnails from full-size image recovery.
- **Impact:** Medium
- **Effort:** Small

### IMP-TECH-05 — Compose the early theme script from one partial

- **Affected area:** Inline theme initialization in the common page head.
- **Evidence:** `index.html:55-80`, `offline.html:19-44`, `scripts/build-config.js:19-27`, `scripts/build-config.js:103-155`, `scripts/build-dist.js:34-44`, `scripts/validate-dist.js:521-528`.
- **Current implementation:** All 11 page templates contain the same inline preload script. It sets `data-theme` using a stored `kp-theme` value, a valid preset, or the system preference, in that order. The existing HTML composer shares the header and footer, while source validation checks that each composed head contains the preload and deferred bootstrap.
- **Proposed improvement:** Use one inline theme partial at the existing script position in each page head, composed by the current development and build paths.
- **Expected engineering value:** Theme precedence and storage handling have one editable source across content, legal, and system pages.
- **Implementation scope:** Add one narrowly scoped head partial to the existing composer and replace the repeated blocks with markers. Preserve the header and footer checks, source-location mapping, deferred bootstrap, and page-specific metadata.
- **Acceptance criteria:** Each of the 11 composed pages contains exactly one identical inline preload at its existing position. Comparing composed HTML before and after the extraction yields the same output. Source QA still enforces the head contract, and existing stored, preset, and system theme choices resolve as before, including on the offline fallback.
- **Impact:** Medium
- **Effort:** Medium

## Selection summary

These five changes give responsibilities already shared across pages or tools explicit owners. They can be implemented independently, with some overlap in the startup and menu files. Changes that alter precached output use the existing release procedure in [`docs/settings.md`](docs/settings.md#qadistintegrity). The four small proposals and one medium proposal form a focused candidate backlog. Each has a bounded verification scope.

## Analysis limitations

Evidence line numbers refer to the repository at the analysis date and may differ from the current files.

The review used static source and configuration inspection, cross-checked against the changelog and archived plans, audits, and improvement reports. `npm run qa:source` passed for the current tree. Browser behavior, generated production output, and the deployed site were outside this verification.
