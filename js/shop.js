(function () {
  "use strict";

  const site = window.RAFNA_SITE;
  const utils = window.RAFNA_PRODUCT_UTILS;
  const config = window.RAFNA_ADMIN_CONFIG;
  const catalog = window.RAFNA_CATALOG;
  if (!site || !utils || !catalog) return;

  const { qs, escapeHtml, icon, responsivePicture, stockBadge, productCta, hydrateWhatsAppLinks } = site;

  const elements = {
    form: qs("#shop-filter-form"),
    search: qs("#shop-search"),
    category: qs("#shop-category"),
    min: qs("#shop-min-price"),
    max: qs("#shop-max-price"),
    size: qs("#shop-size"),
    type: qs("#shop-type"),
    sort: qs("#shop-sort"),
    clear: qs("#shop-clear"),
    count: qs("#shop-count"),
    results: qs("#shop-results")
  };

  const params = new URLSearchParams(window.location.search);
  const focusSearchOnLoad = window.location.hash === "#shop-search";
  const state = {
    q: params.get("q") || "",
    category: params.get("category") || "all",
    min: params.get("min") || "",
    max: params.get("max") || "",
    size: params.get("size") || "all",
    type: params.get("type") || "all",
    sort: params.get("sort") || "featured"
  };

  function uniqueCaseInsensitive(values) {
    const seen = new Set();
    return values
      .map((value) => String(value || "").trim())
      .filter((value) => {
        const key = value.toLowerCase();
        if (!value || seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }

  function optionHtml(value, label, selected) {
    return `<option value="${escapeHtml(value)}"${selected ? " selected" : ""}>${escapeHtml(label)}</option>`;
  }

  function populateFilters() {
    const products = catalog.getAllProducts();
    const categories = catalog.getCategories();
    if (!elements.category) return;

    elements.category.innerHTML = [
      optionHtml("all", "All categories", state.category === "all"),
      ...categories.map((category) => optionHtml(category.id, category.name, state.category === category.id))
    ].join("");
    if (!categories.some((category) => category.id === state.category)) state.category = "all";

    const sizes = uniqueCaseInsensitive([
      ...(config.mattressSizes || []),
      ...products.flatMap((product) => product.sizes || [])
    ]);
    const types = uniqueCaseInsensitive([
      ...(config.mattressTypes || []),
      ...products.flatMap((product) => product.types || [])
    ]);

    elements.size.innerHTML = [
      optionHtml("all", "Any size", state.size === "all"),
      ...sizes.map((size) => optionHtml(size, size, state.size.toLowerCase() === size.toLowerCase()))
    ].join("");
    if (state.size !== "all" && !sizes.some((size) => size.toLowerCase() === state.size.toLowerCase())) state.size = "all";

    elements.type.innerHTML = [
      optionHtml("all", "Any type", state.type === "all"),
      ...types.map((type) => optionHtml(type, type, state.type.toLowerCase() === type.toLowerCase()))
    ].join("");
    if (state.type !== "all" && !types.some((type) => type.toLowerCase() === state.type.toLowerCase())) state.type = "all";
  }

  function syncInputs() {
    if (elements.search) elements.search.value = state.q;
    if (elements.min) elements.min.value = state.min;
    if (elements.max) elements.max.value = state.max;
    if (elements.category) elements.category.value = state.category;
    if (elements.size) elements.size.value = state.size;
    if (elements.type) elements.type.value = state.type;
    if (elements.sort) elements.sort.value = state.sort;
  }

  function syncUrl() {
    const url = new URL(window.location.href);
    const keys = ["q", "category", "min", "max", "size", "type", "sort"];
    keys.forEach((key) => {
      const value = state[key];
      if (!value || value === "all" || (key === "sort" && value === "featured")) url.searchParams.delete(key);
      else url.searchParams.set(key, value);
    });
    url.hash = "";
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  }

  function searchText(product) {
    return [
      product.name,
      product.description,
      product.category,
      product.priceLabel,
      ...(product.keywords || []),
      ...(product.sizes || []),
      ...(product.types || []),
      ...(product.variants || []),
      ...(product.specs || []).map((spec) => `${spec.label} ${spec.value}`)
    ].join(" ").toLowerCase();
  }

  function filteredProducts() {
    const query = state.q.trim().toLowerCase();
    const tokens = query.split(/\s+/).filter(Boolean);
    const min = Number(state.min);
    const max = Number(state.max);
    const hasMin = state.min !== "" && Number.isFinite(min);
    const hasMax = state.max !== "" && Number.isFinite(max);

    let products = catalog.getAllProducts().filter((product) => {
      if (!product.published) return false;
      const text = searchText(product);
      if (!tokens.every((token) => text.includes(token))) return false;
      if (state.category !== "all" && product.categoryId !== state.category) return false;
      if (hasMin && product.price < min) return false;
      if (hasMax && product.price > max) return false;
      if (state.size !== "all" && !(product.sizes || []).some((size) => size.toLowerCase() === state.size.toLowerCase())) return false;
      if (state.type !== "all" && !(product.types || []).some((type) => type.toLowerCase() === state.type.toLowerCase())) return false;
      return true;
    });

    if (state.sort === "price-asc") products.sort((a, b) => a.price - b.price);
    else if (state.sort === "price-desc") products.sort((a, b) => b.price - a.price);
    else if (state.sort === "name-asc") products.sort((a, b) => a.name.localeCompare(b.name));
    else products.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || a.name.localeCompare(b.name));

    return products;
  }

  function productCard(product) {
    const cta = productCta(product, { compact: true });
    const isOrder = cta.kind === "order";
    return `
      <article class="product-card shop-product-card">
        <div class="product-image">
          <a class="product-media-link" href="${escapeHtml(product.href)}" aria-label="View ${escapeHtml(product.name)} details">
            ${responsivePicture(product.image, product.alt, "", "(max-width: 600px) 45vw, (max-width: 980px) 30vw, 300px", 1024, 1024)}
          </a>
          ${stockBadge(product)}
        </div>
        <div class="product-body">
          <p class="product-category">${escapeHtml(product.category)}</p>
          <h3 class="product-name"><a class="product-name-link" href="${escapeHtml(product.href)}">${escapeHtml(product.name)}</a></h3>
          <p class="product-price">${escapeHtml(product.priceLabel)}</p>
          <a class="btn ${isOrder ? "btn-navy" : "btn-outline"} product-order is-${cta.kind}"
             href="#"
             data-whatsapp="${escapeHtml(cta.message)}"
             data-order-trigger
             data-order-product-id="${escapeHtml(product.id)}"
             aria-label="${escapeHtml(cta.ariaLabel || `Order ${product.name} on WhatsApp`)}">
            ${icon("whatsapp")}
            <span>${escapeHtml(cta.label)}</span>
          </a>
        </div>
      </article>
    `;
  }

  function render() {
    if (!elements.results) return;
    const products = filteredProducts();
    syncUrl();

    if (elements.count) {
      elements.count.textContent = products.length === 1
        ? "1 product found"
        : `${products.length} products found`;
    }

    if (!products.length) {
      elements.results.innerHTML = `
        <div class="shop-empty">
          <span class="empty-icon">${icon("search")}</span>
          <h2>No products match your search</h2>
          <p>Try a different product name, widen the price range or clear all filters.</p>
          <button class="btn btn-navy" type="button" data-action="clear-filters">Clear all filters</button>
        </div>
      `;
      return;
    }

    elements.results.innerHTML = products.map(productCard).join("");
    hydrateWhatsAppLinks(elements.results);
  }

  function clearAll() {
    Object.assign(state, {
      q: "",
      category: "all",
      min: "",
      max: "",
      size: "all",
      type: "all",
      sort: "featured"
    });
    syncInputs();
    render();
  }

  function attachEvents() {
    if (elements.form) elements.form.addEventListener("submit", (event) => event.preventDefault());
    if (elements.search) {
      elements.search.addEventListener("input", (event) => {
        state.q = event.target.value;
        render();
      });
    }
    [elements.min, elements.max].forEach((input) => {
      if (!input) return;
      input.addEventListener("input", (event) => {
        state[input === elements.min ? "min" : "max"] = event.target.value;
        render();
      });
    });
    [
      [elements.category, "category"],
      [elements.size, "size"],
      [elements.type, "type"],
      [elements.sort, "sort"]
    ].forEach(([select, key]) => {
      if (!select) return;
      select.addEventListener("change", (event) => {
        state[key] = event.target.value;
        render();
      });
    });
    if (elements.clear) elements.clear.addEventListener("click", clearAll);
    document.addEventListener("click", (event) => {
      if (event.target.closest('[data-action="clear-filters"]')) clearAll();
    });
    window.addEventListener("rafna:catalog-updated", () => {
      populateFilters();
      syncInputs();
      render();
    });
  }

  populateFilters();
  syncInputs();
  attachEvents();
  render();

  if (focusSearchOnLoad && elements.search) {
    window.requestAnimationFrame(() => {
      elements.search.scrollIntoView({ block: "center", behavior: "smooth" });
      elements.search.focus({ preventScroll: true });
    });
  }
})();
