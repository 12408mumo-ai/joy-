/*
 * Synchronized 10-second colour cycle.
 *
 * The first interval uses the original navy + champagne-gold palette. The next
 * interval uses Forest Green + Champagne + Ivory, and the two keep alternating.
 * A shared timestamp keeps the public site and admin dashboard in the same phase.
 */
(function () {
  "use strict";

  var root = document.documentElement;
  var anchorKey = "rafna-theme-anchor-v1";
  var intervalMs = 10000;
  var classicColour = "#071d47";
  var forestColour = "#123d2e";
  var storedAnchor = null;
  var currentTheme = null;
  var transitionTimer = null;

  try {
    storedAnchor = Number(window.localStorage.getItem(anchorKey));
  } catch (error) {
    storedAnchor = null;
  }

  var anchor = storedAnchor;
  if (!Number.isFinite(anchor) || anchor <= 0 || anchor > Date.now() + intervalMs) {
    anchor = Date.now();
    try {
      window.localStorage.setItem(anchorKey, String(anchor));
    } catch (error) {
      /* The colour cycle still works without persistent storage. */
    }
  }

  function themeForNow() {
    var elapsed = Math.max(0, Date.now() - anchor);
    return Math.floor(elapsed / intervalMs) % 2 === 1 ? "forest" : "classic";
  }

  function applyTheme(animate) {
    var nextTheme = themeForNow();
    if (nextTheme === currentTheme) return;

    if (animate && currentTheme) {
      root.classList.add("theme-transition");
      window.clearTimeout(transitionTimer);
      transitionTimer = window.setTimeout(() => {
        root.classList.remove("theme-transition");
      }, 760);
    }

    currentTheme = nextTheme;
    root.setAttribute("data-theme", nextTheme);
    var themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) {
      themeColor.setAttribute("content", nextTheme === "forest" ? forestColour : classicColour);
    }
  }

  function scheduleNextChange() {
    var elapsed = Math.max(0, Date.now() - anchor);
    var remaining = intervalMs - (elapsed % intervalMs);
    window.setTimeout(() => {
      applyTheme(true);
      scheduleNextChange();
    }, remaining + 25);
  }

  applyTheme(false);
  scheduleNextChange();

  window.addEventListener("storage", (event) => {
    if (event.key !== anchorKey || !event.newValue) return;
    var nextAnchor = Number(event.newValue);
    if (!Number.isFinite(nextAnchor) || nextAnchor <= 0) return;
    anchor = nextAnchor;
    currentTheme = null;
    applyTheme(true);
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      currentTheme = null;
      applyTheme(false);
    }
  });
})();
