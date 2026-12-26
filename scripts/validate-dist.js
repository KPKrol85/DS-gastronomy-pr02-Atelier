const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const sharp = require("sharp");
const {
  rootDir, distDir, htmlPages, htmlPartials, rootFiles, assetEntries, licenseFiles, productionAssets,
  componentTags, composePage, composePageWithOrigins, productionHtml, productionWorker,
} = require("./build-config.js");
// The browser's own ES module: the supported Node.js range loads it through require() as it is.
const { selectFeaturedMenuItems } = require("../js/core/featured-menu.js");
const { sourceNames } = require("./images/responsive-masters.js");

const PAGE_CLASS = "page";
const PAGE_MODIFIER = "page--";
const REDUCED_ENTRY_PAGES = ["404.html", "cookies.html", "privacy-policy.html", "terms-of-use.html"];
// Served at whatever address was requested, at any depth: the 404 response and the worker's offline fallback.
const ANY_ADDRESS_PAGES = ["404.html", "offline.html"];
// Their heads load the stylesheet ahead of the theme script, which still runs before the first paint: both block it.
const STYLESHEET_FIRST_PAGES = ["404.html", "thank-you.html"];
const ADDRESS_INDEPENDENT = /^(?:\/|#|[a-z][a-z\d+.-]*:)/i;
const HTML_COMMENT = /<!--[\s\S]*?-->/g;
const MENU_DATA = "data/menu.json";
const MENU_PAGE = "menu.html";
const FEATURED_PAGE = "index.html";
const ALL_ITEMS_FILTER = "*";
const IMAGE_SOURCES = "assets/img-src";
const IMAGE_OUTPUTS = "assets/img-optimized";
const RASTER_SOURCE_FORMATS = [".jpg", ".jpeg", ".png"];
const DERIVED_RASTER_FORMATS = [".avif", ".webp"];
const VECTOR_FORMAT = ".svg";
const PRODUCTION_ORIGIN = "https://ds-gastronomy-pr02-atelier.netlify.app";
const HOME_PAGE = "index.html";
const PA11Y_CONFIG = ".pa11yci";
// Where scripts/qa-server.js serves the source pages and dist/ to the link and accessibility checks.
const QA_ORIGIN = "http://127.0.0.1:5173";
const BREADCRUMB_TYPE = "BreadcrumbList";
const JSON_LD_SCRIPT = /<script\b[^>]*\btype=(['"])application\/ld\+json\1[^>]*>([\s\S]*?)<\/script>/gi;
const UNIQUE_METADATA = [
  ["title", "page title"],
  ["description", "meta description"],
  ["ogTitle", "og:title"],
  ["breadcrumbName", "breadcrumb terminal name"],
  ["canonical", "canonical URL"],
];
const SELF_REFERENCES = [["ogUrl", "og:url"], ["breadcrumbItem", "breadcrumb terminal item"]];
const OPEN_TAG = /<([\w-]+)\b[^>]*>/g;
const TAG_NAME = /^<\s*([\w:-]+)/;
const TAG_ATTRIBUTE = /\s+([^\s/=>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>]+)))?/y;
const SITEMAP = "sitemap.xml";
const ROBOTS = "robots.txt";
const FAQ_PAGE = "about.html";
const PROJECT_AUTHOR = "KP_Code Digital Studio";
const WEBSITE_ID = `${PRODUCTION_ORIGIN}/#website`;
const SCHEMA_ORIGIN = "https://schema.org";
const INDEXED = "index, follow";
/*
 The approved indexing directive and JSON-LD @graph types of every page, and whether it carries the
 social image metadata. Utility pages declare no types and no social image.
*/
const PAGE_CONTRACTS = {
  "index.html": { robots: INDEXED, types: ["WebSite", "WebPage"], socialImage: true },
  "about.html": { robots: INDEXED, types: ["WebSite", "AboutPage", BREADCRUMB_TYPE, "FAQPage"], socialImage: true },
  "menu.html": { robots: INDEXED, types: ["WebSite", "CollectionPage", BREADCRUMB_TYPE, "Menu"], socialImage: true },
  "gallery.html": { robots: INDEXED, types: ["WebSite", "ImageGallery", BREADCRUMB_TYPE], socialImage: true },
  "contact.html": { robots: INDEXED, types: ["WebSite", "ContactPage", BREADCRUMB_TYPE], socialImage: true },
  "cookies.html": { robots: INDEXED, types: ["WebSite", "WebPage", BREADCRUMB_TYPE], socialImage: true },
  "privacy-policy.html": { robots: INDEXED, types: ["WebSite", "WebPage", BREADCRUMB_TYPE], socialImage: true },
  "terms-of-use.html": { robots: INDEXED, types: ["WebSite", "WebPage", BREADCRUMB_TYPE], socialImage: true },
  "offline.html": { robots: "noindex, nofollow", types: [] },
  "thank-you.html": { robots: "noindex, follow", types: [] },
  "404.html": { robots: "noindex, follow", types: [] },
};
const NON_PAGE_TYPES = ["WebSite", BREADCRUMB_TYPE, "Menu"];
// The visible menu tags that Schema.org expresses as a RestrictedDiet.
const MENU_DIETS = {
  "Wegetariańskie": `${SCHEMA_ORIGIN}/VegetarianDiet`,
  "Wegańskie": `${SCHEMA_ORIGIN}/VeganDiet`,
  "Bezglutenowe": `${SCHEMA_ORIGIN}/GlutenFreeDiet`,
};
// Every og:image* and twitter:image* entry a page with a social image declares, exactly once each.
const SOCIAL_IMAGE_METADATA = [
  ["property", "og:image"],
  ["property", "og:image:type"],
  ["property", "og:image:width"],
  ["property", "og:image:height"],
  ["property", "og:image:alt"],
  ["name", "twitter:image"],
  ["name", "twitter:image:alt"],
];
const SOCIAL_IMAGE_NAME = /^(?:og|twitter):image(?::|$)/i;
const SOCIAL_IMAGE_TYPES = { png: "image/png", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif" };
const HEADERS = "_headers";
const CSP_HEADER = "content-security-policy";
const CSP_RULE = "/*";
const CSP_HASH_SOURCE = /^'sha\d+-.*'$/i;
// One comment or tag; quoted attribute values are consumed whole, so markup inside them is never read as a tag.
const HTML_TOKEN = /<!--(?:-?>|[\s\S]*?(?:--!?>|$))|<([a-z][^\s/>]*)(?:"[^"]*"|'[^']*'|[^"'>])*>/gi;
const RAW_TEXT_ELEMENTS = ["script", "style", "textarea", "title", "noscript", "iframe"];
// Import maps and speculation rules are not JavaScript, but script-src hashes govern them as well.
const HASHED_SCRIPT_TYPE = /^(?:|module|importmap|speculationrules|(?:application|text)\/(?:x-)?(?:java|ecma)script|text\/(?:javascript1\.[0-5]|jscript|livescript))$/i;
const PRECACHE_TEXT_FORMATS = [".html", ".css", ".js", ".json", ".webmanifest", ".svg"];

function read(base, file) {
  return fs.readFileSync(path.join(base, file), "utf8");
}

function filesBelow(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? filesBelow(file) : [file];
  });
}

function documentHead(page, html) {
  const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i);
  assert(head, `${page} has no <head> to carry the theme contract`);
  return head[1].replace(HTML_COMMENT, "");
}

/*
 Attributes of one open tag, a boolean attribute holding "". The scan is sticky, so it can
 only step from one attribute to the next: a name written inside a quoted value is never
 read as an attribute of its own, and aria-hidden never answers for the hidden attribute.
*/
function tagAttributes(tag) {
  const name = tag.match(TAG_NAME);
  const attributes = new Map();
  if (!name) return attributes;
  TAG_ATTRIBUTE.lastIndex = name[0].length;
  for (let match = TAG_ATTRIBUTE.exec(tag); match; match = TAG_ATTRIBUTE.exec(tag)) {
    const key = match[1].toLowerCase();
    const value = match[2] ?? match[3] ?? match[4] ?? "";
    if (!attributes.has(key)) attributes.set(key, value.trim().replace(/\s+/g, " "));
  }
  return attributes;
}

function tagAttribute(tag, name) {
  const value = tagAttributes(tag).get(name);
  return value === undefined ? null : value;
}

// The offset of the tag that loads an external script, or -1.
function scriptOffset(head, source) {
  const script = [...head.matchAll(/<script\b[^>]*>/gi)].find((tag) => {
    const reference = tagAttribute(tag[0], "src");
    return reference !== null && reference.replace(/^\.\//, "").split(/[?#]/)[0] === source;
  });
  return script ? script.index : -1;
}

function stylesheetOffset(head) {
  const stylesheet = [...head.matchAll(/<link\b[^>]*>/gi)].find((tag) =>
    (tagAttribute(tag[0], "rel") || "").toLowerCase().split(" ").includes("stylesheet"));
  return stylesheet ? stylesheet.index : -1;
}

/*
 The composed page runs the early theme script exactly once: in its head, as a plain <script> that
 blocks parsing, ahead of the deferred bootstrap and, except on STYLESHEET_FIRST_PAGES, ahead of the
 stylesheet. Returns the script with LF line endings, the text every other page has to repeat.
*/
function validateThemePreload(page, html, head, bootstrap) {
  const component = htmlPartials["theme-preload"];
  const total = componentTags(html, component).length;
  assert.equal(total, 1, `${page} runs ${total} inline kp-theme preload scripts that set data-theme where 1 is expected`);
  const [theme] = componentTags(head, component);
  assert(theme !== undefined, `${page} carries the inline kp-theme preload script outside <head>`);
  const script = head.slice(theme, head.indexOf("</script>", theme)).replace(/\r\n?/g, "\n");
  assert.equal(tagAttributes(script.match(OPEN_TAG)[0]).size, 0,
    `${page}: ${component.file} must stay a plain <script>, so that it runs before the page is rendered`);
  assert(theme < bootstrap, `${page} runs the inline kp-theme preload script after js/bootstrap.js, which reads its data-theme`);
  const stylesheet = stylesheetOffset(head);
  assert(stylesheet < 0 || theme < stylesheet || STYLESHEET_FIRST_PAGES.includes(page),
    `${page} runs the inline kp-theme preload script after its stylesheet; move <!-- partial:theme-preload --> above it`);
  return script;
}

// A relative reference on such a page, its shared header and footer included, breaks below the site root.
function validateAnyAddressPage(page, markup) {
  for (const tag of markup.matchAll(OPEN_TAG)) {
    for (const attribute of ["href", "src", "srcset", "action"]) {
      const reference = tagAttribute(tag[0], attribute);
      assert(reference === null || ADDRESS_INDEPENDENT.test(reference),
        `${page}: ${attribute}="${reference}" is relative, but the page is served at any address; start it with /`);
    }
  }
}

function hasMeta(head, name, content) {
  return [...head.matchAll(/<meta\b[^>]*>/gi)].some((tag) =>
    tagAttribute(tag[0], "name") === name
    && (tagAttribute(tag[0], "content") || "").toLowerCase() === content);
}

/*
 Menu cards nest <ul class="menu-card__tags"> and <li class="menu-card__tag"> inside
 themselves, so outermost elements are collected by tracking tag depth: the first
 closing tag of a name never ends an element that still has an open descendant.
*/
function elementsOf(html, tagName, start = 0) {
  const boundary = new RegExp(`</?${tagName}\\b[^>]*>`, "gi");
  boundary.lastIndex = start;
  const found = [];
  let depth = 0;
  let open = "";
  let contentStart = 0;
  for (let match = boundary.exec(html); match; match = boundary.exec(html)) {
    if (!match[0].startsWith("</")) {
      depth += 1;
      if (depth === 1) {
        open = match[0];
        contentStart = boundary.lastIndex;
      }
    } else if (depth > 0) {
      depth -= 1;
      if (depth === 0) found.push({ tag: open, content: html.slice(contentStart, match.index) });
    }
  }
  return found;
}

function classNames(tag) {
  return (tagAttribute(tag, "class") || "").split(" ").filter(Boolean);
}

function openTag(html, tagName) {
  for (const tag of html.matchAll(OPEN_TAG)) {
    if (tag[1].toLowerCase() === tagName) return tag[0];
  }
  return null;
}

// Indentation and line breaks inside a card carry no meaning; the words do.
function elementText(markup) {
  return markup.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
}

function cardField(card, className) {
  for (const tag of card.matchAll(OPEN_TAG)) {
    if (!classNames(tag[0]).includes(className)) continue;
    const element = elementsOf(card, tag[1], tag.index)[0];
    return element ? elementText(element.content) : null;
  }
  return null;
}

// The text of each element carrying the class, in document order; the depth scan ends every <li> at its own closing tag.
function textsWithClass(markup, className) {
  return [...markup.matchAll(OPEN_TAG)]
    .filter((tag) => classNames(tag[0]).includes(className))
    .map((tag) => {
      const element = elementsOf(markup, tag[1], tag.index)[0];
      return element ? elementText(element.content) : null;
    });
}

function listsWith(html, attribute) {
  return [...html.matchAll(OPEN_TAG)].flatMap((tag) =>
    tagAttribute(tag[0], attribute) === null
      ? []
      : [{ tag: tag[0], element: elementsOf(html, tag[1], tag.index)[0] }]);
}

// Every image file a menu item publishes, as js/features/menu.js names them.
function menuImageFiles({ basePath, category, slug, variants = [] }) {
  return variants.flatMap(({ width, height, formats }) =>
    formats.map((format) => `${basePath}/${category}/${slug}-${width}x${height}.${format}`));
}

// Every file the <picture> of a static card names in src and srcset, once each.
function pictureFiles(markup) {
  return [...new Set([...markup.matchAll(OPEN_TAG)].flatMap((tag) => [
    tagAttribute(tag[0], "src"),
    ...(tagAttribute(tag[0], "srcset") || "").split(",").map((candidate) => candidate.trim().split(/\s+/)[0]),
  ]).filter(Boolean))];
}

// Every direct <li> child of a static menu list, read as the fields the data owns.
function staticCards(scope, listContent) {
  return elementsOf(listContent, "li").map((card, index) => {
    const position = `${scope} card ${index + 1}`;
    const title = cardField(card.content, "card__title");
    const price = cardField(card.content, "menu-card__price");
    const description = cardField(card.content, "card__text");
    assert(title, `${position} carries no .card__title`);
    assert(price, `${position} carries no .menu-card__price`);
    assert(description !== null, `${position} carries no .card__text`);
    return {
      position, title, price, description,
      tags: textsWithClass(card.content, "menu-card__tag"),
      alt: tagAttribute(openTag(card.content, "img") || "", "alt"),
      images: pictureFiles(card.content),
    };
  });
}

/*
 Search reads the .card__text description and the tag filter reads the .menu-card__tag list,
 so a static card that drifts from its item answers both differently once the fetch fails.
 The renderer replaces static cards only with data that names the same image files, so a drift there
 would silently switch the dynamic menu off.
*/
function assertCardContent(card, item) {
  assert.equal(card.description, item.description, `${card.position} describes "${item.title}" as `
    + `"${card.description}" where ${MENU_DATA} says "${item.description}"`);
  const tags = Array.isArray(item.tags) ? item.tags : [];
  assert.deepEqual(card.tags, tags, `${card.position} tags "${item.title}" `
    + `${JSON.stringify(card.tags)} where ${MENU_DATA} lists ${JSON.stringify(tags)} in that order`);
  const image = item.image || {};
  assert((image.alt || "").trim(), `${MENU_DATA} gives the photograph of "${item.title}" no alternative text`);
  assert.equal(card.alt, image.alt, `${card.position} describes the photograph of "${item.title}" as `
    + `"${card.alt}" where ${MENU_DATA} says "${image.alt}"`);
  assert.deepEqual([...card.images].sort(), menuImageFiles(image).sort(),
    `${card.position} names other image files for "${item.title}" than ${MENU_DATA}`);
}

function validateCompleteMenu(items) {
  const byTitle = new Map();
  for (const item of items) {
    assert(!byTitle.has(item.title),
      `${MENU_DATA} lists "${item.title}" twice; a static menu cannot mirror it unambiguously`);
    byTitle.set(item.title, item);
  }

  const html = composePage(MENU_PAGE).replace(HTML_COMMENT, "");
  const cards = [];
  const categories = new Set();
  for (const list of listsWith(html, "data-menu-category")) {
    const category = tagAttribute(list.tag, "data-menu-category");
    assert(category, `${MENU_PAGE} has a [data-menu-category] list without a category name`);
    const scope = `${MENU_PAGE} [data-menu-category="${category}"]`;
    assert(list.element, `${scope} is never closed`);
    assert(!categories.has(category), `${MENU_PAGE} repeats the [data-menu-category="${category}"] list`);
    categories.add(category);
    cards.push(...staticCards(scope, list.element.content).map((card) => ({ ...card, category })));
  }

  const mirrored = new Set();
  for (const card of cards) {
    const item = byTitle.get(card.title);
    assert(item, `${card.position} is an unexpected menu item: `
      + `"${card.title}" (${card.price}) has no entry in ${MENU_DATA}`);
    assert(!mirrored.has(card.title), `${card.position} duplicates the menu item "${card.title}"`);
    mirrored.add(card.title);
    assert.equal(card.category, item.category, `${card.position} places "${card.title}" in `
      + `"${card.category}" where ${MENU_DATA} assigns it to "${item.category}"`);
    assert.equal(card.price, item.price, `${card.position} prices "${card.title}" at `
      + `"${card.price}" where ${MENU_DATA} says "${item.price}"`);
    assertCardContent(card, item);
  }
  for (const item of items) {
    assert(mirrored.has(item.title), `${MENU_PAGE} is missing the menu item "${item.title}" `
      + `(${item.category}, ${item.price}) that ${MENU_DATA} defines`);
  }
  assert.equal(cards.length, items.length,
    `${MENU_PAGE} holds ${cards.length} static menu cards for the ${items.length} items in ${MENU_DATA}`);
}

// renderFeaturedMenu() fills the list from the same selector, so any other trio is a drift, not an alternative.
function validateFeaturedMenu(items) {
  const html = composePage(FEATURED_PAGE).replace(HTML_COMMENT, "");
  const lists = listsWith(html, "data-menu-featured");
  assert.equal(lists.length, 1,
    `${FEATURED_PAGE} must carry exactly one [data-menu-featured] list, found ${lists.length}`);
  assert.equal(tagAttribute(lists[0].tag, "data-menu-featured"), "true",
    `${FEATURED_PAGE} featured list is not [data-menu-featured="true"], so renderFeaturedMenu() never fills it`);
  assert(lists[0].element, `${FEATURED_PAGE} [data-menu-featured] list is never closed`);

  const cards = staticCards(`${FEATURED_PAGE} [data-menu-featured]`, lists[0].element.content);
  const selection = selectFeaturedMenuItems(items);
  assert.equal(cards.length, selection.length, `${FEATURED_PAGE} shows ${cards.length} featured cards `
    + `where renderFeaturedMenu() selects ${selection.length}`);
  selection.forEach((item, index) => {
    const card = cards[index];
    assert.equal(card.title, item.title, `${card.position} shows "${card.title}" where `
      + `renderFeaturedMenu() selects "${item.title}" from ${MENU_DATA}`);
    assert.equal(card.price, item.price, `${card.position} prices "${item.title}" at `
      + `"${card.price}" where ${MENU_DATA} says "${item.price}"`);
    assertCardContent(card, item);
  });
}

/*
 initMenuFilters() in js/features/menu.js shows a card only when the pressed button's data-filter
 equals one of its tags exactly, case and diacritics included, and treats "*" as every card. Any
 other value outside the data's tag vocabulary is a button that empties the menu.
*/
function validateMenuFilters(items) {
  const html = composePage(MENU_PAGE).replace(HTML_COMMENT, "");
  const vocabulary = new Set(items.flatMap((item) => (Array.isArray(item.tags) ? item.tags : [])));
  for (const tag of html.matchAll(OPEN_TAG)) {
    const filter = tagAttribute(tag[0], "data-filter");
    if (filter === null || filter === ALL_ITEMS_FILTER) continue;
    assert(vocabulary.has(filter), `${MENU_PAGE} [data-filter="${filter}"] matches no tag in ${MENU_DATA}, `
      + `so its button hides every card; known tags: ${JSON.stringify([...vocabulary])}`);
  }
}

// The rendered menu and the static fallback both claim to show data/menu.json.
function validateMenuParity() {
  const data = JSON.parse(read(rootDir, MENU_DATA));
  const items = Array.isArray(data.items) ? data.items : [];
  assert(items.length, `${MENU_DATA} carries no items for the static menus to mirror`);
  validateCompleteMenu(items);
  validateFeaturedMenu(items);
  validateMenuFilters(items);
}

/*
 Every page opens the same block: the shared page class, one page-- modifier and the
 data-page value that modifier is named after. Any further body class stays the page's own.
*/
function validateBodyContract(page, markup) {
  const tag = openTag(markup, "body");
  assert(tag, `${page} has no opening <body> tag to carry the shared page contract`);
  const scope = `${page}: <body>`;
  const classes = classNames(tag);
  assert(classes.includes(PAGE_CLASS), `${scope} is missing the shared ${PAGE_CLASS} class`);
  const dataPage = tagAttribute(tag, "data-page");
  assert(dataPage, `${scope} is missing a non-empty data-page value`);
  const modifiers = classes.filter((className) => className.startsWith(PAGE_MODIFIER));
  assert.equal(modifiers.length, 1, modifiers.length === 0
    ? `${scope} is missing its ${PAGE_MODIFIER}${dataPage} modifier`
    : `${scope} carries the page modifiers ${modifiers.join(", ")} where one is expected`);
  assert.equal(modifiers[0], `${PAGE_MODIFIER}${dataPage}`,
    `${scope} modifier ${modifiers[0]} does not match data-page="${dataPage}"`);
}

/*
 Relative paths below a directory, each carrying the lower-cased extension build-images.js
 names its outputs after, so both image trees are read the same way. A missing tree holds none.
*/
function imagesBelow(directory) {
  if (!fs.existsSync(directory)) return [];
  return filesBelow(directory).map((file) => {
    const relative = path.relative(directory, file).split(path.sep).join("/");
    const extension = path.extname(relative);
    return relative.slice(0, relative.length - extension.length) + extension.toLowerCase();
  });
}

/*
 build-images.js replaces assets/img-optimized/ with a tree rebuilt from assets/img-src/, so an
 output no source can produce survives only until the next image build. Every generated file is
 therefore read back to the source that names it, under the same relative directory and stem:
 .avif and .webp are encoded from any supported raster, an original-format raster keeps its
 source extension, and an .svg is copied unchanged. A responsive master stands for one source per
 declared size instead of its own name. Provenance only; no image bytes are read.
*/
function validateImageProvenance() {
  const sources = new Set(imagesBelow(path.join(rootDir, IMAGE_SOURCES)).flatMap(sourceNames));
  for (const relative of imagesBelow(path.join(rootDir, IMAGE_OUTPUTS))) {
    const extension = path.extname(relative);
    const stem = relative.slice(0, relative.length - extension.length);
    const formats = extension === VECTOR_FORMAT ? [VECTOR_FORMAT]
      : DERIVED_RASTER_FORMATS.includes(extension) ? RASTER_SOURCE_FORMATS
        : RASTER_SOURCE_FORMATS.includes(extension) ? [extension] : [];
    if (!formats.length) continue;
    const expected = formats.map((format) => `${stem}${format}`);
    assert(expected.some((candidate) => sources.has(candidate)),
      `Missing image source for ${IMAGE_OUTPUTS}/${relative}: expected `
      + expected.map((candidate) => `${IMAGE_SOURCES}/${candidate}`).join(" or "));
  }
}

// The content of the first <meta> whose attribute carries the value, never a later namesake.
function metaContent(head, attribute, value) {
  for (const tag of head.matchAll(/<meta\b[^>]*>/gi)) {
    if (tagAttribute(tag[0], attribute) === value) return tagAttribute(tag[0], "content");
  }
  return null;
}

function linkHref(head, rel) {
  for (const tag of head.matchAll(/<link\b[^>]*>/gi)) {
    if ((tagAttribute(tag[0], "rel") || "").toLowerCase() === rel) return tagAttribute(tag[0], "href");
  }
  return null;
}

function documentTitle(head) {
  const title = head.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  return title ? title[1].replace(/\s+/g, " ").trim() : null;
}

/*
 Every JSON-LD node the head declares, read as data and lifted out of the @graph wrapper the
 project writes its pages with, so a node is found by its @type rather than by where it sits.
*/
function structuredDataNodes(page, head) {
  const nodes = [];
  for (const script of head.matchAll(JSON_LD_SCRIPT)) {
    let data = null;
    try {
      data = JSON.parse(script[2]);
    } catch (error) {
      assert.fail(`${page}: an application/ld+json block is not parseable JSON: ${error.message}`);
    }
    for (const entry of [data].flat()) {
      if (!entry) continue;
      nodes.push(...(Array.isArray(entry["@graph"]) ? entry["@graph"] : [entry]));
    }
  }
  return nodes.filter(Boolean);
}

/*
 The ListItem standing for the page itself: the highest breadcrumb position, not the last entry
 written and never the homepage entry every trail opens with. A trail whose terminal item cannot
 be decided — declared twice, positionless or tied — is reported instead of guessed at.
*/
function terminalBreadcrumb(page, head) {
  const trails = structuredDataNodes(page, head).filter((node) => node["@type"] === BREADCRUMB_TYPE);
  if (!trails.length) return null;
  const scope = `${page}: ${BREADCRUMB_TYPE}`;
  assert.equal(trails.length, 1,
    `${scope} is declared ${trails.length} times, so no single trail describes the page`);
  const items = trails[0].itemListElement;
  assert(Array.isArray(items) && items.length, `${scope} carries no itemListElement entries`);
  const positions = items.map((item, index) => {
    const position = Number(item && item.position);
    assert(Number.isFinite(position), `${scope} entry ${index + 1} carries no numeric position`);
    return position;
  });
  const terminalPosition = Math.max(...positions);
  assert.equal(positions.filter((position) => position === terminalPosition).length, 1,
    `${scope} declares position ${terminalPosition} more than once, so its terminal item is ambiguous`);
  const terminal = items[positions.indexOf(terminalPosition)];
  const reference = typeof terminal.item === "string" ? terminal.item : terminal.item?.["@id"];
  const named = `${scope} terminal item at position ${terminalPosition}`;
  assert(typeof terminal.name === "string" && terminal.name.trim(), `${named} carries no name`);
  assert(typeof reference === "string" && reference.trim(), `${named} carries no item URL`);
  return { name: terminal.name.replace(/\s+/g, " ").trim(), item: reference.trim() };
}

// What one page says about itself. A field the page does not declare stays null and is not invented.
function pageMetadata(page, head) {
  const breadcrumb = terminalBreadcrumb(page, head);
  return {
    page,
    title: documentTitle(head),
    description: metaContent(head, "name", "description"),
    ogTitle: metaContent(head, "property", "og:title"),
    ogUrl: metaContent(head, "property", "og:url"),
    canonical: linkHref(head, "canonical"),
    breadcrumbName: breadcrumb && breadcrumb.name,
    breadcrumbItem: breadcrumb && breadcrumb.item,
  };
}

/*
 One field, compared only against itself on the other pages. A page repeating its own <title> as
 its og:title is its own wording; the same wording on two pages is the copy-paste this guards.
*/
function assertUniqueMetadata(entries, field, label) {
  const owners = new Map();
  for (const entry of entries) {
    const value = entry[field];
    if (!value) continue;
    const owner = owners.get(value);
    assert(owner === undefined,
      `Duplicate ${label}: ${owner} and ${entry.page} both declare "${value}"`);
    owners.set(value, entry.page);
  }
}

/*
 One page, one address. The canonical a page declares names that page on the production host, the
 homepage answering to the site root, and every other absolute self-reference repeats that exact
 canonical. Silence stays silence: 404.html declares no canonical and no og:url, thank-you.html no
 og:url, and four pages no breadcrumb, none of which this asks them to start declaring.
*/
function validateSelfReference(entry) {
  const { page, canonical } = entry;
  if (canonical !== null) {
    const expected = `${PRODUCTION_ORIGIN}/${page === HOME_PAGE ? "" : page}`;
    assert.equal(canonical, expected,
      `${page}: canonical ${canonical} does not address this page, expected ${expected}`);
  }
  for (const [field, label] of SELF_REFERENCES) {
    const value = entry[field];
    if (!value) continue;
    assert(canonical, `${page}: ${label} ${value} is declared with no canonical URL to agree with`);
    assert.equal(value, canonical,
      `${page}: ${label} ${value} does not match the page canonical ${canonical}`);
  }
}

/*
 PH1-02 corrected metadata copied from a neighbouring page, and nothing in the source contract had
 noticed. Every page therefore has to name itself: a title, description, og:title and breadcrumb
 terminal name belonging to no other page, over a canonical, og:url and breadcrumb terminal item
 that all resolve to its own production address.
*/
function validateMetadataContract(entries) {
  for (const { page, title, description } of entries) {
    assert(title, `${page} declares no non-empty <title>`);
    assert(description, `${page} declares no non-empty <meta name="description">`);
  }
  for (const [field, label] of UNIQUE_METADATA) assertUniqueMetadata(entries, field, label);
  entries.forEach(validateSelfReference);
}

function pageContract(page) {
  assert(Object.hasOwn(PAGE_CONTRACTS, page), `${page} has no indexing and structured data contract in PAGE_CONTRACTS`);
  return PAGE_CONTRACTS[page];
}

function validatePagePolicy(page, head) {
  const directives = (metaContent(head, "name", "robots") || "").toLowerCase().split(",").map((part) => part.trim());
  assert.equal(directives.join(", "), pageContract(page).robots,
    `${page}: robots directive "${directives.join(", ")}" breaks the approved indexing policy "${pageContract(page).robots}"`);
  assert.equal(metaContent(head, "name", "author"), PROJECT_AUTHOR,
    `${page}: <meta name="author"> must name the project author, ${PROJECT_AUTHOR}`);
}

// Every object at any depth. One holding only an @id refers to an entity; any other @id declares it.
function structuredDataObjects(value) {
  if (Array.isArray(value)) return value.flatMap(structuredDataObjects);
  if (!value || typeof value !== "object") return [];
  return [value, ...Object.values(value).flatMap(structuredDataObjects)];
}

/*
 The site presents a fictional restaurant, so each page describes itself and the website it belongs
 to, never an operating business: exactly the contracted node types, references that resolve inside
 the page, and a page node repeating the page's own canonical, title and description. Returns the
 page's WebSite node, or null for a utility page.
*/
function validateStructuredData({ page, canonical, title, description }, head) {
  const nodes = structuredDataNodes(page, head);
  const { types } = pageContract(page);
  assert.deepEqual(nodes.map((node) => node["@type"]).sort(), [...types].sort(),
    `${page}: JSON-LD declares ${JSON.stringify(nodes.map((node) => node["@type"]))} where ${JSON.stringify(types)} is approved`);
  if (!types.length) return null;

  const declared = new Set();
  const references = [];
  for (const object of structuredDataObjects(nodes)) {
    const id = object["@id"];
    if (id === undefined) continue;
    if (Object.keys(object).length === 1) {
      references.push(id);
      continue;
    }
    assert(!declared.has(id), `${page}: JSON-LD declares the entity ${id} more than once`);
    declared.add(id);
  }
  for (const id of references) assert(declared.has(id), `${page}: JSON-LD references ${id}, which the page never declares`);

  const pageNode = nodes.find((node) => node["@id"] === `${canonical}#webpage`);
  assert(pageNode, `${page}: JSON-LD has no page node identified as ${canonical}#webpage`);
  for (const [field, expected] of [["url", canonical], ["name", title], ["description", description]]) {
    assert.equal(pageNode[field], expected,
      `${page}: JSON-LD ${pageNode["@type"]} ${field} "${pageNode[field]}" does not match the page metadata "${expected}"`);
  }
  for (const node of nodes.filter((candidate) => !NON_PAGE_TYPES.includes(candidate["@type"]))) {
    assert.equal(node.isPartOf?.["@id"], WEBSITE_ID, `${page}: JSON-LD ${node["@type"]} is not part of ${WEBSITE_ID}`);
  }
  return nodes.find((node) => node["@type"] === "WebSite");
}

// One website, one author: every page repeats the homepage's WebSite entity unchanged.
function validateWebsiteEntity(websites) {
  const expected = websites.get(HOME_PAGE);
  assert.equal(expected["@id"], WEBSITE_ID, `${HOME_PAGE}: JSON-LD WebSite is not identified as ${WEBSITE_ID}`);
  assert.equal(expected.url, `${PRODUCTION_ORIGIN}/`, `${HOME_PAGE}: JSON-LD WebSite url is not the production root`);
  assert.equal(expected.author?.name, PROJECT_AUTHOR, `${HOME_PAGE}: JSON-LD WebSite is not attributed to ${PROJECT_AUTHOR}`);
  for (const [page, website] of websites) {
    assert.deepEqual(website, expected, `${page}: JSON-LD WebSite differs from the entity ${HOME_PAGE} declares`);
  }
}

function nodeOfType(page, html, type) {
  return structuredDataNodes(page, documentHead(page, html)).find((node) => node["@type"] === type);
}

function validateFaqParity() {
  const html = composePage(FAQ_PAGE);
  const markup = html.replace(HTML_COMMENT, "");
  const questions = textsWithClass(markup, "faq__question");
  const answers = textsWithClass(markup, "faq__answer");
  const visible = questions.map((question, index) => [question, answers[index]]);
  const declared = nodeOfType(FAQ_PAGE, html, "FAQPage").mainEntity
    .map((question) => [question.name, question.acceptedAnswer?.text]);
  assert(visible.length && questions.length === answers.length, `${FAQ_PAGE}: visible FAQ questions and answers do not pair up`);
  assert.equal(declared.length, visible.length,
    `${FAQ_PAGE}: FAQPage declares ${declared.length} questions where the page shows ${visible.length}`);
  visible.forEach((entry, index) => assert.deepEqual(declared[index], entry,
    `${FAQ_PAGE}: FAQPage question ${index + 1} ${JSON.stringify(declared[index])} does not match the visible ${JSON.stringify(entry)}`));
}

/*
 The MenuItem a dish is published as. The whole object is compared, so an Offer or an unsupported
 property added to a demonstration dish is refused along with drifted wording.
*/
function menuItemNode(item) {
  const { basePath, category, slug, variants } = item.image;
  const { width, height } = variants.reduce((widest, variant) => (variant.width > widest.width ? variant : widest));
  const diets = item.tags.filter((tag) => Object.hasOwn(MENU_DIETS, tag)).map((tag) => MENU_DIETS[tag]);
  return {
    "@type": "MenuItem",
    name: item.title,
    description: item.description,
    image: `${PRODUCTION_ORIGIN}/${basePath}/${category}/${slug}-${width}x${height}.jpg`,
    ...(diets.length ? { suitableForDiet: diets.length === 1 ? diets[0] : diets } : {}),
  };
}

// The static cards already mirror data/menu.json, so the Menu entity is held to the same data and the visible headings.
function validateMenuStructuredData() {
  const { items } = JSON.parse(read(rootDir, MENU_DATA));
  const html = composePage(MENU_PAGE);
  const markup = html.replace(HTML_COMMENT, "");
  const categories = listsWith(markup, "data-menu-category").map((list) => tagAttribute(list.tag, "data-menu-category"));
  const headings = textsWithClass(markup, "section-menu__title");
  const sections = nodeOfType(MENU_PAGE, html, "Menu").hasMenuSection;
  assert.deepEqual(sections.map((section) => section.name), headings,
    `${MENU_PAGE}: Menu sections ${JSON.stringify(sections.map((section) => section.name))} do not match the visible ${JSON.stringify(headings)}`);
  categories.forEach((category, index) => {
    const expected = items.filter((item) => item.category === category).map(menuItemNode);
    const declared = sections[index].hasMenuItem;
    const scope = `${MENU_PAGE}: MenuSection "${sections[index].name}"`;
    assert.equal(declared.length, expected.length, `${scope} lists ${declared.length} dishes where ${MENU_DATA} has ${expected.length}`);
    expected.forEach((item, position) => assert.deepEqual(declared[position], item,
      `${scope} item ${position + 1} is ${JSON.stringify(declared[position])} where ${MENU_DATA} gives ${JSON.stringify(item)}`));
  });
}

// The sitemap lists exactly the canonical addresses of the indexable pages, and nothing it cannot keep current.
function validateSitemap(entries) {
  const sitemap = read(rootDir, SITEMAP);
  const stale = sitemap.match(/<(?:lastmod|changefreq|priority)\b/);
  assert(!stale, `${SITEMAP} carries the unmaintained element ${stale?.[0]}>`);
  const listed = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map((match) => match[1].trim());
  const indexable = entries.filter(({ page }) => pageContract(page).robots === INDEXED).map(({ canonical }) => canonical);
  assert.deepEqual([...listed].sort(), [...indexable].sort(),
    `${SITEMAP} lists ${JSON.stringify(listed)} where the indexable canonical URLs are ${JSON.stringify(indexable)}`);
  assert(read(rootDir, ROBOTS).split(/\r?\n/).includes(`Sitemap: ${PRODUCTION_ORIGIN}/${SITEMAP}`),
    `${ROBOTS} does not reference ${PRODUCTION_ORIGIN}/${SITEMAP}`);
}

/*
 The file below assets/img-optimized/ that a social image URL addresses. Crawlers need an absolute
 URL, so only the normalized form on the production origin is accepted. The decoded path is looked up
 in the directory listing and never resolved against the disk: it cannot leave the directory, and its
 letter case is held to what Linux and Netlify serve, also on Windows.
*/
function socialImageFile(owner, reference, images) {
  const scope = `${owner}: og:image ${reference}`;
  const address = reference.replace(/&amp;/g, "&");
  const url = URL.canParse(address) ? new URL(address) : null;
  assert(url && url.origin === PRODUCTION_ORIGIN && url.href === address,
    `${scope} is not a normalized absolute URL on ${PRODUCTION_ORIGIN}`);
  let file = null;
  try {
    file = decodeURIComponent(url.pathname).slice(1);
  } catch {
    assert.fail(`${scope} carries an invalid percent-encoding`);
  }
  assert(images.has(file), `${scope} addresses no existing file in ${IMAGE_OUTPUTS}/ (letter case included)`);
  return file;
}

// What the file really is: decoding it completely also refuses a truncated or corrupt image.
async function inspectImage(file) {
  const image = sharp(fs.readFileSync(file));
  const { format, width, height } = await image.metadata();
  await image.stats();
  return { type: SOCIAL_IMAGE_TYPES[format] ?? `unsupported format ${format}`, width: String(width), height: String(height) };
}

/*
 The social image of every page against the files below base, which is the repository or dist/.
 A page declares either the whole SOCIAL_IMAGE_METADATA set or none of it, as PAGE_CONTRACTS says,
 and both networks share one image, so the declared type and dimensions describe twitter:image too.
*/
async function validateSocialImages(heads, base, label = "") {
  const images = new Set(filesBelow(path.join(base, IMAGE_OUTPUTS))
    .map((file) => path.relative(base, file).split(path.sep).join("/")));
  const inspected = new Map();
  for (const [page, head] of heads) {
    const owner = label + page;
    const declared = [...head.matchAll(/<meta\b[^>]*>/gi)].flatMap((tag) =>
      ["property", "name"]
        .filter((attribute) => SOCIAL_IMAGE_NAME.test(tagAttribute(tag[0], attribute) || ""))
        .map((attribute) => `${attribute}="${tagAttribute(tag[0], attribute)}"`));
    const expected = pageContract(page).socialImage
      ? SOCIAL_IMAGE_METADATA.map(([attribute, value]) => `${attribute}="${value}"`) : [];
    assert.deepEqual([...declared].sort(), [...expected].sort(),
      `${owner}: social image metadata is [${declared.join(", ")}] where [${expected.join(", ")}] is approved, each exactly once`);
    if (!expected.length) continue;

    const metadata = Object.fromEntries(SOCIAL_IMAGE_METADATA.map(([attribute, value]) => {
      const content = metaContent(head, attribute, value);
      assert(content, `${owner}: ${value} has no content`);
      return [value, content];
    }));
    const reference = metadata["og:image"];
    assert.equal(metadata["twitter:image"], reference,
      `${owner}: twitter:image ${metadata["twitter:image"]} does not match og:image ${reference}`);
    const file = socialImageFile(owner, reference, images);
    if (!inspected.has(file)) {
      inspected.set(file, await inspectImage(path.join(base, file)).catch((error) =>
        assert.fail(`${owner}: og:image file ${label}${file} is not a readable image: ${error.message}`)));
    }
    for (const [field, actual] of Object.entries(inspected.get(file))) {
      assert.equal(metadata[`og:image:${field}`], actual,
        `${owner}: og:image:${field} declares "${metadata[`og:image:${field}`]}" where ${label}${file} is "${actual}"`);
    }
  }
}

/*
 The script-src sources every page is served with. The project keeps one policy, under /*; a second
 one, a comma-separated list or script-src-elem would change what a browser enforces for inline
 scripts, so each is refused here instead of being half understood.
*/
function scriptSources(base, label) {
  const policies = [];
  let rule = null;
  for (const line of read(base, HEADERS).split(/\r?\n/).map((entry) => entry.trim())) {
    if (line.startsWith("/")) rule = line;
    const [, name, value] = line.match(/^([^\s:#/]+)\s*:\s*(.*)$/) || [];
    if (name?.toLowerCase() === CSP_HEADER) policies.push({ rule, value });
  }
  const scope = `${label}${HEADERS}`;
  assert(policies.length === 1 && policies[0].rule === CSP_RULE && !policies[0].value.includes(","),
    `${scope} must declare exactly one Content-Security-Policy, under ${CSP_RULE}`);
  const directives = new Map();
  for (const directive of policies[0].value.split(";")) {
    const [name, ...sources] = directive.trim().split(/\s+/);
    // A browser ignores every repetition of a directive.
    if (!directives.has(name.toLowerCase())) directives.set(name.toLowerCase(), sources);
  }
  assert(directives.has("script-src") && !directives.has("script-src-elem"),
    `${scope} must govern inline scripts through script-src, without script-src-elem`);
  return directives.get("script-src");
}

/*
 The line and CSP hash of every inline script that script-src governs. Comments, external scripts and
 data blocks such as JSON-LD need no hash. Line endings are normalized as an HTML parser does before
 a browser hashes the text, so CRLF and LF checkouts agree; nothing else in the text is changed.
*/
function inlineScripts(source) {
  const html = source.replace(/\r\n?/g, "\n");
  const scripts = [];
  const token = new RegExp(HTML_TOKEN);
  for (let match = token.exec(html); match; match = token.exec(html)) {
    const name = match[1]?.toLowerCase();
    if (!RAW_TEXT_ELEMENTS.includes(name)) continue;
    const start = token.lastIndex;
    const length = html.slice(start).search(new RegExp(`</${name}[\\s/>]`, "i"));
    if (length === -1) break;
    token.lastIndex = start + length;
    const content = html.slice(start, start + length);
    if (name !== "script" || !content || tagAttribute(match[0], "src") !== null) continue;
    if (!HASHED_SCRIPT_TYPE.test(tagAttribute(match[0], "type") ?? "")) continue;
    scripts.push({
      line: html.slice(0, match.index).split("\n").length,
      hash: `'sha256-${crypto.createHash("sha256").update(content).digest("base64")}'`,
    });
  }
  return scripts;
}

// scripts maps each needed hash to the places that need it; the policy must list exactly those hashes.
function validateScriptHashes(scripts, base, label = "") {
  const sources = scriptSources(base, label);
  const problems = [...scripts]
    .filter(([hash]) => !sources.includes(hash))
    .map(([hash, locations]) => `  missing ${hash}, required by the inline script at ${locations.join(", ")}`);
  for (const source of sources) {
    if (CSP_HASH_SOURCE.test(source) && !scripts.has(source)) problems.push(`  obsolete ${source}, matching no inline script`);
  }
  assert(!problems.length, `${label}${HEADERS}: script-src hashes do not match the inline scripts of the registered pages.\n`
    + `${problems.join("\n")}\nReview the script change, then update script-src in ${HEADERS}.`);
}

function collectScripts(scripts, html, locate) {
  for (const { line, hash } of inlineScripts(html)) {
    // A script composed from a partial has the same location on every page.
    scripts.set(hash, [...new Set([...(scripts.get(hash) || []), locate(line)])]);
  }
}

function qaAddress(page) {
  return `${QA_ORIGIN}/${page === HOME_PAGE ? "" : page}`;
}

/*
 pa11y-ci audits what .pa11yci lists and nothing else, and it ignores the response status: a page
 left out is never audited, and an address naming no page passes as an audit of the 404 page. Every
 registered page therefore needs one baseline audit of its plain address, written as a string or as
 an object holding only url, so that the shared defaults apply to the page as it loads. An entry with
 a query, a fragment, actions or any other option audits one particular state; it is accepted beside
 the baseline, never instead of it. The configuration alone is read here: no audit runs.
*/
function validatePa11yCoverage() {
  let config = null;
  try {
    config = JSON.parse(read(rootDir, PA11Y_CONFIG));
  } catch (error) {
    assert.fail(`${PA11Y_CONFIG} cannot be read as JSON: ${error.message}`);
  }
  const entries = config?.urls;
  assert(Array.isArray(entries) && entries.length, `${PA11Y_CONFIG} must list the audited pages in a non-empty "urls" array`);

  const pages = new Map(htmlPages.map((page) => [qaAddress(page), page]));
  const seen = new Map();
  const baselines = new Set();
  const scenarios = new Map();
  const problems = [];
  entries.forEach((entry, index) => {
    const url = typeof entry === "string" ? entry : entry?.url;
    if (typeof url !== "string") {
      problems.push(`urls[${index}] is neither a URL string nor an object with a "url" string: ${JSON.stringify(entry)}`);
      return;
    }
    const position = `urls[${index}] "${url}"`;
    const page = pages.get(url.split(/[?#]/)[0]);
    if (!page) {
      const origin = URL.canParse(url) ? new URL(url).origin : null;
      problems.push(origin === QA_ORIGIN
        ? `${position} is not the address of a page registered in scripts/build-config.js; `
          + `the homepage is ${QA_ORIGIN}/ and any other page ${QA_ORIGIN}/<file name>`
        : `${position} does not address the local QA server, ${QA_ORIGIN}`);
      return;
    }
    // Results are keyed by URL, so a repeated address hides the findings of all but its last audit.
    if (seen.has(url)) {
      problems.push(`${position} repeats the address of urls[${seen.get(url)}]; `
        + "drop the copy, or give an additional scenario its own query");
    } else {
      seen.set(url, index);
    }
    const { actions } = entry;
    if (actions !== undefined && !(Array.isArray(actions) && actions.length
      && actions.every((action) => typeof action === "string" && action.trim()))) {
      problems.push(`${position} declares actions that are not a non-empty list of strings`);
    }
    const plain = typeof entry === "string" || Object.keys(entry).length === 1;
    if (plain && url === qaAddress(page)) baselines.add(page);
    else scenarios.set(page, [...(scenarios.get(page) || []), `urls[${index}]`]);
  });
  for (const page of htmlPages.filter((name) => !baselines.has(name))) {
    problems.push(`${page} has no baseline audit; add "${qaAddress(page)}"`
      + (scenarios.has(page) ? `, which the specialized ${scenarios.get(page).join(", ")} cannot replace` : ""));
  }
  assert(!problems.length, `${PA11Y_CONFIG} does not cover the registered pages correctly:\n  ${problems.join("\n  ")}`);
}

async function validateSource() {
  for (const directory of ["css", "js"]) {
    assert(!filesBelow(path.join(rootDir, directory)).some((file) => /\.min\.(css|js)$/.test(file)),
      `Generated production assets found in source ${directory}/`);
  }
  const metadata = [];
  const websites = new Map();
  const heads = new Map();
  const scripts = new Map();
  let themeScript = null;
  for (const page of htmlPages) {
    /*
     Every contract reads the composed page that the servers and the build deliver. Composing also
     holds the shared-component contract: one whole-line marker per registered partial, no unknown,
     repeated or nested marker, and no hand-written header, footer or theme script in the template.
    */
    const { html, lineOrigins } = composePageWithOrigins(page);
    assert(!/\.min\.(css|js)/.test(html), `${page} references a production bundle`);
    const base = ANY_ADDRESS_PAGES.includes(page) ? "/" : "";
    assert(html.includes(`href="${base}css/style.css"`), `${page} is missing source CSS`);
    const script = REDUCED_ENTRY_PAGES.includes(page) ? "js/core.js" : "js/script.js";
    assert(html.includes(`src="${base}${script}"`), `${page} is missing its source JS entry`);

    const markup = html.replace(HTML_COMMENT, "");
    validateBodyContract(page, markup);
    if (base) validateAnyAddressPage(page, markup);

    const head = documentHead(page, html);
    const bootstrap = scriptOffset(head, `${base}js/bootstrap.js`);
    assert(bootstrap >= 0, `${page} is missing the js/bootstrap.js reference in <head>`);
    const theme = validateThemePreload(page, html, head, bootstrap);
    themeScript ??= theme;
    assert.equal(theme, themeScript, `${page} composes the theme script with other whitespace than ${htmlPages[0]}, which changes `
      + "its CSP hash; give <!-- partial:theme-preload --> the same indentation in every template");
    assert(hasMeta(head, "color-scheme", "light dark"),
      `${page} is missing <meta name="color-scheme" content="light dark"> in <head>`);
    assert(hasMeta(head, "theme-color", "#ffffff"),
      `${page} is missing <meta name="theme-color" content="#ffffff"> in <head>`);
    const entry = pageMetadata(page, head);
    metadata.push(entry);
    validatePagePolicy(page, head);
    const website = validateStructuredData(entry, head);
    if (website) websites.set(page, website);
    heads.set(page, head);
    collectScripts(scripts, html, (line) => `${lineOrigins[line - 1].file}:${lineOrigins[line - 1].line}`);
  }
  validatePa11yCoverage();
  validateMenuParity();
  validateImageProvenance();
  validateMetadataContract(metadata);
  validateWebsiteEntity(websites);
  validateFaqParity();
  validateMenuStructuredData();
  validateSitemap(metadata);
  await validateSocialImages(heads, rootDir);
  validateScriptHashes(scripts, rootDir);
}

// The dist/ file a same-origin reference resolves to; an external address resolves to none.
function assertReference(reference, owner) {
  const url = new URL(reference.replace(/&amp;/g, "&"), `http://production.local/${owner}`);
  if (url.origin !== "http://production.local") return null;
  const relative = decodeURIComponent(url.pathname).replace(/^\//, "") || "index.html";
  const target = path.resolve(distDir, relative);
  assert(target.startsWith(distDir + path.sep), `Invalid production path: ${reference}`);
  assert(fs.existsSync(target) && fs.statSync(target).isFile(),
    `Missing production reference: ${reference} (from ${owner})`);
  return target;
}

/*
 One SHA-256 over what installation caches: each distinct FILES_TO_CACHE entry, in sorted order,
 paired with the SHA-256 of the dist/ file it resolves to, so "/" and "/index.html" are two records
 and reordering the list changes nothing. A file whose extension is one of PRECACHE_TEXT_FORMATS is
 hashed with LF line endings, because core.autocrlf checks text out as CRLF on Windows while the CI
 runner keeps LF; every other format is hashed byte for byte. Read-only, and independent of the
 worker's runtime.
*/
function precacheFingerprint(precached) {
  const sha256 = (data, encoding) => crypto.createHash("sha256").update(data, encoding).digest("hex");
  const records = [...precached.keys()].sort().map((reference) => {
    const file = precached.get(reference);
    assert(file, `Precache entry ${reference} is not a dist/ file, so PRECACHE_FINGERPRINT cannot cover it`);
    const bytes = fs.readFileSync(file);
    return [reference, PRECACHE_TEXT_FORMATS.includes(path.extname(file).toLowerCase())
      ? sha256(bytes.toString("latin1").replace(/\r\n/g, "\n"), "latin1") : sha256(bytes)];
  });
  return sha256(JSON.stringify(records));
}

async function validateDist() {
  await validateSource();
  for (const entry of [...htmlPages, ...rootFiles, ...assetEntries, ...licenseFiles, ...Object.values(productionAssets)]) {
    assert(fs.existsSync(path.join(distDir, entry)), `Missing production entry: ${entry}`);
  }
  for (const file of licenseFiles) {
    assert.equal(read(distDir, file), read(rootDir, file), `Stale production license file: ${file}`);
  }
  assert.deepEqual(fs.readdirSync(path.join(distDir, "css")).sort(), ["style.min.css"]);
  assert.deepEqual(fs.readdirSync(path.join(distDir, "js")).sort(), ["bootstrap.js", "core.min.js", "script-v2.min.js"]);
  for (const entry of ["scripts", "partials", "node_modules", "assets/img-src", "package.json"]) {
    assert(!fs.existsSync(path.join(distDir, entry)), `Source-only entry in production: ${entry}`);
  }

  const heads = new Map();
  const scripts = new Map();
  for (const page of htmlPages) {
    const html = read(distDir, page);
    assert(!/<!--\s*partial\b/i.test(html), `${page} in dist/ still carries a partial marker, so it was never composed`);
    assert.equal(html, productionHtml(composePage(page)), `Stale, uncomposed or incorrectly transformed HTML: ${page}`);
    for (const tag of html.matchAll(/<(?:a|link|script|img|source|iframe|form)\b[^>]*>/gi)) {
      for (const attribute of tag[0].matchAll(/\b(?:href|src|action)=(['"])(.*?)\1/gi)) {
        assertReference(attribute[2], page);
      }
      for (const attribute of tag[0].matchAll(/\b(?:srcset|imagesrcset)=(['"])(.*?)\1/gi)) {
        for (const candidate of attribute[2].split(",")) {
          assertReference(candidate.trim().split(/\s+/)[0], page);
        }
      }
    }
    heads.set(page, documentHead(page, html));
    collectScripts(scripts, html, (line) => `dist/${page}:${line}`);
  }
  await validateSocialImages(heads, distDir, "dist/");
  validateScriptHashes(scripts, distDir, "dist/");
  const css = read(distDir, "css/style.min.css");
  assert(!/@import\b/.test(css), "Production CSS still depends on source imports");
  for (const match of css.matchAll(/url\(\s*(['"]?)(.*?)\1\s*\)/g)) {
    assertReference(match[2], "css/style.min.css");
  }

  const worker = read(distDir, "sw.js");
  assert.equal(worker, productionWorker(read(rootDir, "sw.js")), "Stale production Service Worker");
  const { FILES_TO_CACHE: precache, CACHE_VERSION: version, PRECACHE_FINGERPRINT: recorded } = vm.runInNewContext(
    `${worker}\n({ FILES_TO_CACHE, CACHE_VERSION, PRECACHE_FINGERPRINT });`, {
      self: { addEventListener() {} },
    }, { timeout: 1000 });
  const precached = new Map(precache.map((reference) => [reference, assertReference(reference, "sw.js")]));
  for (const source of Object.keys(productionAssets)) {
    assert(!worker.includes(`"/${source}"`), `Source asset in production precache: ${source}`);
  }
  const calculated = precacheFingerprint(precached);
  assert.equal(recorded, calculated,
    `Precached content in dist/ does not match the PRECACHE_FINGERPRINT recorded in sw.js under CACHE_VERSION "${version}".\n`
    + `  recorded:   ${recorded}\n  calculated: ${calculated}\n`
    + "A release that changes precached content needs a raised CACHE_VERSION and the calculated fingerprint "
    + "recorded in sw.js; update both, then run npm run build again.");

  const manifest = JSON.parse(read(distDir, "manifest.webmanifest"));
  for (const entry of [...manifest.icons, ...manifest.screenshots]) {
    assertReference(entry.src, "manifest.webmanifest");
  }
  assertReference(manifest.start_url, "manifest.webmanifest");
  for (const shortcut of manifest.shortcuts) {
    assertReference(shortcut.url, "manifest.webmanifest");
    shortcut.icons.forEach((icon) => assertReference(icon.src, "manifest.webmanifest"));
  }
  const menu = JSON.parse(read(distDir, "data/menu.json"));
  for (const item of menu.items) {
    if (!item.image) continue;
    for (const file of menuImageFiles(item.image)) assertReference(`/${file}`, MENU_DATA);
  }
  assert.equal(read(distDir, "js/bootstrap.js"), read(rootDir, "js/bootstrap.js"), "Stale bootstrap");
  for (const file of [SITEMAP, ROBOTS]) {
    assert.equal(read(distDir, file), read(rootDir, file), `Stale production ${file}`);
  }
  console.log(`Production integrity passed: ${htmlPages.length} pages, CSS/JS, license files, precache, manifest, menu and social images, CSP script hashes.`);
}

async function validate() {
  if (!process.argv.includes("--source")) return validateDist();
  await validateSource();
  console.log("Source asset contract passed.");
}

validate().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
