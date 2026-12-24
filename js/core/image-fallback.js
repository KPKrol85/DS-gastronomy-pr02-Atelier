/*
 The shared "Brak obrazu" placeholder for menu-card images and gallery thumbnails. The lightbox reads
 data-fallback-applied, so a thumbnail showing the placeholder never stands in for a full-size photograph.
*/
var FALLBACK_IMAGE =
  "data:image/svg+xml;charset=UTF-8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="640" viewBox="0 0 960 640"><rect width="960" height="640" fill="#f3ede3"/><rect x="18" y="18" width="924" height="604" fill="none" stroke="#e2d6c3" stroke-width="2"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#6b1e2f" font-family="sans-serif" font-size="24">Brak obrazu</text></svg>'
  );

function applyImageFallback(img) {
  if (img.dataset.fallbackApplied) return;
  img.dataset.fallbackApplied = "true";
  img.classList.add("img-fallback");
  /* A matching <source> outranks img.src, so the placeholder shows only once every candidate is gone. */
  var picture = img.closest("picture");
  if (picture) {
    picture.querySelectorAll("source").forEach(function (source) {
      source.remove();
    });
  }
  img.removeAttribute("srcset");
  img.removeAttribute("sizes");
  img.src = FALLBACK_IMAGE;
}

export function initImageFallbacks(root) {
  var scope = root || document;
  var images = scope.querySelectorAll(".menu-card__figure img, .gallery__img");
  images.forEach(function (img) {
    if (img.dataset.fallbackBound) return;
    img.dataset.fallbackBound = "true";
    img.addEventListener("error", function () {
      applyImageFallback(img);
    });
    /* An image that failed before this handler was bound fires no further error event. */
    if (img.complete && img.currentSrc && !img.naturalWidth) applyImageFallback(img);
  });
}
