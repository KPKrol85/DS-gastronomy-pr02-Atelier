/*
 The homepage featured menu policy: the first item of each preferred category, in this order, or the
 first items of the dataset when any of those categories has none. The browser renderer imports it and
 scripts/validate-dist.js loads it in Node.js, so it uses no browser or Node.js API.
*/
var FEATURED_CATEGORIES = ["przystawki", "dania-glowne", "desery"];
var FEATURED_SIZE = 3;

export function selectFeaturedMenuItems(items) {
  var selection = FEATURED_CATEGORIES.map(function (category) {
    return items.find(function (item) {
      return item.category === category;
    });
  }).filter(Boolean);
  return selection.length < FEATURED_SIZE ? items.slice(0, FEATURED_SIZE) : selection;
}
