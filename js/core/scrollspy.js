export function initScrollspy(config) {
  if (!config || !config.pageClass || !config.listSelector) return;
  var onPage = document.body && document.body.classList.contains(config.pageClass);
  if (!onPage) return;

  var links = Array.prototype.slice.call(document.querySelectorAll(config.listSelector));
  if (!links.length) return;

  function getFragmentId(link) {
    return (link.getAttribute("href") || "").replace(/^#/, "");
  }

  /*
   Category links own target membership and order. Each resolved section is listed once, including
   sections hidden right now, because filtering changes visibility and never membership.
  */
  var sections = [];
  links.forEach(function (a) {
    var section = document.getElementById(getFragmentId(a));
    if (section && sections.indexOf(section) === -1) sections.push(section);
  });
  if (!sections.length) return;

  var activeId = "";

  function findSection(id) {
    return sections.find(function (section) {
      return section.id === id;
    });
  }

  function isVisible(section) {
    return !section.hidden;
  }

  function setActive(id) {
    var section = findSection(id);
    if (!section || section.hidden) section = sections.find(isVisible);
    activeId = section ? section.id : "";
    links.forEach(function (a) {
      var match = activeId !== "" && getFragmentId(a) === activeId;
      if (match) {
        a.classList.add("is-active");
        a.setAttribute("aria-current", "location");
      } else {
        a.classList.remove("is-active");
        a.removeAttribute("aria-current");
      }
    });
  }

  var listEl = links.length ? links[0].closest("ul") : null;
  if (listEl) {
    listEl.addEventListener("click", function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = getFragmentId(a);
      if (!id) return;
      if (findSection(id)) setActive(id);
      if (typeof history !== "undefined" && typeof history.replaceState === "function") {
        history.replaceState(null, "", "#" + id);
      }
    });
  }

  setActive(sections[0].id);

  window.addEventListener("hashchange", function () {
    var id = (location.hash || "").replace(/^#/, "");
    if (findSection(id)) setActive(id);
  });

  var headerEl = document.querySelector(".site-header");
  var stickyEl = config.stickySelector ? document.querySelector(config.stickySelector) : null;
  var headerHeight = 64;
  var stickyHeight = 0;
  var observer = null;

  function updatePositions() {
    headerHeight = headerEl ? headerEl.offsetHeight : 64;
    stickyHeight = stickyEl ? stickyEl.offsetHeight : 0;
  }

  function getObserverOptions() {
    /* Read from the current runtime state so a rebuild picks up new geometry and viewport mode. */
    var isMobile = typeof window.matchMedia === "function" ? window.matchMedia("(max-width: 640px)").matches : false;
    var topRM = config.topPercent ? config.topPercent : -(headerHeight + stickyHeight + 10) + "px";
    var bottomRM = isMobile ? config.bottomPercentMobile || "-65%" : config.bottomPercent || "-55%";
    return { root: null, rootMargin: topRM + " 0px " + bottomRM + " 0px", threshold: 0 };
  }

  function observeSections() {
    /* One observer at a time: the previous one is dropped before the replacement starts observing. */
    if (observer) observer.disconnect();
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && !entry.target.hidden) {
          var id = entry.target.getAttribute("id");
          if (id) setActive(id);
        }
      });
    }, getObserverOptions());
    sections.filter(isVisible).forEach(function (section) {
      observer.observe(section);
    });
  }

  updatePositions();

  /* Filtering can change section visibility and sticky navigation geometry without a resize. */
  function refresh() {
    updatePositions();
    if (typeof IntersectionObserver === "function") {
      setActive(activeId);
      observeSections();
    } else {
      updateActive();
    }
  }

  if (typeof IntersectionObserver === "function") {
    /*
     IntersectionObserver owns the active section during scrolling, so the configured root margins
     have a single meaning. The scroll-offset algorithm below is not registered on this path.
    */
    observeSections();
    window.addEventListener("resize", refresh);
    return refresh;
  }

  /* Fallback owner, reached only where IntersectionObserver is unavailable. */
  var hash = (location.hash || "").replace(/^#/, "");
  setActive(findSection(hash) ? hash : sections[0].id);

  var ticking = false;

  function getActiveId() {
    var offset = window.scrollY + headerHeight + stickyHeight + 8;
    var current = "";
    sections.filter(isVisible).forEach(function (section) {
      if (!current || section.getBoundingClientRect().top + window.scrollY <= offset) current = section.id;
    });
    return current;
  }

  function updateActive() {
    setActive(getActiveId());
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      updateActive();
      ticking = false;
    });
  }

  setTimeout(updateActive, 0);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", refresh);
  return refresh;
}
