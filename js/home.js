/* Home: sets each project card's ambient glow from its thumbnail's dominant colour.
   NDA cards (.work--nda) stay intentionally grayed without a colour glow. */
(function () {
  "use strict";

  Array.from(document.querySelectorAll("[data-work]")).forEach(function (work) {
    if (work.classList.contains("work--nda")) return;

    var fallback = work.dataset.glow;
    if (fallback) work.style.setProperty("--glow", fallback);

    var thumb = work.querySelector(".work__thumb");
    if (thumb && window.CF && window.CF.dominantColour) {
      window.CF.dominantColour(thumb).then(function (hex) {
        if (hex) work.style.setProperty("--glow", hex);
      });
    }
  });

  /* Home category filter pills */
  var filterBar = document.querySelector("[data-filters]");
  if (filterBar) {
    var buttons = Array.from(filterBar.querySelectorAll("[data-filter]"));
    var items = Array.from(document.querySelectorAll(".works__list > li"));
    var status = document.querySelector("[data-filter-status]");
    var isPl = (document.documentElement.getAttribute("lang") || "pl").toLowerCase().indexOf("pl") === 0;

    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var filter = btn.getAttribute("data-filter");
        var shown = 0;

        buttons.forEach(function (b) {
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });

        items.forEach(function (li) {
          var cats = (li.getAttribute("data-categories") || "").split(/\s+/);
          var match = filter === "all" || cats.indexOf(filter) !== -1;
          li.hidden = !match;
          if (match) shown++;
        });

        if (status) {
          status.textContent = isPl
            ? ("Widoczne projekty: " + shown)
            : ("Showing " + shown + " projects");
        }
        if (window.CF && window.CF.refreshReveal) {
          requestAnimationFrame(window.CF.refreshReveal);
        }
      });
    });
  }
})();
