const path = require("node:path");

/*
 Masters published in several sizes, keyed by their path below assets/img-src/. Such a file is read as
 if one source per size stood in its place, named <master>-WIDTHxHEIGHT plus the fallback extension, so
 every rule for named sources still applies. The master itself is not published under its own name.
 Sizes keep the proportions of the master and never exceed it.
*/
const responsiveMasters = {
  "hero/hero.png": {
    sizes: ["480x360", "720x540", "960x720", "1200x900", "1448x1086"],
    fallback: ".jpg",
  },
};

// The source names a file below assets/img-src/ stands for: its own, or one per size of a responsive master.
function sourceNames(relPath) {
  if (!Object.hasOwn(responsiveMasters, relPath)) return [relPath];
  const { sizes, fallback } = responsiveMasters[relPath];
  const stem = relPath.slice(0, -path.extname(relPath).length);
  return sizes.map((size) => `${stem}-${size}${fallback}`);
}

module.exports = { sourceNames };
