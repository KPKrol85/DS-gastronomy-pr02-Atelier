import { initScrollspy } from "../core/scrollspy.js";

export function initGalleryPage() {
  initScrollspy({
    pageClass: "page--gallery",
    listSelector: '.gallery-tabs__list a[href^="#"]',
    stickySelector: ".gallery-navigation",
    bottomPercent: "-55%",
    bottomPercentMobile: "-65%",
  });
}
