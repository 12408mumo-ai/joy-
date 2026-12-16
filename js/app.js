(function () {
  "use strict";

  const content = window.RAFNA_CONTENT;
  const site = window.RAFNA_SITE;
  if (!content || !site) return;

  const {
    qs,
    qsa,
    escapeHtml,
    icon,
    responsivePicture,
    thumbnailImage,
    hydrateWhatsAppLinks,
    stockBadge,
    closeMenu
  } = site;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scrollBehavior = reducedMotion ? "auto" : "smooth";

  function renderCategories() {
    const rail = qs("#category-rail");
    if (!rail) return;

    rail.innerHTML = content.categories.map((category) => `
      <a class="category-card" href="${escapeHtml(category.href)}" aria-label="Explore ${escapeHtml(category.name)}">
        ${responsivePicture(category.image, category.alt, "", "(max-width: 600px) 55vw, 240px", 1024, 1024)}
        <div class="category-label">
          <span>${escapeHtml(category.name)}</span>
          ${icon("arrow")}
        </div>
      </a>
    `).join("");
  }

  function renderProducts() {
    const grid = qs("#product-grid");
    if (!grid) return;

    const products = window.RAFNA_CATALOG?.getFeaturedProducts
      ? window.RAFNA_CATALOG.getFeaturedProducts(4)
      : content.products.slice(0, 4);

    grid.innerHTML = products.map((product) => {
      const isOrder = product.ctaKind === "order";
      return `
      <article class="product-card" id="product-${escapeHtml(product.id)}">
        <div class="product-image">
          <a class="product-media-link" href="${escapeHtml(product.href)}" aria-label="View ${escapeHtml(product.name)} details">
            ${responsivePicture(product.image, product.alt, "", "(max-width: 600px) 45vw, (max-width: 980px) 30vw, 260px", 1024, 1024)}
          </a>
          ${stockBadge(product)}
        </div>
        <div class="product-body">
          <p class="product-category">${escapeHtml(product.category)}</p>
          <h3 class="product-name"><a class="product-name-link" href="${escapeHtml(product.href)}">${escapeHtml(product.name)}</a></h3>
          <p class="product-price">${escapeHtml(product.priceLabel)}</p>
          <a class="btn ${isOrder ? "btn-navy" : "btn-outline"} product-order is-${escapeHtml(product.ctaKind)}"
             href="#"
             data-whatsapp="${escapeHtml(product.message)}"
             data-order-trigger
             data-order-product-id="${escapeHtml(product.id)}"
             aria-label="${escapeHtml(product.orderAriaLabel || `Order ${product.name} on WhatsApp`)}">
            ${icon("whatsapp")}
            <span>${escapeHtml(product.orderLabel)}</span>
          </a>
        </div>
      </article>
    `;
    }).join("");

    hydrateWhatsAppLinks(grid);
  }

  function renderCatalog() {
    renderCategories();
    renderProducts();
    buildSearchIndex();
    hydrateWhatsAppLinks();
    if (searchOverlay && !searchOverlay.hidden) {
      renderSearchResults(searchInput ? searchInput.value : "");
    }
  }

  /* Homepage search overlay */
  const searchOverlay = qs("#search-overlay");
  const searchTrigger = qs(".search-trigger");
  const searchClose = qs(".search-close");
  const searchBackdrop = qs("[data-close-search]");
  const searchInput = qs("#search-input");
  const searchResults = qs("#search-results");
  let lastFocusedElement = null;
  let searchIndex = [];

  function buildSearchIndex() {
    searchIndex = [
      ...content.categories.map((category, index) => ({
        id: `category-${index}`,
        name: category.name,
        type: "Category",
        detail: "Browse collection",
        image: category.image,
        href: category.href,
        keywords: ["category", "collection", category.name.toLowerCase()],
        stockStatus: null
      })),
      ...content.products.map((product) => ({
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

  function renderSearchResults(query = "") {
    if (!searchResults) return;
    const normalized = query.trim().toLowerCase();
    const matches = searchIndex.filter((item) => {
      const haystack = [
        item.name,
        item.type,
        item.detail,
        ...(item.keywords || [])
      ].join(" ").toLowerCase();
      return !normalized || haystack.includes(normalized);
    });

    if (!matches.length) {
      searchResults.innerHTML = '<p class="search-empty">No products match those words. Try “mattress”, “duvet” or “pillows”.</p>';
      return;
    }

    searchResults.innerHTML = matches.map((item) => `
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
    if (!searchOverlay || !searchTrigger || !searchInput) return;
    closeMenu();
    lastFocusedElement = document.activeElement;
    searchOverlay.hidden = false;
    document.body.classList.add("search-open");
    searchTrigger.setAttribute("aria-expanded", "true");
    searchInput.value = "";
    renderSearchResults();
    requestAnimationFrame(() => searchInput.focus());
  }

  function closeSearch(restoreFocus = true) {
    if (!searchOverlay || searchOverlay.hidden) return;
    searchOverlay.hidden = true;
    document.body.classList.remove("search-open");
    if (searchTrigger) searchTrigger.setAttribute("aria-expanded", "false");
    if (restoreFocus && lastFocusedElement && typeof lastFocusedElement.focus === "function") {
      lastFocusedElement.focus();
    }
  }

  if (searchTrigger) {
    searchTrigger.setAttribute("aria-expanded", "false");
    searchTrigger.addEventListener("click", openSearch);
  }
  if (searchClose) searchClose.addEventListener("click", () => closeSearch(true));
  if (searchBackdrop) searchBackdrop.addEventListener("click", () => closeSearch(true));
  if (searchInput) searchInput.addEventListener("input", (event) => renderSearchResults(event.target.value));

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeSearch(true);
      closeMenu(true);
      return;
    }

    if (event.key !== "Tab" || !searchOverlay || searchOverlay.hidden) return;
    const focusable = qsa("button, input, [href]", searchOverlay)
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

  window.addEventListener("rafna:catalog-updated", renderCatalog);
  renderCatalog();
})();
