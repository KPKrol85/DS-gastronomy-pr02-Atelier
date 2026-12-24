# Atelier No.02 — Design Improvements

**Analysis date:** 2026-12-24
**Project type:** Static multi-page demonstration website for a fictional fine dining restaurant (HTML, modular CSS, vanilla JavaScript)
**Status:** Proposed — awaiting owner review; no implementation authorized
**Analysis mode:** Evidence-based creative design review
**Focus:** Project-wide design

## 1. Methodology and evidence

**Direct visual inspection occurred.** Pages were rendered from the local development server in headless Chrome and reviewed as full-page captures.

- **Documentation:** `AGENTS.md`, `docs/CHANGELOG.md`, `assets/fonts/README.md`, and the relevant parts of `README.md`, `docs/settings.md`, `LICENSE.md` and `THIRD-PARTY-NOTICES.md`.
- **Archives:** the UI and UX reports in full; the finding and task titles of the TECH, QUALITY and WORKFLOW reports, both audits and both plans, with a search for design-related entries. No active `PLAN.md` exists, so no approved plan work overlaps this report.
- **Source:** design tokens, typography, layout, component and page stylesheets; `index.html`, `about.html`, `menu.html`, `gallery.html`, `contact.html`; shared partials; `data/menu.json`; the menu renderer and the menu parity checks.
- **Brand artifacts:** the Open Graph artwork, recorded in the changelog as approved, and the downloadable `assets/docs/menu.pdf`.
- **Photography:** all 18 menu images, all 18 gallery images and all 7 About page people images.

Evidence labels: **Source** (current files), **Runtime** (measured in the rendered page), **Visual** (seen in a capture or asset), **Historical** (archives and changelog) and **Design judgment** (professional interpretation, not a defect). Section 9 lists what was not checked.

## 2. Executive design assessment

Atelier No.02 has a sound base: a warm cream and burgundy palette, a well-chosen Playfair Display and Montserrat pairing, a disciplined token system and consistent components. It reads as a tidy, credible restaurant website.

Its principal limitation is that it does not yet read as *this* restaurant. Almost all content uses one form, a white rounded card with a soft shadow in an equal three-column grid under a centered heading. The opening photograph shows an awning lettered "restaurant", a more generic name than the one beside it.

The project already owns a stronger identity than its pages show. The menu PDF is a composed carte with gold rules, left-aligned courses, leader lines and a price column. The Open Graph artwork sets "Atelier No.02" at display scale beside one dominant plate. The website is the least distinctive of the three surfaces.

**Recommended direction:** bring the website up to the level of its own printed card. Typography, rules and numbering carry the identity, and fewer, better-matched photographs act as plates.

## 3. Current design identity

### Strengths to preserve

- The cream, ink and burgundy palette, and the Playfair Display and Montserrat pairing with full Polish glyph coverage.
- The centralized token architecture in `css/base/tokens.css`.
- The restrained tone of the interface: no autoplay, no decorative motion libraries, and reveals that respect reduced motion.
- The strongest photographs: the plated wood slices with vapor (`about/about`), the hands finishing plates (`dish-01`) and the low-lit dining room (`interior-03`).
- Honest demonstration messaging in the footer, contact page and FAQ.

### Brand and first impression

- **Visual:** the hero gives the logo mark, the title and a photograph similar weight. The mark repeats the one in the header directly above it.
- **Visual:** "No.02" is the only distinctive part of the name, yet it is very small in the header and footer logos and is not used as a motif anywhere on the pages.
- **Design judgment:** without its logo, the site would be hard to tell apart from a generic restaurant template.

### Typography and editorial hierarchy

- **Runtime:** at 1440 px the homepage `h1` is 36 px and every section title is 32 px. The largest step in the scale, `--fs-4xl`, is defined but unused (**Source**).
- **Visual:** headings and leads are centered on nearly every section, while the content below them is left-aligned.
- **Design judgment:** the typefaces have display character, but the scale never lets them show it.

### Composition and rhythm

- **Runtime:** the About page contains 33 `.card` elements in 8 of its 10 sections. The six menu sections measure 796–824 px each at 1440 px, and the four gallery sections measure 600 px each.
- **Visual:** history, team, philosophy, suppliers, awards and FAQ share one card form, so different kinds of content look interchangeable.

### Color and material language

- **Runtime:** card and page surfaces differ by a contrast ratio of only 1.10 in light and 1.07 in dark, so separation depends on shadow and radius.
- **Source:** gold is a named brand color but appears only in quote borders, FAQ hairlines, background gradients, notices and the dark theme toggle.
- **Visual:** in dark mode the burgundy accent becomes pale rose, including primary button fills, and the hero gradient takes on an olive cast.

### Imagery and visual storytelling

- **Visual:** interiors show several unrelated venues, including a formal hall with chandeliers, a glass conservatory and a street café. The *Dania* gallery includes a table of burgers and beer and a sushi buffet.
- **Visual:** the brand mark is part of the bitmap in the lower right corner of most photographs, so it repeats across the menu grid.

### Motion

- **Source:** one reveal, a 16 px translate and fade with an 80 ms stagger, is applied broadly across the main pages.
- **Design judgment:** motion is restrained and safe. It needs no separate proposal; new compositions should reuse it more selectively.

### Responsive art direction

- **Runtime:** at 375 px the menu page is 13,728 px tall, and its first dish starts at 1,116 px.
- **Runtime:** at 768 px every menu section places three cards in a two-column grid, leaving a half-empty second row.
- **Design judgment:** small screens receive the desktop composition stacked, not a composition of their own.

### Closing composition and supporting pages

- **Visual:** the homepage ends with four equal quote cards, a contact card and a footer that repeats the same phone number and e-mail address.
- **Visual:** legal and system pages share the palette, header, footer and opener. Their quiet treatment suits their role.

## 4. Design prerequisites

These are confirmed defects or missing decisions, not design proposals. They need separate follow-up before the dependent work is judged.

| Prerequisite | Evidence | Follow-up boundary |
| --- | --- | --- |
| The chef feature on the About page never uses its two-column layout. | Source: `.chef-card` declares a grid (`css/pages/about.css:84`, `:308`), but `.page .card` (`css/components/cards.css:12`) has higher specificity. Runtime: computed `display: flex` in a column at 768, 1024 and 1440 px. | Layout correction. Blocks a fair review of the chef feature in IMP-DESIGN-06. |
| Several photographs contradict their alternative text or dish description. | Visual and Source: the chef feature's alt text describes a chef tasting sauce, but the image shows four people with raised fists; Nadia Górska's describes plating a dessert, but the image shows a person at a laptop; the burrata image shows no visible burrata; the amuse-bouche text promises a trio, but the image shows dumplings in tomato sauce. | Content and accessibility correction. Must be settled with the image selection in IMP-DESIGN-04. |
| Photograph origin and usage rights are not recorded. | Source: `LICENSE.md` treats photographs as third-party material; no reviewed document records their source or license. Fonts have a provenance record, photographs do not. | Owner confirmation before any photograph gains prominence or is replaced. |
| The best existing hero candidate lacks resolution. | Source: the largest `assets/img-src/about/` file is 960×720; the current hero source is 1200×960. | A larger original or a new asset is needed for a dominant hero in IMP-DESIGN-03. |

## 5. Creative design directions

| Dimension | A. Numerowana Karta (The Numbered Carte) | B. Przy Wydawce (At the Pass) | C. Nakryty Stół (The Laid Table) |
| --- | --- | --- | --- |
| Philosophy | The site is the restaurant's printed card: ordered, numbered and exact. | The site is the kitchen side of the pass: process, hands and heat. | The site is the table before guests sit down: ceremony and warmth. |
| Typography | Leads the design; display serif, aligned prices, numbers as a signature. | Supports images; short captions, compact headings. | Soft and formal; centered lockups with generous spacing. |
| Color / material | Paper, ink, burgundy, gold hairlines; almost no elevation. | Dark steel and charcoal with one warm accent. | Linen, candlelight and layered neutral tones. |
| Composition | Asymmetric columns, lists and one plate per chapter. | Full-width photographic sequences. | Symmetrical, centered scenes. |
| Imagery | Few, large, consistent plates. | Many process photographs from one kitchen. | Styled tables and complete place settings. |
| Motion | Minimal; rules and plates settle once. | Slow image transitions. | Gentle fades. |
| Mobile | Dense, readable card with occasional plates. | Tall images with overlaid copy. | Stacked scenes with long scrolling. |
| Advantages | Already present in the PDF; distinctive through the name; works with few images. | Strong atmosphere and human presence. | Closest to the Open Graph photograph. |
| Trade-offs | Demands typographic precision; less immediately sensory. | Depends on a large, consistent photo set; dark by default. | Close to common fine dining imagery; keeps the centered layout. |
| Technical implications | Mostly CSS and template structure on the current stack. | Heavy image work, larger payload and more contrast checks over images. | New styled photography and moderate CSS work. |

## 6. Recommended direction

**Direction A — Numerowana Karta.**

- **Fit:** it develops what the project already owns. The menu PDF demonstrates the system, and the Open Graph artwork confirms the lockup, the gold rules and the single dominant plate.
- **Distinctiveness:** "No.02" becomes a signature that other restaurants could not reuse.
- **Limitations addressed:** repeated cards, flat hierarchy, underused gold and inconsistent photography.
- **Viability:** B and C both depend on large, coherent photo sets that the project does not have. A can start with typography and material alone.
- **Strengths preserved:** palette, typefaces, tokens, both themes, page inventory and all interactions.
- **Intentional boundaries:** no new typeface, framework, animation library, route or feature. Numbers appear only where order is real: courses, dates and plates. Homepage sections are not numbered.

Guiding hierarchy:

```text
name and number → one plate → ordered content → one clear action
```

## 7. Prioritized design improvements

Priorities express design value and dependency, not defect severity. Proposals do not authorize implementation. Acceptance criteria describe future verification.

### IMP-DESIGN-01 — Give the typography the authority of a printed carte

- **Status:** Proposed
- **Priority:** P1
- **Affected area:** Display and section headings, page openers, leads, labels, numerals and pull quotes across all pages.
- **Evidence:** Source: `--fs-4xl` is unused; `.section__header` and `.section__lead` center all section intros (`css/base/typography.css:202`, `:215`); `.chef-card__quote` requests italic, but no italic face is declared. Runtime: homepage `h1` 36 px against 32 px section titles at 1440 px; Playfair Display renders old-style figures by default, and the packaged file also contains lining figures. Historical: IMP-UI-01 separated the two heading sizes by one step.
- **Current state:** Headings differ little in size, are mostly centered and carry no distinct roles. In the hero title, the old-style zero in "No.02" resembles a lowercase "o". The chef quote is a browser-slanted Montserrat.
- **Design judgment:** The type pairing is right, but it is used at one volume. Centering everything removes the strong left edge that makes a menu feel composed.
- **Proposed improvement:** Define a small set of typographic roles: display name, chapter heading, item heading, label, price and quote. Give the name and chapter headings clear scale contrast, set a consistent left edge for content sections and decide deliberately where lining and old-style figures belong.
- **Expected value:** A recognizable editorial voice on every page, including pages without photography.
- **Implementation scope:** Typography tokens, shared heading, lead and label rules, and the `.page-hero` opener. Existing font files, heading levels, heading text and anchors stay unchanged. Legal pages inherit the roles without a new layout.
- **Dependencies:** None.
- **Acceptance criteria:** The page title is clearly dominant over section headings at 375, 768 and 1440 px. "No.02" reads unambiguously as a number in the hero and page openers. Every quote uses a real loaded font style. Polish diacritics render correctly, and headings neither overflow nor clip at 200% zoom.
- **Impact:** High
- **Effort:** Medium

### IMP-DESIGN-02 — Replace the universal card with a paper, rule and ink material language

- **Status:** Proposed
- **Priority:** P1
- **Affected area:** Shared surfaces, borders, shadows, radii, accents and primary controls in both themes.
- **Evidence:** Source: `.page .card` combines background, border, 12 px radius and `--shadow` (`css/components/cards.css:12`); primary buttons add a gloss gradient (`css/components/buttons.css`); dark theme sets `--burgundy` to `#f0b3c0`. Runtime: surface contrast 1.10 light and 1.07 dark; gold on cream 2.16:1 and gold on dark 9.80:1. Visual: gold rules structure the PDF and the Open Graph artwork but are almost absent from the pages.
- **Current state:** Text, controls, photographs and forms share one raised treatment. In dark mode one token serves as text accent and button fill, so primary actions become pink.
- **Design judgment:** When everything is elevated, nothing is. The dark theme works, but it reads as a recolor, not an evening edition of the same card.
- **Proposed improvement:** Define three material roles: paper for content, separated by space and hairlines; plate for photographs; and raised for controls and overlays only. Make gold the rule and ornament color. Give the dark theme its own burgundy fill and a neutral, warm hero ground.
- **Expected value:** Clearer distinction between reading, looking and acting, and a stronger link to the printed menu.
- **Implementation scope:** Tokens and shared component styles, deliverable as separate light and dark slices. The theme toggle, storage key, theme-color metadata, focus indicators and form states keep their behavior.
- **Dependencies:** None. Best reviewed together with IMP-DESIGN-01.
- **Acceptance criteria:** Informational text blocks no longer rely on shadow for separation. Shadow remains only on controls, overlays and persistent interface. Gold is never the sole carrier of text or state in the light theme. Primary actions read as burgundy in both themes. Contrast of text, controls and focus is measured in both themes before approval.
- **Impact:** High
- **Effort:** Medium

### IMP-DESIGN-03 — Rebuild the homepage hero around one plate and the name

- **Status:** Proposed
- **Priority:** P1
- **Affected area:** Homepage hero (`index.html`, `css/pages/home.css`) and its image assets.
- **Evidence:** Source: `.hero__inner` uses equal columns from 760 px. Runtime: at 1440 px the text column and the image are both 520 px wide; at 375 px the image starts at 595 px in an 812 px viewport. Visual: the photograph shows an awning lettered "restaurant", with heaters and a blurred crowd; the logo mark repeats the header mark.
- **Current state:** Mark, title, subtitle, two actions and a framed photograph sit side by side on a yellow-to-rose gradient.
- **Design judgment:** The photograph describes a street terrace, not a fine dining atelier, and its lettering competes with the name. No element is dominant.
- **Proposed improvement:** Compose the hero as the cover of the carte: the name and number at display scale, "Fine Dining" as a subordinate line, one close, low-lit photograph of a plate or working hands as the visual anchor, and one primary action. Remove the repeated mark.
- **Expected value:** An immediate, specific first impression that matches the shared social image.
- **Implementation scope:** Possible slices: lockup and hierarchy, asymmetric desktop composition, separate mobile crop and order. The single `h1`, `#hero` anchor, link destinations and DOM reading order are preserved. The hero preload in `index.html` and the precached variant in `sw.js` must follow any image change.
- **Dependencies:** IMP-DESIGN-01, IMP-DESIGN-02 and an approved hero asset of sufficient resolution (section 4).
- **Acceptance criteria:** The hero has one dominant visual anchor at 375, 768, 1440 and 1920 px. The photograph contains no competing lettering, and its subject stays intact in every crop. The title and primary action are visible without scrolling at 375×812 and 1440×900. Copy stays readable in both themes and at 200% zoom. Final balance is approved with the final asset only.
- **Impact:** High
- **Effort:** Large

### IMP-DESIGN-04 — Establish one photographic point of view

- **Status:** Proposed
- **Priority:** P1
- **Affected area:** Hero, menu, gallery, team and chef photography, and the image sources in `assets/img-src/`.
- **Evidence:** Visual: menu photographs alternate between rustic wood, slate, white boards, a blue bowl and a purple background; gallery images include burgers with beer, a sushi buffet and drinks on a turquoise cloth; team portraits mix kitchens, a wine cellar, a casual diner and a chef at a laptop. The modern dining room appears both on the homepage and as the first gallery interior. The brand mark is embedded in most photographs.
- **Current state:** Individual images are sharp and appetizing, but they show different venues, cuisines, lighting and service levels.
- **Design judgment:** Photography is the largest gap between the copy and the experience. A smaller coherent set would say more than the current volume.
- **Proposed improvement:** Write and apply a photographic brief: directional warm light, dark or neutral grounds, a restrained prop palette, one dining room, close views of plates and hands, and portraits in a shared setting. Match each image to the dish or person it represents, and remove the embedded mark.
- **Expected value:** A believable single place, and images that can carry the hero, menu plates and gallery.
- **Implementation scope:** Possible slices: brief and audit of images to keep, replace or retire; dishes; interiors and gallery; people. Sources are replaced in `assets/img-src/` and regenerated with the existing `images:build` workflow; generated files are not edited by hand. Alternative text, captions and `data/menu.json` image records are updated with their images.
- **Dependencies:** Owner decisions on sourcing and rights, and the image and text corrections in section 4.
- **Acceptance criteria:** Every retained image has a recorded origin and usage basis. Each dish, person and place matches its visible text and alternative text. No photograph contains an embedded logo. Reviewed side by side, images share light, ground and service level. Focal points survive the 3:2, 4:3 and hero crops, and no photograph appears in two roles on the same journey without intent.
- **Impact:** High
- **Effort:** Large

### IMP-DESIGN-05 — Turn the menu page into a real carte

- **Status:** Proposed
- **Priority:** P1
- **Affected area:** Menu sections and cards on `menu.html`, and the featured dishes that share their renderer.
- **Evidence:** Source: 18 dishes in six categories of three; `buildMenuCardMarkup` in `js/features/menu.js` serves both the menu page and the homepage. Runtime: six sections of 796–824 px at 1440 px, half-empty rows at 768 px and a 13,728 px page at 375 px. Visual: titles are centered, descriptions left-aligned and prices set to the right; the PDF presents the same dishes with gold rules, leader lines and one price column.
- **Current state:** Every dish, from a soup at 28 zł to a tenderloin at 118 zł, receives an identical photographic card.
- **Design judgment:** The downloadable document expresses fine dining more convincingly than the page. Equal cards resemble a delivery catalog and make prices and courses hard to compare.
- **Proposed improvement:** Present each category as a course: a numbered heading with a rule, dishes as typographic rows with aligned prices, and one lead plate per course. Give *Kuchnia szefa* a distinct, more ceremonial composition. On mobile, favor a dense readable list with occasional plates.
- **Expected value:** The central page of the site becomes its most characteristic one, with a natural difference between lead and supporting dishes.
- **Implementation scope:** Possible slices: course heading and row structure, lead plates, *Kuchnia szefa*, mobile density. Preserve section IDs, sticky category navigation, search, filters and reset, hidden empty sections, copy-link anchors, image fallback and static cards without JavaScript. Static HTML, the renderer and the fields read by `scripts/validate-dist.js` must change together. Course numbers stay decorative for assistive technology.
- **Dependencies:** IMP-DESIGN-01 and IMP-DESIGN-02. Lead plates depend on IMP-DESIGN-04; the row structure does not.
- **Acceptance criteria:** All 18 dishes keep their name, description, price and tags with and without JavaScript. Prices align in one column within each course at 768 and 1440 px. No course leaves an unintended empty grid cell at any width, including filtered results. The page is substantially shorter at 375 px than the current 13,728 px without reducing text size. Search, filters, anchors and keyboard use behave as before.
- **Impact:** High
- **Effort:** Large

### IMP-DESIGN-06 — Let each part of the About story take its own form

- **Status:** Proposed
- **Priority:** P2
- **Affected area:** History, team, philosophy, chef, suppliers, awards, hours and FAQ on `about.html`.
- **Evidence:** Source: all eight sections use `.card`. Runtime: 33 cards; page height 8,339 px at 1440 px and 14,586 px at 375 px. Visual: dated milestones appear in two rows of cards with no connecting sequence; the chef feature is a wide card with a centered group photograph and small text.
- **Current state:** Chronology, portraits, principles, partners, awards and questions are presented as equal boxes.
- **Design judgment:** The page holds the best narrative material on the site, but its uniform form flattens it into a list of facts.
- **Proposed improvement:** Match form to content: history as a dated line, team as portraits with quiet captions, philosophy as a typographic statement, the chef as the main visual moment with a real pull quote, suppliers as an index, awards as a compact line, and hours and questions as plain ruled lists.
- **Expected value:** A paced story with one clear climax, and less visual repetition without removing content.
- **Implementation scope:** Possible slices: history and philosophy; team and chef; suppliers and awards; hours and FAQ. Copy, section IDs, heading levels, list and table semantics, and FAQ structured data remain unchanged.
- **Dependencies:** IMP-DESIGN-01, IMP-DESIGN-02 and the chef layout correction. Team and chef work also depends on IMP-DESIGN-04.
- **Acceptance criteria:** No two adjacent sections use the same composition. The history reads in chronological order visually and in the DOM at all widths. The chef feature is the largest visual moment on the page and shows the named chef. All existing text remains available, and tables and lists keep their semantics.
- **Impact:** High
- **Effort:** Large

### IMP-DESIGN-07 — Present the gallery as a sequence of captioned plates

- **Status:** Proposed
- **Priority:** P2
- **Affected area:** The four category sections on `gallery.html`.
- **Evidence:** Source: 12 images in four groups of three; captions exist only in `data-lb-caption`; mobile slides use a 100% basis (`--gallery-slide-basis`). Runtime: each image is 341×256 px at 1440 px. Visual: at 375 px one image per category is visible, with no part of the next one showing.
- **Current state:** The page promises a visual story but shows small, equal, uncaptioned thumbnails.
- **Design judgment:** On the one page where photography should lead, images are smaller than on the homepage and have no pacing.
- **Proposed improvement:** Compose each category as a short sequence with one lead image, supporting details and visible plate captions in the carte's label style. On mobile, let the next image show at the edge or stack the sequence at varied heights.
- **Expected value:** A distinct reason to visit the gallery and a clear relationship between image and story.
- **Implementation scope:** Gallery layout, image proportions and visible captions based on existing caption content. Preserve lightbox grouping, counters, keyboard and touch behavior, category navigation, image fallback and direct links without JavaScript.
- **Dependencies:** IMP-DESIGN-01, IMP-DESIGN-02 and IMP-DESIGN-04.
- **Acceptance criteria:** Each category has one clear lead image at desktop and mobile widths. Captions are visible without opening the lightbox and are not announced twice. The presence of further images is evident at 375 px. Visual order matches DOM and lightbox order.
- **Impact:** Medium
- **Effort:** Medium

### IMP-DESIGN-08 — Pace the homepage and give it one ending

- **Status:** Proposed
- **Priority:** P2
- **Affected area:** Homepage sections from *O Nas* to the contact card.
- **Evidence:** Visual: after the hero, sections repeat a centered title above a grid or card; six equal gallery tiles follow three equal dish cards; four equal quotes are followed by a contact card and a footer with the same contact details. Runtime: 4,487 px at 1440 px and 8,321 px at 375 px, where the gallery alone takes 1,896 px.
- **Current state:** Each section previews another page at a similar volume.
- **Design judgment:** The homepage is an index, not an evening. It lacks a quiet moment, a peak and a definite close.
- **Proposed improvement:** Alternate loud and quiet passages: *O Nas* as an asymmetric editorial spread, the featured dishes as a short extract from the carte, a gallery excerpt led by one large image, and one typographic lead quote with the others subordinate. Merge the contact card into a single closing band with one action above the footer.
- **Expected value:** A memorable rhythm, fewer competing calls to action and a deliberate finish.
- **Implementation scope:** Homepage composition and styles only. Preserve section anchors used by the navigation, the featured selection policy in `js/core/featured-menu.js`, lightbox behavior and the sample status of reviews. The shared footer keeps its content and current layout.
- **Dependencies:** IMP-DESIGN-03 and IMP-DESIGN-05. The gallery excerpt depends on IMP-DESIGN-04.
- **Acceptance criteria:** No two consecutive homepage sections share the same composition. The closing area has one primary action, and contact details are not repeated directly above the footer. At 375 px the gallery excerpt no longer stacks six equal images. All existing navigation anchors still land on their sections.
- **Impact:** Medium
- **Effort:** Medium

## 8. Suggested implementation sequence and dependencies

1. **Decide:** approve the direction and settle the owner decisions in section 10.
2. **Prerequisites:** correct the chef layout and the mismatched image texts; confirm photograph origin and rights.
3. **Foundation:** IMP-DESIGN-01, then the light and dark slices of IMP-DESIGN-02. This step needs no new assets.
4. **Independent stream:** the photographic brief and image audit from IMP-DESIGN-04, in parallel with step 3.
5. **First dependent composition:** the row structure of IMP-DESIGN-05. It proves the direction without new photography.
6. **Asset-dependent work:** IMP-DESIGN-03, then the lead plates of IMP-DESIGN-05.
7. **Extension:** IMP-DESIGN-06, IMP-DESIGN-07 and IMP-DESIGN-08, each as separately reviewable slices.
8. **Integration review:** one pass across all 11 pages in both themes.

Recommended verification for each visual slice:

- 375, 768, 1024 and 1440 px in light and dark, plus 1920 px and a short landscape viewport for the hero;
- 200% zoom, visible focus, keyboard order and reduced motion;
- measured contrast wherever color roles change;
- `npm run qa` for source contracts, HTML, links and accessibility;
- `npm run build` and `npm run qa:dist` when precached content changes, with the matching Service Worker cache version and fingerprint update.

## 9. Verification performed and limitations

**Performed**

- Source inspection of the files listed in section 1.
- Full-page rendering in the light theme: homepage, About, Menu, Gallery and Contact at 1440 px; homepage, About, Menu and Gallery at 375 px; homepage at 768 px. Long captures were reviewed in representative parts.
- Homepage and About page in the dark theme at 1440 px.
- First view only: homepage at 1920 px, terms of use and 404 at 1440 px.
- Geometry, computed styles and loaded font faces, including the chef feature at 768, 1024 and 1440 px.
- Contrast ratios for selected surface and accent tokens in both themes.
- A rendering test of old-style and lining figures in the packaged Playfair Display file.
- Commands: `node scripts/dev-server.js` and temporary read-only capture scripts kept outside the repository.

**Not verified**

- `cookies.html`, `privacy-policy.html`, `offline.html` and `thank-you.html` were not rendered.
- Dark theme was not checked on the Menu, Gallery and Contact pages, or at mobile and tablet widths.
- Hover, focus, lightbox, navigation drawer, filtering and form interactions were not exercised.
- Reveal motion was reviewed in source only; captures used reduced motion.
- The embedded Google map was not loaded, because external requests were blocked.
- No other browser, physical device, deployed site or zoom level was checked.
- No QA suite or build was run, and no accessibility conformance or performance is claimed.

## 10. Owner decisions required

1. **Direction:** approve Numerowana Karta, or choose another direction from section 5.
2. **Photography:** decide whether to source, commission or generate a new set, or keep a reduced selection of current images, and confirm origin and rights.
3. **Menu images:** accept one lead plate per course, or keep a photograph for all 18 dishes at a smaller size.
4. **Course order:** soups currently follow main courses on the page and in the PDF. Numbered courses would make that order more prominent; confirm or change it.
5. **Embedded brand mark:** confirm that it can be removed from photographs.
6. **Dark theme accent:** confirm that the evening edition may use a burgundy fill in place of the current pale rose.
