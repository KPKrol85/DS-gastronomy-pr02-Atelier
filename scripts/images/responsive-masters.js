const path = require("node:path");

/*
 Masters published in several sizes, keyed by their path below assets/img-src/. Such a file is read as
 if one source per size stood in its place, named <master>-WIDTHxHEIGHT plus the fallback extension, so
 every rule for named sources still applies. The master itself is not published under its own name.
 Sizes keep the proportions of the master and never exceed it. A revision is added to the published
 stem, <master>-<revision>-WIDTHxHEIGHT: browsers may reuse a file below assets/ for a day, so a
 photograph replacing another one under the same master name needs a new revision.
*/
const menuPhotograph = {
  sizes: ["480x320", "720x480", "960x640"],
  fallback: ".jpg",
  revision: "v2",
};

const responsiveMasters = {
  "hero/hero.png": {
    sizes: ["480x360", "720x540", "960x720", "1200x900", "1448x1086"],
    fallback: ".jpg",
  },
  "subpage-menu/starters/risotto.png": menuPhotograph,
  "subpage-menu/starters/carpaccio.png": menuPhotograph,
  "subpage-menu/starters/burrata.png": menuPhotograph,
  "subpage-menu/main-courses/duck.png": menuPhotograph,
  "subpage-menu/main-courses/cod.png": menuPhotograph,
  "subpage-menu/main-courses/ravioli.png": menuPhotograph,
  "subpage-menu/soups/broth.png": menuPhotograph,
  "subpage-menu/soups/cauliflower-cream.png": menuPhotograph,
  "subpage-menu/soups/coconut-cream.png": menuPhotograph,
  "subpage-menu/chefs-kitchen/amuse.png": menuPhotograph,
  "subpage-menu/chefs-kitchen/tenderloin.png": menuPhotograph,
  "subpage-menu/chefs-kitchen/zander.png": menuPhotograph,
  "subpage-menu/desserts/citrus-cake.png": menuPhotograph,
  "subpage-menu/desserts/chocolate-mousse.png": menuPhotograph,
  "subpage-menu/desserts/semifreddo.png": menuPhotograph,
  "subpage-menu/drinks/cocktail.png": menuPhotograph,
  "subpage-menu/drinks/old-fashioned.png": menuPhotograph,
  "subpage-menu/drinks/mocktail.png": menuPhotograph,
};

// The source names a file below assets/img-src/ stands for: its own, or one per size of a responsive master.
function sourceNames(relPath) {
  if (!Object.hasOwn(responsiveMasters, relPath)) return [relPath];
  const { sizes, fallback, revision } = responsiveMasters[relPath];
  const master = relPath.slice(0, -path.extname(relPath).length);
  const stem = revision ? `${master}-${revision}` : master;
  return sizes.map((size) => `${stem}-${size}${fallback}`);
}

module.exports = { sourceNames };
