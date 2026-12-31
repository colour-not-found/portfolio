/* Lightbox: native <dialog>, keyboard (← → + - 0 Esc), wheel/pinch/click zoom,
   pan drag, swipe, and backdrop click.
   Without JS the thumbnails are plain links to the full-size image. */
(function () {
  "use strict";

  var dlg = document.querySelector("[data-lightbox]");
  var links = Array.from(document.querySelectorAll(".photo"));
  if (!dlg || !links.length || typeof dlg.showModal !== "function") return;

  var img = dlg.querySelector("[data-lb-img]");
  var count = dlg.querySelector("[data-lb-count]");
  var isPl = (document.documentElement.getAttribute("lang") || "pl").toLowerCase().indexOf("pl") === 0;

  var MIN_SCALE = 1;
  var MAX_SCALE = 4;
  var CLICK_ZOOM = 2.25;

  var index = 0;
  var scale = 1;
  var tx = 0;
  var ty = 0;

  img.draggable = false;

  /* ---- Inject zoom toolbar (works on every page using gallery.js) ---- */
  var tools = document.createElement("div");
  tools.className = "lightbox__tools";
  tools.setAttribute("role", "group");
  tools.setAttribute("aria-label", isPl ? "Powiększenie obrazu" : "Image zoom");

  var btnOut = document.createElement("button");
  btnOut.type = "button";
  btnOut.className = "lightbox__tool";
  btnOut.textContent = "−";
  btnOut.setAttribute("aria-label", isPl ? "Pomniejsz" : "Zoom out");

  var btnReset = document.createElement("button");
  btnReset.type = "button";
  btnReset.className = "lightbox__tool lightbox__tool--pct";
  btnReset.textContent = "100%";
  btnReset.setAttribute("aria-label", isPl ? "Resetuj powiększenie" : "Reset zoom");

  var btnIn = document.createElement("button");
  btnIn.type = "button";
  btnIn.className = "lightbox__tool";
  btnIn.textContent = "+";
  btnIn.setAttribute("aria-label", isPl ? "Powiększ" : "Zoom in");

  tools.appendChild(btnOut);
  tools.appendChild(btnReset);
  tools.appendChild(btnIn);
  dlg.appendChild(tools);

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function clampPan() {
    if (scale <= 1.001) {
      scale = 1;
      tx = 0;
      ty = 0;
      return;
    }
    var baseW = img.offsetWidth;
    var baseH = img.offsetHeight;
    var maxX = Math.max(0, (baseW * scale - dlg.clientWidth) / 2);
    var maxY = Math.max(0, (baseH * scale - dlg.clientHeight) / 2);
    tx = clamp(tx, -maxX, maxX);
    ty = clamp(ty, -maxY, maxY);
  }

  function renderZoom(animate) {
    clampPan();
    img.classList.toggle("is-animating", Boolean(animate));
    img.style.transform =
      "translate3d(" + tx.toFixed(1) + "px," + ty.toFixed(1) + "px,0) scale(" + scale.toFixed(4) + ")";
    dlg.dataset.zoomed = scale > 1.001 ? "true" : "false";
    btnReset.textContent = Math.round(scale * 100) + "%";
    btnOut.disabled = scale <= MIN_SCALE + 0.001;
    btnIn.disabled = scale >= MAX_SCALE - 0.001;
  }

  function resetZoom(animate) {
    scale = 1;
    tx = 0;
    ty = 0;
    renderZoom(animate);
  }

  function zoomTo(newScale, clientX, clientY, animate) {
    var target = clamp(newScale, MIN_SCALE, MAX_SCALE);
    if (target <= 1.01) {
      resetZoom(animate);
      return;
    }
    var rect = dlg.getBoundingClientRect();
    var vx = rect.left + rect.width / 2;
    var vy = rect.top + rect.height / 2;
    var dx = (clientX != null ? clientX : vx) - vx;
    var dy = (clientY != null ? clientY : vy) - vy;
    var ratio = target / scale;
    tx = dx - (dx - tx) * ratio;
    ty = dy - (dy - ty) * ratio;
    scale = target;
    renderZoom(animate);
  }

  function show(i) {
    index = (i + links.length) % links.length;
    var a = links[index];
    var thumb = a.querySelector("img");
    resetZoom(false);
    img.src = a.getAttribute("href");
    img.alt = thumb ? thumb.alt : "";
    count.textContent = (index + 1) + " / " + links.length;
    // warm the neighbours so next/prev feels instant
    [index + 1, index - 1].forEach(function (n) {
      var l = links[(n + links.length) % links.length];
      new Image().src = l.getAttribute("href");
    });
  }

  function open(i) {
    show(i);
    if (!dlg.open) {
      document.documentElement.classList.add("has-dialog-open");
      dlg.showModal();
      renderZoom(false);
    }
  }

  links.forEach(function (a, i) {
    a.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault();
      open(i);
    });
  });

  dlg.querySelector("[data-lb-close]").addEventListener("click", function () { dlg.close(); });
  dlg.querySelector("[data-lb-prev]").addEventListener("click", function () { show(index - 1); });
  dlg.querySelector("[data-lb-next]").addEventListener("click", function () { show(index + 1); });

  btnIn.addEventListener("click", function () { zoomTo(scale + 0.5, null, null, true); });
  btnOut.addEventListener("click", function () { zoomTo(scale - 0.5, null, null, true); });
  btnReset.addEventListener("click", function () {
    if (scale > 1.01) resetZoom(true);
    else zoomTo(CLICK_ZOOM, null, null, true);
  });

  /* ---- Backdrop click closes (only if not finishing a pan drag) ---- */
  var suppressClick = false;
  dlg.addEventListener("click", function (e) {
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    if (e.target === dlg) dlg.close();
  });

  /* ---- Keyboard navigation + zoom shortcuts ---- */
  dlg.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft") { e.preventDefault(); show(index - 1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); show(index + 1); }
    else if (e.key === "+" || e.key === "=") { e.preventDefault(); zoomTo(scale + 0.5, null, null, true); }
    else if (e.key === "-" || e.key === "_") { e.preventDefault(); zoomTo(scale - 0.5, null, null, true); }
    else if (e.key === "0") { e.preventDefault(); resetZoom(true); }
  });

  /* ---- Wheel & trackpad pinch zoom toward cursor ---- */
  dlg.addEventListener("wheel", function (e) {
    if (!dlg.open) return;
    e.preventDefault();
    var factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0022));
    zoomTo(scale * factor, e.clientX, e.clientY, false);
  }, { passive: false });

  /* ---- Mouse pan drag & click-to-toggle-zoom ---- */
  var dragging = false;
  var moved = false;
  var dragPointerId = null;
  var startX = 0, startY = 0, startTx = 0, startTy = 0;

  img.addEventListener("pointerdown", function (e) {
    if (e.pointerType === "touch" || e.button !== 0) return;
    dragging = true;
    moved = false;
    dragPointerId = e.pointerId;
    startX = e.clientX;
    startY = e.clientY;
    startTx = tx;
    startTy = ty;
    if (scale > 1.01) {
      dlg.dataset.dragging = "true";
      if (img.setPointerCapture) img.setPointerCapture(e.pointerId);
    }
  });

  window.addEventListener("pointermove", function (e) {
    if (!dragging || e.pointerId !== dragPointerId) return;
    var dx = e.clientX - startX;
    var dy = e.clientY - startY;
    if (Math.hypot(dx, dy) > 5) moved = true;
    if (scale > 1.01) {
      tx = startTx + dx;
      ty = startTy + dy;
      renderZoom(false);
    }
  });

  function endDrag(e) {
    if (!dragging || (e && e.pointerId !== dragPointerId)) return;
    dragging = false;
    dlg.dataset.dragging = "false";
    if (e && img.releasePointerCapture && img.hasPointerCapture && img.hasPointerCapture(e.pointerId)) {
      img.releasePointerCapture(e.pointerId);
    }
    if (moved) {
      suppressClick = true;
      setTimeout(function () { suppressClick = false; }, 0);
    } else if (e && e.target === img) {
      if (scale > 1.01) resetZoom(true);
      else zoomTo(CLICK_ZOOM, e.clientX, e.clientY, true);
    }
    dragPointerId = null;
  }

  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);

  /* ---- Touch: pinch-to-zoom, 1-finger pan (zoomed), swipe (1x), double-tap ---- */
  var touchMode = null; // "swipe" | "pan" | "pinch"
  var swipeX0 = null;
  var touchPanX = 0, touchPanY = 0, touchStartTx = 0, touchStartTy = 0;
  var pinchDist0 = 0, pinchScale0 = 1, pinchMidX0 = 0, pinchMidY0 = 0;
  var lastTapTime = 0, lastTapX = 0, lastTapY = 0;
  var touchMoved = false;

  function touchDist(a, b) {
    return Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
  }

  dlg.addEventListener("touchstart", function (e) {
    if (e.target && e.target.closest && e.target.closest("button")) return;
    if (e.touches.length === 2) {
      touchMode = "pinch";
      touchMoved = true;
      swipeX0 = null;
      var t0 = e.touches[0], t1 = e.touches[1];
      pinchDist0 = touchDist(t0, t1) || 1;
      pinchScale0 = scale;
      pinchMidX0 = (t0.clientX + t1.clientX) / 2;
      pinchMidY0 = (t0.clientY + t1.clientY) / 2;
      touchStartTx = tx;
      touchStartTy = ty;
    } else if (e.touches.length === 1) {
      touchMoved = false;
      var t = e.touches[0];
      if (scale > 1.01) {
        touchMode = "pan";
        touchPanX = t.clientX;
        touchPanY = t.clientY;
        touchStartTx = tx;
        touchStartTy = ty;
      } else {
        touchMode = "swipe";
        swipeX0 = t.clientX;
      }
    }
  }, { passive: true });

  dlg.addEventListener("touchmove", function (e) {
    if (touchMode === "pinch" && e.touches.length === 2) {
      e.preventDefault();
      var t0 = e.touches[0], t1 = e.touches[1];
      var dist = touchDist(t0, t1);
      var midX = (t0.clientX + t1.clientX) / 2;
      var midY = (t0.clientY + t1.clientY) / 2;
      var target = clamp(pinchScale0 * (dist / pinchDist0), MIN_SCALE, MAX_SCALE);
      var rect = dlg.getBoundingClientRect();
      var vx = rect.left + rect.width / 2;
      var vy = rect.top + rect.height / 2;
      var dx0 = pinchMidX0 - vx;
      var dy0 = pinchMidY0 - vy;
      var ratio = target / pinchScale0;
      tx = dx0 - (dx0 - touchStartTx) * ratio + (midX - pinchMidX0);
      ty = dy0 - (dy0 - touchStartTy) * ratio + (midY - pinchMidY0);
      scale = target;
      renderZoom(false);
    } else if (touchMode === "pan" && e.touches.length === 1) {
      e.preventDefault();
      var t = e.touches[0];
      var dx = t.clientX - touchPanX;
      var dy = t.clientY - touchPanY;
      if (Math.hypot(dx, dy) > 5) touchMoved = true;
      tx = touchStartTx + dx;
      ty = touchStartTy + dy;
      renderZoom(false);
    } else if (touchMode === "swipe" && e.touches.length === 1 && swipeX0 !== null) {
      if (Math.abs(e.touches[0].clientX - swipeX0) > 10) touchMoved = true;
    }
  }, { passive: false });

  dlg.addEventListener("touchend", function (e) {
    if (touchMode === "swipe" && swipeX0 !== null && e.changedTouches.length) {
      var dx = e.changedTouches[0].clientX - swipeX0;
      swipeX0 = null;
      if (Math.abs(dx) > 50) {
        show(index + (dx < 0 ? 1 : -1));
        touchMode = null;
        return;
      }
    }
    if (e.touches.length === 0) {
      if (!touchMoved && e.target === img && e.changedTouches.length) {
        var now = Date.now();
        var ct = e.changedTouches[0];
        if (now - lastTapTime < 300 && Math.hypot(ct.clientX - lastTapX, ct.clientY - lastTapY) < 40) {
          if (scale > 1.01) resetZoom(true);
          else zoomTo(CLICK_ZOOM, ct.clientX, ct.clientY, true);
          lastTapTime = 0;
        } else {
          lastTapTime = now;
          lastTapX = ct.clientX;
          lastTapY = ct.clientY;
        }
      }
      touchMode = null;
    } else if (e.touches.length === 1 && touchMode === "pinch") {
      // Dropped from 2 fingers to 1 — seamlessly continue panning if zoomed
      var rem = e.touches[0];
      if (scale > 1.01) {
        touchMode = "pan";
        touchPanX = rem.clientX;
        touchPanY = rem.clientY;
        touchStartTx = tx;
        touchStartTy = ty;
      } else {
        touchMode = null;
      }
    }
  }, { passive: true });

  window.addEventListener("resize", function () {
    if (dlg.open && scale > 1.01) renderZoom(false);
  }, { passive: true });

  dlg.addEventListener("close", function () {
    document.documentElement.classList.remove("has-dialog-open");
    dragging = false;
    dlg.dataset.dragging = "false";
    resetZoom(false);
    img.removeAttribute("src");
  });
})();
