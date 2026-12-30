/* site.js — shared on every page: animated logo, mobile hamburger menu & contact */
/* Animated logo: every letter swaps to a different typeface at its own random
   interval (0.3s < t < 1s). Letter slots animate their exact pre-measured
   glyph width so nothing overlaps and the layout stays calm. */
(function () {
  "use strict";

  var logo = document.querySelector("[data-logo]");
  if (!logo) return;

  var MIN_MS = 300;
  var MAX_MS = 1000;
  var FACES = 10;              // keep in sync with data-face rules in site.css

  var text = "colour_not_found";
  var currentChars = Array.from(text);

  // Same faces as site.css — pre-loaded when idle so swaps never flash.
  var FONT_SPECS = [
    '900 24px "Inter"',
    'italic 900 24px "Playfair Display"',
    '400 24px "Pacifico"',
    '400 24px "Bebas Neue"',
    '700 24px "Space Mono"',
    '400 24px "Abril Fatface"',
    '400 24px "Permanent Marker"',
    '400 24px "Press Start 2P"',
    '900 24px "Cinzel"',
    '400 24px "Rubik Mono One"'
  ];

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduceMotion.matches) return; // static Inter Black logo

  logo.textContent = "";

  var slots = currentChars.map(function (ch) {
    var s = document.createElement("span");
    s.className = "logo__char";
    s.dataset.face = "0";
    s.setAttribute("aria-hidden", "true");
    s.textContent = ch;
    logo.appendChild(s);
    return s;
  });

  var faces = currentChars.map(function () { return 0; });
  var widths = Object.create(null); // widths[ch][face] in px
  var timers = [];
  var stopped = false;

  function rand(min, max) { return min + Math.random() * (max - min); }

  function measure() {
    var unique = [];
    currentChars.forEach(function (ch) {
      if (unique.indexOf(ch) === -1) unique.push(ch);
    });

    var probe = document.createElement("span");
    probe.className = "logo";
    probe.setAttribute("aria-hidden", "true");
    probe.style.cssText =
      "position:absolute;left:-9999px;top:0;visibility:hidden;height:auto;pointer-events:none;";

    var grid = Object.create(null);
    unique.forEach(function (ch) {
      var row = [];
      for (var f = 0; f < FACES; f++) {
        var s = document.createElement("span");
        s.className = "logo__char";
        s.dataset.face = String(f);
        s.style.transition = "none";
        s.textContent = ch;
        probe.appendChild(s);
        row.push(s);
      }
      grid[ch] = row;
    });

    logo.parentNode.appendChild(probe);
    var out = Object.create(null);
    unique.forEach(function (ch) {
      out[ch] = grid[ch].map(function (s) { return s.getBoundingClientRect().width; });
    });
    probe.remove();
    return out;
  }

  function applySlot(i) {
    var ch = currentChars[i];
    var f = faces[i];
    slots[i].dataset.face = String(f);
    slots[i].style.width = widths[ch][f] + "px";
  }

  function pickFace(i) {
    var next;
    var tries = 0;
    do {
      next = Math.floor(Math.random() * FACES);
      tries++;
    } while (
      tries < 14 && (next === faces[i] || next === faces[i - 1] || next === faces[i + 1])
    );
    return next;
  }

  function swap(i) {
    if (stopped) return;
    if (!document.hidden) {
      faces[i] = pickFace(i);
      applySlot(i);
    }
    timers[i] = setTimeout(function () { swap(i); }, rand(MIN_MS, MAX_MS));
  }

  function start() {
    if (stopped) return;
    widths = measure();
    slots.forEach(function (s, i) {
      s.style.transition = "width 160ms cubic-bezier(0.22, 1, 0.36, 1)";
      applySlot(i);
      timers[i] = setTimeout(function () { swap(i); }, rand(MIN_MS, MAX_MS));
    });
  }

  function stop() {
    stopped = true;
    timers.forEach(clearTimeout);
  }

  if (reduceMotion.addEventListener) {
    reduceMotion.addEventListener("change", function (e) {
      if (e.matches) stop();
    });
  }

  // Defer font loading until idle so logo fonts never compete with first paint / LCP.
  function boot() {
    var loads = FONT_SPECS.map(function (spec) {
      return document.fonts.load(spec, text).catch(function () {});
    });
    var cap = new Promise(function (r) { setTimeout(r, 3000); });
    Promise.race([Promise.all(loads), cap]).then(start);
  }
  function whenIdle() {
    if ("requestIdleCallback" in window) requestIdleCallback(boot, { timeout: 2000 });
    else setTimeout(boot, 200);
  }
  if (document.readyState === "complete") whenIdle();
  else window.addEventListener("load", whenIdle, { once: true });
})();
/* Mobile hamburger menu + Contact pop-out */
(function () {
  "use strict";

  var header = document.querySelector("[data-header]") || document.querySelector(".site-header");
  var menuBtn = document.querySelector("[data-menu-toggle]");
  var menu = document.querySelector("[data-site-menu]");
  var toggle = document.querySelector("[data-contact-toggle]");
  var pop = document.querySelector("[data-contact-pop]");
  var mq = window.matchMedia("(max-width: 767px)");

  function isContactOpen() { return pop && pop.dataset.open === "true"; }
  function isMenuOpen() { return header && header.dataset.menuOpen === "true"; }

  function setContactOpen(open, returnFocus) {
    if (!toggle || !pop) return;
    pop.dataset.open = open ? "true" : "false";
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      var first = pop.querySelector("a, button");
      if (first && toggle.matches(":focus-visible")) first.focus({ preventScroll: true });
    } else if (returnFocus) {
      toggle.focus({ preventScroll: true });
    }
  }

  function syncInert() {
    if (!menu || !("inert" in menu)) return;
    menu.inert = mq.matches && !isMenuOpen();
  }

  var headerHidden = false;
  function setHeaderHidden(hide) {
    if (!header || headerHidden === hide) return;
    headerHidden = hide;
    header.dataset.headerHidden = hide ? "true" : "false";
  }

  function setMenuOpen(open, returnFocus) {
    if (!header || !menuBtn || !menu) return;
    if (open) setHeaderHidden(false);
    header.dataset.menuOpen = open ? "true" : "false";
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    var lbl = menuBtn.getAttribute(open ? "data-label-close" : "data-label-open");
    if (lbl) menuBtn.setAttribute("aria-label", lbl);
    document.documentElement.classList.toggle("has-menu-open", open);
    syncInert();

    if (!open) {
      if (isContactOpen()) setContactOpen(false, false);
      if (returnFocus) menuBtn.focus({ preventScroll: true });
    } else if (menuBtn.matches(":focus-visible")) {
      var firstLink = menu.querySelector(".site-nav a, .site-nav button");
      if (firstLink) firstLink.focus({ preventScroll: true });
    }
  }

  if (menuBtn && menu && header) {
    syncInert();
    menuBtn.addEventListener("click", function () {
      setMenuOpen(!isMenuOpen(), true);
    });
    menu.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest(".site-nav a, .lang a");
      if (a && isMenuOpen()) setMenuOpen(false, false);
    });
    if (mq.addEventListener) {
      mq.addEventListener("change", function (e) {
        if (!e.matches) {
          if (isMenuOpen()) setMenuOpen(false, false);
          setHeaderHidden(false);
        }
        syncInert();
      });
    }
  }

  /* Mobile auto-hide header: hides on scroll down, reappears on scroll up */
  if (header) {
    var lastY = Math.max(0, window.scrollY);
    var turnY = lastY;
    var dir = 0;
    var scrollTicking = false;

    function onScrollFrame() {
      scrollTicking = false;
      var y = Math.max(0, window.scrollY);
      if (!mq.matches || isMenuOpen()) {
        lastY = y;
        turnY = y;
        dir = 0;
        if (!mq.matches) setHeaderHidden(false);
        return;
      }
      var prevY = lastY;
      var step = y - prevY;
      lastY = y;
      if (!step) return;
      if ((step > 0 && dir <= 0) || (step < 0 && dir >= 0)) {
        dir = step > 0 ? 1 : -1;
        turnY = prevY;
      }
      if (y <= 56) {
        setHeaderHidden(false);
      } else if (dir > 0 && y - turnY > 14) {
        setHeaderHidden(true);
      } else if (dir < 0 && turnY - y > 10) {
        setHeaderHidden(false);
      }
    }

    window.addEventListener("scroll", function () {
      if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(onScrollFrame);
      }
    }, { passive: true });

    header.addEventListener("focusin", function () {
      setHeaderHidden(false);
    });
  }

  if (toggle && pop) {
    toggle.addEventListener("click", function () {
      setContactOpen(!isContactOpen(), false);
    });

    document.addEventListener("click", function (e) {
      var opener = e.target && e.target.closest ? e.target.closest("[data-contact-open]") : null;
      if (!opener) return;
      e.preventDefault();
      if (mq.matches) {
        if (!isMenuOpen()) setMenuOpen(true, false);
        setContactOpen(true, false);
      } else {
        setHeaderHidden(false);
        setContactOpen(true, false);
      }
      var first = pop.querySelector("a, button");
      if (first) first.focus({ preventScroll: true });
    });

    document.addEventListener("pointerdown", function (e) {
      if (!mq.matches && isContactOpen() && !pop.contains(e.target) && !toggle.contains(e.target)) {
        setContactOpen(false, false);
      }
    });

    pop.addEventListener("focusout", function (e) {
      if (!mq.matches && isContactOpen() && e.relatedTarget && !pop.contains(e.relatedTarget) && e.relatedTarget !== toggle) {
        setContactOpen(false, false);
      }
    });

    document.querySelectorAll("[data-copy]").forEach(function (copyBtn) {
      copyBtn.addEventListener("click", function () {
        var value = copyBtn.getAttribute("data-copy");
        var original = copyBtn.textContent;
        var copied = copyBtn.getAttribute("data-label-copied") || "Copied";
        var done = function () {
          copyBtn.textContent = copied;
          setTimeout(function () { copyBtn.textContent = original; }, 1600);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(value).then(done, function () { window.location.href = "mailto:" + value; });
        } else {
          window.location.href = "mailto:" + value;
        }
      });
    });
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (isContactOpen()) {
        setContactOpen(false, true);
      } else if (isMenuOpen()) {
        setMenuOpen(false, true);
      }
      return;
    }
    if (e.key === "Tab" && mq.matches && isMenuOpen() && header) {
      var focusables = Array.from(
        header.querySelectorAll('a[href], button:not([disabled])')
      ).filter(function (el) { return el.offsetParent !== null; });
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
})();

/* "Coming Soon!" popover for blank/placeholder links (href="#", href="", or [data-coming-soon]) */
(function () {
  "use strict";

  var pop = document.createElement("div");
  pop.className = "soon-pop";
  pop.setAttribute("role", "status");
  pop.setAttribute("aria-live", "polite");
  pop.dataset.open = "false";
  pop.textContent = "Coming Soon!";
  document.body.appendChild(pop);

  var hideTimer = 0;

  function hide() {
    clearTimeout(hideTimer);
    pop.dataset.open = "false";
  }

  function showAt(el, clientX, clientY) {
    var rect = el.getBoundingClientRect();
    var x = clientX || (rect.left + rect.width / 2);
    var y = (clientY || rect.top) - 48;
    var pad = 80;
    x = Math.max(pad, Math.min(window.innerWidth - pad, x));
    if (y < 16) y = Math.min(window.innerHeight - 56, rect.bottom + 12);

    pop.style.left = x + "px";
    pop.style.top = y + "px";
    pop.dataset.open = "true";

    clearTimeout(hideTimer);
    hideTimer = setTimeout(hide, 2200);
  }

  document.addEventListener("click", function (e) {
    var link = e.target && e.target.closest ? e.target.closest('a[href="#"], a[href=""], [data-coming-soon]') : null;
    if (!link) {
      if (pop.dataset.open === "true") hide();
      return;
    }
    e.preventDefault();
    showAt(link, e.clientX, e.clientY);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && pop.dataset.open === "true") hide();
  });
})();

/* Custom pointer: black teardrop (-45deg) + smooth trailing circle with hover fill & idle float */
(function () {
  "use strict";

  var finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (!finePointer.matches || reduceMotion.matches) return;

  var root = document.createElement("div");
  root.className = "cursor";
  root.setAttribute("aria-hidden", "true");
  root.dataset.visible = "false";
  root.dataset.hover = "false";
  root.dataset.down = "false";

  var trail = document.createElement("div");
  trail.className = "cursor__trail";
  var trailDot = document.createElement("div");
  trailDot.className = "cursor__trail-dot";
  trail.appendChild(trailDot);

  var tip = document.createElement("div");
  tip.className = "cursor__tip";
  tip.innerHTML =
    '<svg width="20" height="24" viewBox="0 0 20 24" fill="none">' +
    '<path d="M10 1C10 1 16.5 10 16.5 15.2A6.5 6.5 0 1 1 3.5 15.2C3.5 10 10 1 10 1Z" stroke-width="1.5" stroke-linejoin="round"/>' +
    "</svg>";

  root.appendChild(trail);
  root.appendChild(tip);
  document.body.appendChild(root);
  document.documentElement.classList.add("has-cursor");

  var INTERACTIVE = 'a, button, [role="button"], input, textarea, select, label, .photo';
  var mx = -100, my = -100;
  var tx = -100, ty = -100;
  var visible = false;
  var lastMove = 0;
  var idleMix = 0;
  var raf = 0;

  function render(now) {
    raf = 0;
    if (!visible || document.hidden) return;

    var sinceMove = now - lastMove;
    if (sinceMove > 8000) return; // stop idle rAF loop after 8s of inactivity

    var idle = sinceMove > 500;
    idleMix += ((idle ? 1 : 0) - idleMix) * 0.05;

    var t = now * 0.001;
    var targetX = mx + 12 + Math.sin(t * 1.8) * 9 * idleMix;
    var targetY = my + 12 + Math.cos(t * 1.35) * 7 * idleMix;

    tx += (targetX - tx) * 0.14;
    ty += (targetY - ty) * 0.14;

    tip.style.transform = "translate3d(" + mx.toFixed(1) + "px," + my.toFixed(1) + "px,0)";
    trail.style.transform = "translate3d(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px,0)";

    raf = requestAnimationFrame(render);
  }

  function ensureLoop() {
    if (!raf && visible && !document.hidden) raf = requestAnimationFrame(render);
  }

  document.addEventListener("pointermove", function (e) {
    if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
    mx = e.clientX;
    my = e.clientY;
    lastMove = performance.now();
    if (!visible) {
      tx = mx + 12;
      ty = my + 12;
      visible = true;
      root.dataset.visible = "true";
    }
    var over = e.target && e.target.closest ? Boolean(e.target.closest(INTERACTIVE)) : false;
    root.dataset.hover = over ? "true" : "false";
    ensureLoop();
  }, { passive: true });

  document.addEventListener("pointerdown", function (e) {
    if (e.pointerType && e.pointerType !== "mouse" && e.pointerType !== "pen") return;
    root.dataset.down = "true";
  }, { passive: true });

  document.addEventListener("pointerup", function () {
    root.dataset.down = "false";
  }, { passive: true });

  document.addEventListener("mouseleave", function () {
    visible = false;
    root.dataset.visible = "false";
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden && raf) { cancelAnimationFrame(raf); raf = 0; }
    else ensureLoop();
  });

  if (reduceMotion.addEventListener) {
    reduceMotion.addEventListener("change", function (e) {
      if (e.matches) {
        visible = false;
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        document.documentElement.classList.remove("has-cursor");
        root.remove();
      }
    });
  }
})();

/* First-scroll reveal: slide-in from bottom (+20px -> 0) & fade (0% -> 100%) in 0.5s */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduceMotion.matches || !("IntersectionObserver" in window)) return;

  var SELECTOR = [
    ".works__list > li",
    ".playground__list > li",
    ".photos__grid > li",
    ".photos__more",
    ".about__intro",
    ".cv__title",
    ".cv__item",
    ".skills",
    ".project__body",
    ".cs-section",
    ".compare-block",
    ".project__gallery > li",
    ".project__videos > li",
    ".project__cta",
    ".project__nav",
    ".site-footer"
  ].join(", ");

  var nodes = Array.from(document.querySelectorAll(SELECTOR));
  if (!nodes.length) return;

  var vh = window.innerHeight || document.documentElement.clientHeight;
  var pending = [];

  nodes.forEach(function (el) {
    var rect = el.getBoundingClientRect();
    if (rect.top < vh) return; // already visible in or above initial viewport
    el.dataset.reveal = "hidden";
    pending.push(el);
  });

  if (!pending.length) return;

  function revealEl(el) {
    if (el.dataset.reveal !== "hidden") return;
    observer.unobserve(el);
    el.dataset.reveal = "visible";
    setTimeout(function () {
      if (el.dataset.reveal === "visible") delete el.dataset.reveal;
    }, 540);
  }

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting || entry.boundingClientRect.top < (window.innerHeight || vh)) {
        revealEl(entry.target);
      }
    });
  }, {
    rootMargin: "0px 0px -24px 0px",
    threshold: 0.01
  });

  // Observe after the 0.3s page-enter zoom settles so 0.88x scale doesn't pre-trigger offscreen sections
  setTimeout(function () {
    pending.forEach(function (el) {
      if (el.dataset.reveal === "hidden") observer.observe(el);
    });
  }, 340);

  // Also check on immediate/fast scroll so early or large scrollbar drags never skip sections
  var scrollTick = false;
  function checkPending() {
    scrollTick = false;
    var limit = (window.innerHeight || document.documentElement.clientHeight) - 24;
    pending = pending.filter(function (el) {
      if (el.dataset.reveal !== "hidden") return false;
      if (el.getBoundingClientRect().top < limit) {
        revealEl(el);
        return false;
      }
      return true;
    });
    if (!pending.length) window.removeEventListener("scroll", onScroll);
  }
  function onScroll() {
    if (!scrollTick) {
      scrollTick = true;
      requestAnimationFrame(checkPending);
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.CF = window.CF || {};
  window.CF.refreshReveal = checkPending;
})();

/* Dark mode toggle (#333333 background), persisted in localStorage */
(function () {
  "use strict";

  var root = document.documentElement;
  var lang = document.querySelector(".site-menu .lang");
  if (!lang || !lang.parentNode) return;

  var isPl = (root.getAttribute("lang") || "pl").toLowerCase().indexOf("pl") === 0;
  var wrap = document.createElement("div");
  wrap.className = "header-tools";

  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "theme-toggle";
  btn.setAttribute("data-theme-toggle", "");
  btn.innerHTML =
    '<svg class="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>' +
    '</svg>' +
    '<svg class="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="4"/>' +
      '<path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>' +
    '</svg>';

  function apply(theme, save) {
    var dark = theme === "dark";
    if (dark) root.dataset.theme = "dark";
    else delete root.dataset.theme;
    btn.setAttribute("aria-pressed", dark ? "true" : "false");
    btn.setAttribute(
      "aria-label",
      isPl
        ? (dark ? "Włącz jasny motyw" : "Włącz ciemny motyw")
        : (dark ? "Switch to light mode" : "Switch to dark mode")
    );
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", dark ? "#222222" : "#eeeeee");
    if (save) {
      try { localStorage.setItem("cf-theme", dark ? "dark" : "light"); } catch (e) {}
    }
  }

  var mqDark = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  var saved = null;
  try { saved = localStorage.getItem("cf-theme"); } catch (e) {}

  var initial = saved || (mqDark && mqDark.matches ? "dark" : "light");
  apply(initial, false);

  if (mqDark) {
    var onSystemChange = function (e) {
      var hasOverride = false;
      try { hasOverride = !!localStorage.getItem("cf-theme"); } catch (err) {}
      if (!hasOverride) {
        apply(e.matches ? "dark" : "light", false);
      }
    };
    if (mqDark.addEventListener) mqDark.addEventListener("change", onSystemChange);
    else if (mqDark.addListener) mqDark.addListener(onSystemChange);
  }

  btn.addEventListener("click", function () {
    apply(root.dataset.theme === "dark" ? "light" : "dark", true);
  });

  lang.parentNode.insertBefore(wrap, lang);
  wrap.appendChild(btn);
  wrap.appendChild(lang);
})();

/* Interactive Before / After comparison sliders */
(function () {
  "use strict";

  document.querySelectorAll("[data-compare]").forEach(function (slider) {
    var input = slider.querySelector(".compare-slider__input");
    if (!input) return;
    function sync() {
      slider.style.setProperty("--pos", input.value + "%");
    }
    input.addEventListener("input", sync);
    sync();
  });
})();

/* 0.3s white overlay opacity fade + 12% zoom on page load & close */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduceMotion.matches) return;

  var page = document.querySelector(".page");
  var wipe = document.createElement("div");
  wipe.className = "page-wipe";
  wipe.setAttribute("aria-hidden", "true");
  document.body.appendChild(wipe);

  var leaving = false;
  var enterTimer = 0;

  function setViewportOrigin() {
    if (!page) return;
    page.style.transformOrigin =
      "50% " + Math.round(window.scrollY + window.innerHeight * 0.5) + "px";
  }

  function clearPageZoom() {
    if (!page || leaving) return;
    delete page.dataset.zoom;
    page.style.transformOrigin = "";
  }

  function reveal() {
    if (page) {
      setViewportOrigin();
      page.dataset.zoom = "enter-from";
    }
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (leaving) return;
        wipe.dataset.state = "idle";
        if (page) {
          page.dataset.zoom = "enter-to";
          clearTimeout(enterTimer);
          enterTimer = setTimeout(clearPageZoom, 340);
        }
      });
    });
  }

  reveal();

  window.addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    leaving = false;
    clearTimeout(enterTimer);
    if (page) {
      setViewportOrigin();
      page.dataset.zoom = "enter-to";
      enterTimer = setTimeout(clearPageZoom, 340);
    }
    wipe.dataset.state = "idle";
  });

  document.addEventListener("click", function (e) {
    if (leaving || e.defaultPrevented) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;

    var link = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!link) return;
    if (link.classList.contains("photo")) return; // lightbox handles .photo
    if (link.target && link.target !== "_self") return;
    if (link.hasAttribute("download")) return;

    var raw = link.getAttribute("href");
    if (!raw || raw.charAt(0) === "#" || raw.indexOf("mailto:") === 0 || raw.indexOf("tel:") === 0) return;

    var dest;
    try { dest = new URL(link.href, window.location.href); } catch (err) { return; }
    if (dest.origin !== window.location.origin) return;
    if (dest.pathname === window.location.pathname && dest.search === window.location.search && dest.hash) return;

    e.preventDefault();
    leaving = true;
    clearTimeout(enterTimer);
    if (page) {
      setViewportOrigin();
      page.dataset.zoom = "leave-from";
      void page.offsetWidth;
      page.dataset.zoom = "leave";
    }
    wipe.dataset.state = "leave";
    setTimeout(function () {
      window.location.href = dest.href;
    }, 300);
  });
})();

