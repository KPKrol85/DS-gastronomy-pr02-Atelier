import { initIcons } from "../features/icons.js";
import { initMisc } from "../features/misc.js";
import { initNav } from "../features/nav.js";
import { initReveal } from "../features/reveal.js";
import { initThemeToggle } from "../features/theme.js";

// Shared startup order for both entries. Only the full entry passes initConnectivity, so the reduced bundle never imports it.
export function initCommon(initConnectivity) {
  initIcons();
  initMisc();
  if (initConnectivity) initConnectivity();
  initNav();
  initReveal();
  initThemeToggle();
}
