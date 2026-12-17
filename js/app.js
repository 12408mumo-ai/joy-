/* Homepage search overlay backed only by the current public catalog snapshot. */
(function () {
  "use strict";

  const site = window.RAFNA_SITE;
  if (!site) return;

  const { qs, qsa, escapeHtml, icon, thumbnailImage, stockBadge, closeMenu } = site;
  const overlay = qs("#search-overlay");
  const trigger = qs(".search-trigger");
  const close = qs(".search-close");
  const backdrop = qs("[data-close-search]");
  const input = qs("#search-input");
  const results = qs("#search-results");
  let lastFocused = null;
  let searchIndex = [];

  function buildSearchIndex() {
    const catalog = window.RAFNA_CATALOG_DATA || { categories: [], products: [] };
    searchIndex = [
      ...catalog.categories.map((category) => ({
        id: `category-${category.id}`,
        name: category.name,
        type: "Category",
        detail: "Browse collection",
        image: category.image,
        href: category.href,
        keywords: [category.name],
        stockStatus: null
      })),
      ...catalog.products.map((product) => ({
        id: product.id,
        name: product.name,
        type: "Product",
        detail: product.priceLabel,
        image: product.image,
        href: product.href,
        keywords: product.keywords || [],
        stockStatus: product.stockStatus
      }))
    ];
  }

  function renderResults(query = "") {
    if (!results) return;
    const normalized = query.trim().toLowerCase();
    const matches = searchIndex.filter((item) => {
      const text = [item.name, item.type, item.detail, ...item.keywords].join(" ").toLowerCase();
      return !normalized || normalized.split(/\s+/).every((term) => text.includes(term));
    });

    if (!matches.length) {
      results.innerHTML = '<p class="search-empty">No published products match those words. Try a different search.</p>';
      return;
    }

    results.innerHTML = matches.map((item) => `
      <a class="search-result" href="${escapeHtml(item.href)}">
        <img src="${escapeHtml(thumbnailImage(item.image))}" alt="" width="64" height="64" loading="lazy" decoding="async">
        <span class="search-result-copy">
          <strong>${escapeHtml(item.name)}</strong>
          <span>${escapeHtml(item.type)} · ${escapeHtml(item.detail)}</span>
        </span>
        ${item.stockStatus ? stockBadge(item.stockStatus) : ""}
        ${icon("arrow", "icon icon-small")}
      </a>
    `).join("");
  }

  function openSearch() {
    if (!overlay || !trigger || !input) return;
    closeMenu();
    lastFocused = document.activeElement;
    overlay.hidden = false;
    document.body.classList.add("search-open");
    trigger.setAttribute("aria-expanded", "true");
    input.value = "";
    renderResults();
    requestAnimationFrame(() => input.focus());
  }

  function closeSearch(restoreFocus = true) {
    if (!overlay || overlay.hidden) return;
    overlay.hidden = true;
    document.body.classList.remove("search-open");
    trigger?.setAttribute("aria-expanded", "false");
    if (restoreFocus && lastFocused instanceof HTMLElement) lastFocused.focus();
  }

  trigger?.setAttribute("aria-expanded", "false");
  trigger?.addEventListener("click", openSearch);
  close?.addEventListener("click", () => closeSearch(true));
  backdrop?.addEventListener("click", () => closeSearch(true));
  input?.addEventListener("input", () => renderResults(input.value));
  window.addEventListener("rafna:catalog-updated", () => {
    buildSearchIndex();
    if (overlay && !overlay.hidden) renderResults(input?.value || "");
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeSearch(true);
      closeMenu(true);
      return;
    }
    if (event.key !== "Tab" || !overlay || overlay.hidden) return;
    const focusable = qsa("button, input, [href]", overlay)
      .filter((element) => !element.disabled && element.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  buildSearchIndex();
})();
