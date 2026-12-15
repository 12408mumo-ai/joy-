(function () {
  "use strict";

  const content = window.RAFNA_CONTENT;
  if (!content) return;

  const qs = (selector, scope = document) => scope.querySelector(selector);
  const qsa = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const escapeHtml = (value) => String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

  const icon = (name, className = "icon") =>
    `<svg class="${className}" aria-hidden="true"><use href="#icon-${name}"></use></svg>`;

  const imageWidths = [160, 400, 800];

  function localImageBase(image) {
    const match = String(image || "").match(/^(?:\.\/)?assets\/images\/([^/?#]+)\.jpg$/);
    return match ? match[1] : null;
  }

  function optimizedSrcset(base, extension) {
    return imageWidths
      .map((width) => `assets/images/optimized/${base}-${width}.${extension} ${width}w`)
      .join(", ");
  }

  function thumbnailImage(image) {
    const base = localImageBase(image);
    return base ? `assets/images/optimized/${base}-160.webp` : image;
  }

  function responsivePicture(image, alt, className, sizes, width, height, loading = "lazy") {
    const base = localImageBase(image);
    const fallbackSrc = base ? `assets/images/optimized/${base}-400.webp` : image;
    const classAttr = className ? ` class="${escapeHtml(className)}"` : "";
    const imageAttributes = `src="${escapeHtml(fallbackSrc)}" alt="${escapeHtml(alt)}" width="${width}" height="${height}" loading="${loading}" decoding="async"`;
    if (!base) return `<img${classAttr} ${imageAttributes}>`;

    return `<picture>
          <source type="image/avif" srcset="${escapeHtml(optimizedSrcset(base, "avif"))}" sizes="${escapeHtml(sizes)}">
          <source type="image/webp" srcset="${escapeHtml(optimizedSrcset(base, "webp"))}" sizes="${escapeHtml(sizes)}">
          <img${classAttr} ${imageAttributes}>
        </picture>`;
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const scrollBehavior = reducedMotion ? "auto" : "smooth";

  const fallbackImage = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="#f7f3e9"/><path d="M90 270h220v-60a30 30 0 0 0-30-30H120a30 30 0 0 0-30 30v60Z" fill="#fffdf7" stroke="#d9bf8d" stroke-width="8"/><path d="M120 180v-30a80 80 0 0 1 160 0v30" fill="none" stroke="#d9bf8d" stroke-width="8"/></svg>'
  )}`;

  document.addEventListener("error", (event) => {
    const target = event.target;
    if (target instanceof HTMLImageElement && !target.dataset.fallbackApplied) {
      target.dataset.fallbackApplied = "true";
      target.src = fallbackImage;
    }
  }, true);

  function whatsappUrl(message) {
    const text = message || content.whatsapp.defaultMessage;
    const phone = String(content.whatsapp.number || "").replace(/\D/g, "");
    const base = phone ? `https://wa.me/${phone}` : "https://api.whatsapp.com/send";
    return `${base}?text=${encodeURIComponent(text)}`;
  }

  function hydrateWhatsAppLinks(scope = document) {
    qsa("[data-whatsapp]", scope).forEach((link) => {
      const message = link.getAttribute("data-whatsapp") || content.whatsapp.defaultMessage;
      link.setAttribute("href", whatsappUrl(message));
      link.setAttribute("target", "_blank");
      link.setAttribute("rel", "noopener noreferrer");
    });
  }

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

    grid.innerHTML = content.products.map((product) => `
      <article class="product-card" id="product-${escapeHtml(product.id)}">
        <div class="product-image">
          ${responsivePicture(product.image, product.alt, "", "(max-width: 600px) 45vw, (max-width: 980px) 30vw, 260px", 1024, 1024)}
        </div>
        <div class="product-body">
          <p class="product-category">${escapeHtml(product.category)}</p>
          <h3 class="product-name">${escapeHtml(product.name)}</h3>
          <p class="product-price">${escapeHtml(product.price)}</p>
          <a class="btn btn-navy product-order"
             href="#"
             data-whatsapp="${escapeHtml(product.message)}"
             aria-label="Order ${escapeHtml(product.name)} on WhatsApp">
            ${icon("whatsapp")}
            <span>Order Now</span>
          </a>
        </div>
      </article>
    `).join("");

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

  /* Desktop dropdowns */
  const dropdowns = qsa("[data-dropdown]");

  function closeDropdowns(except) {
    dropdowns.forEach((dropdown) => {
      if (dropdown === except) return;
      dropdown.classList.remove("is-open");
      const toggle = qs(".dropdown-toggle", dropdown);
      if (toggle) toggle.setAttribute("aria-expanded", "false");
    });
  }

  dropdowns.forEach((dropdown) => {
    const toggle = qs(".dropdown-toggle", dropdown);
    if (!toggle) return;

    toggle.addEventListener("click", (event) => {
      event.stopPropagation();
      const willOpen = !dropdown.classList.contains("is-open");
      closeDropdowns(dropdown);
      dropdown.classList.toggle("is-open", willOpen);
      toggle.setAttribute("aria-expanded", String(willOpen));
    });

    dropdown.addEventListener("mouseenter", () => toggle.setAttribute("aria-expanded", "true"));
    dropdown.addEventListener("mouseleave", () => {
      if (!dropdown.classList.contains("is-open")) toggle.setAttribute("aria-expanded", "false");
    });
    dropdown.addEventListener("focusin", () => toggle.setAttribute("aria-expanded", "true"));
    qsa("a", dropdown).forEach((link) => link.addEventListener("click", () => closeDropdowns()));
  });

  document.addEventListener("click", (event) => {
    if (!event.target.closest("[data-dropdown]")) closeDropdowns();
  });

  /* Mobile menu */
  const header = qs(".site-header");
  const menuToggle = qs(".menu-toggle");
  const mobilePanel = qs("#mobile-panel");
  const menuScrim = qs("#menu-scrim");

  function openMenu() {
    if (!mobilePanel || !menuToggle) return;
    closeDropdowns();
    mobilePanel.hidden = false;
    if (menuScrim) menuScrim.hidden = false;
    document.body.classList.add("menu-open");
    menuToggle.setAttribute("aria-expanded", "true");
    menuToggle.setAttribute("aria-label", "Close menu");
  }

  function closeMenu(restoreFocus = false) {
    if (!mobilePanel || !menuToggle || mobilePanel.hidden) return;
    mobilePanel.hidden = true;
    if (menuScrim) menuScrim.hidden = true;
    document.body.classList.remove("menu-open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open menu");
    if (restoreFocus) menuToggle.focus();
  }

  if (menuToggle) {
    menuToggle.addEventListener("click", () => {
      if (mobilePanel.hidden) openMenu();
      else closeMenu();
    });
  }

  if (menuScrim) menuScrim.addEventListener("click", () => closeMenu());
  qsa("a", mobilePanel || document.createElement("div")).forEach((link) => {
    link.addEventListener("click", () => closeMenu());
  });

  /* Search */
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
        target: "categories"
      })),
      ...content.products.map((product) => ({
        id: product.id,
        name: product.name,
        type: "Product",
        detail: product.price,
        image: product.image,
        target: `product-${product.id}`
      }))
    ];
  }

  function renderSearchResults(query = "") {
    if (!searchResults) return;
    const normalized = query.trim().toLowerCase();
    const matches = searchIndex.filter((item) =>
      `${item.name} ${item.type} ${item.detail}`.toLowerCase().includes(normalized)
    );

    if (!matches.length) {
      searchResults.innerHTML = '<p class="search-empty">No matches yet. Try a product or category name.</p>';
      return;
    }

    searchResults.innerHTML = matches.map((item) => `
      <button class="search-result" type="button" data-result-target="${escapeHtml(item.target)}">
        <img src="${escapeHtml(thumbnailImage(item.image))}" alt="" width="64" height="64" loading="lazy" decoding="async">
        <span class="search-result-copy">
          <strong>${escapeHtml(item.name)}</strong>
          <span>${escapeHtml(item.type)} · ${escapeHtml(item.detail)}</span>
        </span>
        ${icon("arrow", "icon icon-small")}
      </button>
    `).join("");
  }

  function openSearch() {
    if (!searchOverlay || !searchTrigger || !searchInput) return;
    closeMenu();
    closeDropdowns();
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

  if (searchResults) {
    searchResults.addEventListener("click", (event) => {
      const result = event.target.closest("[data-result-target]");
      if (!result) return;
      const target = document.getElementById(result.dataset.resultTarget);
      closeSearch(false);
      if (target) {
        window.setTimeout(() => {
          target.scrollIntoView({ behavior: scrollBehavior, block: "center" });
        }, 60);
      }
    });
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeSearch(true);
      closeMenu(true);
      closeDropdowns();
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

  /* Header state, floating action and navigation feedback */
  const benefits = qs(".benefits");
  const floatingWhatsApp = qs(".floating-whatsapp");

  function updateHeader() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 8);
  }

  function updateFloatingWhatsApp() {
    if (!floatingWhatsApp) return;
    const benefitsCleared = benefits
      ? benefits.getBoundingClientRect().bottom < window.innerHeight - 90
      : window.scrollY > 400;
    floatingWhatsApp.classList.toggle("is-visible", benefitsCleared);
  }

  function updateScrollState() {
    updateHeader();
    updateFloatingWhatsApp();
  }

  window.addEventListener("scroll", updateScrollState, { passive: true });
  updateScrollState();

  qsa('.desktop-nav .nav-link[href^="#"]').forEach((link) => {
    link.addEventListener("click", () => {
      qsa(".desktop-nav .nav-link").forEach((item) => item.classList.remove("is-active"));
      link.classList.add("is-active");
    });
  });

  qsa('.mobile-link[href^="#"]').forEach((link) => {
    link.addEventListener("click", () => {
      qsa(".mobile-link").forEach((item) => item.classList.remove("is-active"));
      link.classList.add("is-active");
    });
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 980) closeMenu();
    updateScrollState();
  });

  const year = qs("#year");
  if (year) year.textContent = String(new Date().getFullYear());

  window.addEventListener("rafna:catalog-updated", renderCatalog);
  renderCatalog();
})();
