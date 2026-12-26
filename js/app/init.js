import { initCommon } from "./init-common.js";
import { initImageFallbacks } from "../core/image-fallback.js";
import { initNetworkStatusBanner } from "../features/network.js";
import { renderFeaturedMenu, initMenuPage } from "../features/menu.js";
import { initGalleryPage } from "../features/gallery.js";
import { initLightbox } from "../features/lightbox.js";
import { initForm } from "../features/form.js";

/* The menu renderers read the image files of the page's own cards, so they start before a placeholder can replace one. */
var PAGE_INITIALIZERS = {
  home: [renderHomeFeaturedMenu, initImageFallbacks, initLightbox],
  contact: [initForm],
  menu: [initMenuPage, initImageFallbacks],
  gallery: [initImageFallbacks, initGalleryPage, initLightbox],
};

function runInitializers(initializers) {
  initializers.forEach(function (initializer) {
    if (typeof initializer === "function") {
      initializer();
    }
  });
}

function renderHomeFeaturedMenu() {
  renderFeaturedMenu().then(function (rendered) {
    if (rendered && typeof window.initReveal === "function") {
      window.initReveal();
    }
  });
}

function getCurrentPage() {
  if (!document.body || !document.body.dataset) return "";
  return document.body.dataset.page || document.body.dataset.template || "";
}

export function initByPage(page) {
  var initializers = PAGE_INITIALIZERS[page];
  if (!Array.isArray(initializers)) return;
  runInitializers(initializers);
}

export function initApp() {
  document.addEventListener("DOMContentLoaded", function () {
    var page = getCurrentPage();
    initCommon(initNetworkStatusBanner);
    initByPage(page);
  });
}
