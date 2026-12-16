(function () {
  "use strict";

  const config = window.RAFNA_ADMIN_CONFIG;
  const store = window.RAFNA_ADMIN_STORE;
  const utils = window.RAFNA_PRODUCT_UTILS;
  if (!config || !store) return;

  const qs = (selector, scope = document) => scope.querySelector(selector);
  const qsa = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const escapeHtml = (value) => String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
  const icon = (name, className = "icon") =>
    `<svg class="${className}" aria-hidden="true"><use href="#icon-${name}"></use></svg>`;

  const placeholderImage = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240"><rect width="240" height="240" fill="#f8efdb"/><rect x="48" y="112" width="144" height="54" rx="12" fill="#071d47"/><rect x="70" y="88" width="100" height="36" rx="10" fill="#d8a441"/><path d="M70 166v14M170 166v14" stroke="#071d47" stroke-width="7" stroke-linecap="round"/></svg>'
  )}`;

  document.addEventListener("error", (event) => {
    const target = event.target;
    if (target instanceof HTMLImageElement && !target.dataset.fallbackApplied) {
      target.dataset.fallbackApplied = "true";
      target.src = placeholderImage;
    }
  }, true);

  function localImageBase(image) {
    const match = String(image || "").match(/^(?:\.\.\/)?assets\/images\/([^/?#]+)\.jpg$/);
    return match ? match[1] : null;
  }

  function optimizedImage(image, width, extension = "webp") {
    const base = localImageBase(image);
    return base ? `../assets/images/optimized/${base}-${width}.${extension}` : image;
  }

  function optimizedSrcset(base, extension) {
    return [400, 800]
      .map((width) => `../assets/images/optimized/${base}-${width}.${extension} ${width}w`)
      .join(", ");
  }

  function responsiveCategoryPicture(category) {
    const image = category.image || placeholderImage;
    const base = localImageBase(image);
    const fallbackSrc = base ? `../assets/images/optimized/${base}-400.webp` : image;
    const imageAttributes = `class="category-image" src="${escapeHtml(fallbackSrc)}" alt="${escapeHtml(category.name)} category photo" width="1024" height="1024" loading="lazy" decoding="async"`;
    if (!base) return `<img ${imageAttributes}>`;

    return `<picture>
          <source type="image/avif" srcset="${escapeHtml(optimizedSrcset(base, "avif"))}" sizes="(max-width: 720px) 100vw, 360px">
          <source type="image/webp" srcset="${escapeHtml(optimizedSrcset(base, "webp"))}" sizes="(max-width: 720px) 100vw, 360px">
          <img ${imageAttributes}>
        </picture>`;
  }
  const stockStatuses = config.stockStatuses || [
    { id: "in-stock", label: "In Stock" },
    { id: "out-of-stock", label: "Out of Stock" },
    { id: "on-request", label: "Available on Request" }
  ];

  function stockLabel(status) {
    return utils?.stockLabel ? utils.stockLabel(status) : (stockStatuses.find((item) => item.id === status)?.label || "In Stock");
  }

  function stockClass(status) {
    return utils?.stockClass ? utils.stockClass(status) : `stock-${status || "in-stock"}`;
  }

  function stockBadge(status) {
    return `<span class="stock-badge ${stockClass(status)}">${escapeHtml(stockLabel(status))}</span>`;
  }

  function stockSelect(product) {
    return `
      <select class="stock-select ${stockClass(product.stockStatus)}" data-stock-id="${escapeHtml(product.id)}" aria-label="Stock status for ${escapeHtml(product.name)}">
        ${stockStatuses.map((status) => `<option value="${escapeHtml(status.id)}"${product.stockStatus === status.id ? " selected" : ""}>${escapeHtml(status.label)}</option>`).join("")}
      </select>
    `;
  }

  function featuredToggle(product) {
    return `
      <label class="featured-toggle" title="Show on homepage featured products">
        <input type="checkbox" data-featured-id="${escapeHtml(product.id)}"${product.featured ? " checked" : ""}>
        <span>Featured</span>
      </label>
    `;
  }

  function splitList(value) {
    return utils?.splitList ? utils.splitList(value) : [];
  }

  function parseSpecs(value) {
    return utils?.parseSpecs ? utils.parseSpecs(value) : [];
  }

  function specsToText(value) {
    return utils?.specsToText ? utils.specsToText(value) : "";
  }

  const view = qs("#view");
  const pageTitle = qs("#page-title");
  const mobilePageTitle = qs("#mobile-page-title");
  const sidebar = qs("#sidebar");
  const mobileScrim = qs("#mobile-scrim");
  const mobileMenuBtn = qs("#mobile-menu-btn");
  const profileBtn = qs("#profile-btn");
  const accountDropdown = qs("#account-dropdown");
  const modalBackdrop = qs("#modal-backdrop");
  const modal = qs("#modal");
  const toastRegion = qs("#toast-region");

  const state = {
    route: "dashboard",
    routeId: null,
    productSearch: "",
    productCategory: "all",
    productPage: 1,
    form: null,
    formErrors: {},
    saving: false,
    editingCategoryId: null,
    categoryImage: "",
    imageProcessing: false,
    lastFocused: null,
    accountOpen: false
  };

  const pageTitles = {
    dashboard: "Dashboard",
    products: "Products",
    "add-product": "Add New Product",
    "edit-product": "Edit Product",
    categories: "Product Categories"
  };

  const fieldErrorIds = {
    name: "name-error",
    categoryId: "category-error",
    price: "price-error",
    description: "description-error",
    image: "image-error"
  };

  function formatPrice(value) {
    return `KSh ${Number(value || 0).toLocaleString("en-KE")}`;
  }

  function categoryName(id) {
    const category = store.getCategories().find((item) => item.id === id);
    return category ? category.name : "Uncategorized";
  }

  function plural(count, singular, pluralWord) {
    return `${count} ${count === 1 ? singular : pluralWord}`;
  }

  function routeFromHash() {
    const raw = window.location.hash.replace(/^#\/?/, "");
    const [name, id] = raw.split("/");
    const allowed = ["dashboard", "products", "add-product", "edit-product", "categories"];
    return allowed.includes(name) ? { name, id: id ? decodeURIComponent(id) : null } : { name: "dashboard", id: null };
  }

  function navigate(route) {
    const nextHash = `#${route}`;
    if (window.location.hash === nextHash) renderRoute();
    else window.location.hash = nextHash;
  }

  function setActiveNav(routeName) {
    const activeRoute = routeName === "edit-product" ? "products" : routeName;
    qsa(".nav-item").forEach((item) => {
      item.classList.toggle("is-active", item.dataset.route === activeRoute);
      if (item.dataset.route === activeRoute) item.setAttribute("aria-current", "page");
      else item.removeAttribute("aria-current");
    });
  }

  function renderRoute() {
    const route = routeFromHash();
    const previousRoute = state.route;
    if (route.name === "products" && previousRoute !== "products") state.productPage = 1;
    state.route = route.name;
    state.routeId = route.id;

    const title = pageTitles[route.name] || "Dashboard";
    pageTitle.textContent = title;
    mobilePageTitle.textContent = title;
    document.title = `${title} | RAFNA Investments Admin`;
    setActiveNav(route.name);
    closeSidebar();
    closeAccountMenu();

    if (route.name === "dashboard") {
      view.innerHTML = renderDashboard();
    } else if (route.name === "products") {
      view.innerHTML = renderProductsView();
    } else if (route.name === "add-product") {
      state.form = emptyProductForm();
      state.formErrors = {};
      view.innerHTML = renderProductForm(false);
      setupFormInteractions();
    } else if (route.name === "edit-product") {
      const product = store.getProduct(route.id);
      if (!product) {
        showToast("That product could not be found.", "error");
        window.location.hash = "#products";
        return;
      }
      state.form = productFormFromRecord(product);
      state.formErrors = {};
      view.innerHTML = renderProductForm(true);
      setupFormInteractions();
    } else if (route.name === "categories") {
      view.innerHTML = renderCategoriesView();
    }

    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function summaryCard(iconName, label, value, caption) {
    return `
      <article class="summary-card">
        <div class="summary-card-top">
          <span class="summary-icon">${icon(iconName)}</span>
          <span class="summary-indicator" aria-hidden="true"></span>
        </div>
        <p class="summary-label">${escapeHtml(label)}</p>
        <strong class="summary-number">${escapeHtml(value)}</strong>
        <p class="summary-foot"><span class="gold-dot" aria-hidden="true"></span>${escapeHtml(caption)}</p>
      </article>
    `;
  }

  function renderDashboard() {
    const products = store.getProducts();
    const categories = store.getCategories();
    const recentCount = products.filter((product) => product.isRecent).length;
    const recentProducts = products.slice(0, 4);

    return `
      <section class="welcome-panel">
        <div class="welcome-copy">
          <p class="eyebrow"><span class="eyebrow-line"></span> Catalogue overview</p>
          <h2>Your website products, in one place.</h2>
          <p>Add, edit or remove the items customers see on the public RAFNA Investments website.</p>
        </div>
        <a class="btn btn-gold welcome-cta" href="#add-product">
          ${icon("plus")} Add New Product
        </a>
      </section>

      <div class="summary-grid" aria-label="Catalogue summary">
        ${summaryCard("box", "Total Products", products.length, "In the demo catalogue")}
        ${summaryCard("folder", "Total Categories", categories.length, "Available groups")}
        ${summaryCard("clock", "Recently Added Products", recentCount, "Latest demo entries")}
      </div>

      <section class="panel recent-panel">
        <div class="panel-head">
          <div>
            <p class="eyebrow"><span class="eyebrow-line"></span> Recent activity</p>
            <h2>Recently Added Products</h2>
          </div>
          <div class="panel-head-actions">
            <a class="text-link" href="#products">View all ${icon("arrow-right", "icon icon-small")}</a>
            <a class="btn btn-navy btn-small" href="#add-product">${icon("plus", "icon icon-small")} Add New Product</a>
          </div>
        </div>
        <div class="desktop-only table-wrap">
          ${renderProductTable(recentProducts, true)}
        </div>
        <div class="mobile-only mobile-product-list">
          ${recentProducts.map((product) => renderProductCard(product, true)).join("")}
        </div>
      </section>
    `;
  }

  function renderProductTable(products, includeDate) {
    if (!products.length) return renderEmptyState("No products yet", "Add your first product to start building the catalogue.", "Add New Product", "#add-product");

    return `
      <table class="data-table">
        <thead>
          <tr>
            <th>Product</th>
            <th>Category</th>
            <th>Price</th>
            <th>Stock</th>
            <th>Featured</th>
            ${includeDate ? "<th>Date added</th>" : ""}
            <th class="actions-column">Actions</th>
          </tr>
        </thead>
        <tbody>
          ${products.map((product) => `
            <tr>
              <td>
                <div class="product-cell">
                  <img class="product-thumb" src="${escapeHtml(optimizedImage(product.image || placeholderImage, 160))}" alt="${escapeHtml(product.name)}" width="64" height="64" loading="lazy" decoding="async">
                  <div>
                    <strong>${escapeHtml(product.name)}</strong>
                    <span>${escapeHtml(product.description ? product.description.slice(0, 54) + (product.description.length > 54 ? "…" : "") : "No description")}</span>
                  </div>
                </div>
              </td>
              <td><span class="category-pill">${escapeHtml(categoryName(product.categoryId))}</span></td>
              <td class="price-cell">${escapeHtml(formatPrice(product.price))}</td>
              <td class="stock-cell">${stockSelect(product)}</td>
              <td class="featured-cell">${featuredToggle(product)}</td>
              ${includeDate ? `<td class="date-cell">${escapeHtml(product.dateLabel || "—")}</td>` : ""}
              <td>
                <div class="table-actions">
                  <button class="action-btn" type="button" data-action="edit-product" data-id="${escapeHtml(product.id)}" aria-label="Edit ${escapeHtml(product.name)}">
                    ${icon("edit", "icon icon-small")}
                  </button>
                  <button class="action-btn danger" type="button" data-action="delete-product" data-id="${escapeHtml(product.id)}" aria-label="Delete ${escapeHtml(product.name)}">
                    ${icon("trash", "icon icon-small")}
                  </button>
                </div>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `;
  }

  function renderProductCard(product, includeDate) {
    return `
      <article class="product-card-admin">
        <div class="product-card-top">
          <img class="product-thumb" src="${escapeHtml(optimizedImage(product.image || placeholderImage, 160))}" alt="${escapeHtml(product.name)}" width="64" height="64" loading="lazy" decoding="async">
          <div class="product-card-copy">
            <span class="card-category">${escapeHtml(categoryName(product.categoryId))}</span>
            <h3>${escapeHtml(product.name)}</h3>
            <strong>${escapeHtml(formatPrice(product.price))}</strong>
            ${includeDate ? `<span class="card-date">Added ${escapeHtml(product.dateLabel || "recently")}</span>` : ""}
            <div class="card-status-row">${stockBadge(product.stockStatus)}${product.featured ? '<span class="featured-pill">Featured</span>' : ""}</div>
          </div>
        </div>
        <div class="product-card-meta">
          ${stockSelect(product)}
          ${featuredToggle(product)}
        </div>
        <div class="product-card-actions">
          <button class="btn btn-outline btn-small" type="button" data-action="edit-product" data-id="${escapeHtml(product.id)}">
            ${icon("edit", "icon icon-small")} Edit
          </button>
          <button class="btn btn-outline btn-small danger-outline" type="button" data-action="delete-product" data-id="${escapeHtml(product.id)}">
            ${icon("trash", "icon icon-small")} Delete
          </button>
        </div>
      </article>
    `;
  }

  function renderEmptyState(title, message, actionLabel, actionHref) {
    return `
      <div class="empty-state">
        <span class="empty-icon">${icon("box")}</span>
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(message)}</p>
        ${actionHref ? `<a class="btn btn-navy btn-small" href="${escapeHtml(actionHref)}">${icon("plus", "icon icon-small")} ${escapeHtml(actionLabel)}</a>` : ""}
      </div>
    `;
  }

  function renderProductsView() {
    const categories = store.getCategories();
    if (state.productCategory !== "all" && !categories.some((category) => category.id === state.productCategory)) {
      state.productCategory = "all";
    }

    return `
      <section class="page-intro">
        <div>
          <p class="eyebrow"><span class="eyebrow-line"></span> Catalogue management</p>
          <h2>Product catalogue</h2>
          <p>Search, filter and manage every product shown on the public website.</p>
        </div>
        <div class="intro-note">
          ${icon("info")}
          <span>Designed to sync through Supabase.</span>
        </div>
      </section>

      <section class="panel products-panel">
        <div class="toolbar">
          <label class="search-field" for="product-search">
            ${icon("search")}
            <input id="product-search" type="search" placeholder="Search products..." autocomplete="off" value="${escapeHtml(state.productSearch)}">
          </label>
          <label class="select-field" for="category-filter">
            <span>Category</span>
            <select id="category-filter">
              <option value="all"${state.productCategory === "all" ? " selected" : ""}>All categories</option>
              ${categories.map((category) => `
                <option value="${escapeHtml(category.id)}"${state.productCategory === category.id ? " selected" : ""}>${escapeHtml(category.name)}</option>
              `).join("")}
            </select>
            ${icon("chevron", "icon icon-small select-chevron")}
          </label>
          <a class="btn btn-navy toolbar-add" href="#add-product">${icon("plus")} Add New Product</a>
        </div>
        <div id="products-results">${renderProductsResults()}</div>
      </section>
    `;
  }

  function filteredProducts() {
    let products = store.getProducts();
    const query = state.productSearch.trim().toLowerCase();
    if (query) {
      products = products.filter((product) =>
        `${product.name} ${categoryName(product.categoryId)} ${product.description || ""}`.toLowerCase().includes(query)
      );
    }
    if (state.productCategory !== "all") {
      products = products.filter((product) => product.categoryId === state.productCategory);
    }
    return products;
  }

  function renderProductsResults() {
    const products = filteredProducts();
    const total = products.length;
    const pages = Math.max(1, Math.ceil(total / config.pageSize));
    state.productPage = Math.min(Math.max(1, state.productPage), pages);
    const start = (state.productPage - 1) * config.pageSize;
    const pageProducts = products.slice(start, start + config.pageSize);

    if (!total) {
      return renderEmptyState("No matching products", "Try another search term or category filter.", "", "");
    }

    return `
      <div class="desktop-only table-wrap">
        ${renderProductTable(pageProducts, false)}
      </div>
      <div class="mobile-only mobile-product-list">
        ${pageProducts.map((product) => renderProductCard(product, true)).join("")}
      </div>
      ${renderPagination(start, total, pages)}
    `;
  }

  function renderPagination(start, total, pages) {
    const from = total ? start + 1 : 0;
    const to = Math.min(start + config.pageSize, total);
    const pageButtons = Array.from({ length: pages }, (_, index) => index + 1).map((page) => `
      <button class="page-btn${page === state.productPage ? " is-active" : ""}" type="button" data-page="${page}" aria-label="Page ${page}"${page === state.productPage ? ' aria-current="page"' : ""}>${page}</button>
    `).join("");

    return `
      <div class="pagination">
        <p>Showing <strong>${from}–${to}</strong> of <strong>${total}</strong> products</p>
        <div class="pagination-controls">
          <button class="page-btn" type="button" data-page="${state.productPage - 1}" aria-label="Previous page"${state.productPage === 1 ? " disabled" : ""}>${icon("arrow-left", "icon icon-small")}</button>
          ${pageButtons}
          <button class="page-btn" type="button" data-page="${state.productPage + 1}" aria-label="Next page"${state.productPage === pages ? " disabled" : ""}>${icon("arrow-right", "icon icon-small")}</button>
        </div>
      </div>
    `;
  }

  function refreshProductsResults() {
    const results = qs("#products-results");
    if (results) results.innerHTML = renderProductsResults();
  }

  function emptyProductForm() {
    return {
      name: "",
      categoryId: "",
      price: "",
      description: "",
      image: "",
      galleryImages: [],
      sizes: "",
      variants: "",
      types: "",
      keywords: "",
      specs: "",
      stockStatus: "in-stock",
      featured: false,
      published: true
    };
  }

  function productFormFromRecord(product) {
    const normalized = utils?.normalizeProduct ? utils.normalizeProduct(product) : product;
    const images = normalized.images || [];
    return {
      name: normalized.name || "",
      categoryId: normalized.categoryId || "",
      price: String(normalized.price || ""),
      description: normalized.description || "",
      image: normalized.image || "",
      galleryImages: images.filter((image) => image && image !== normalized.image).slice(0, config.maxGalleryImages || 5),
      sizes: (normalized.sizes || []).join(", "),
      variants: (normalized.variants || []).join(", "),
      types: (normalized.types || []).join(", "),
      keywords: (normalized.keywords || []).join(", "),
      specs: specsToText(normalized.specs || []),
      stockStatus: normalized.stockStatus || "in-stock",
      featured: Boolean(normalized.featured),
      published: normalized.published !== false
    };
  }

  function renderProductForm(isEdit) {
    const categories = store.getCategories();
    const heading = isEdit ? "Edit Product" : "Add New Product";
    const intro = isEdit
      ? "Update the details below, then save your changes."
      : "Complete a few simple details to add a product to the public catalogue.";
    const saveLabel = isEdit ? "Save Changes" : "Save Product";

    return `
      <section class="page-intro form-intro">
        <a class="back-link" href="#products">${icon("arrow-left", "icon icon-small")} Back to products</a>
        <div>
          <p class="eyebrow"><span class="eyebrow-line"></span> ${isEdit ? "Edit catalogue item" : "New catalogue item"}</p>
          <h2>${heading}</h2>
          <p>${intro}</p>
        </div>
      </section>

      <form class="product-form" id="product-form" novalidate>
        <section class="panel form-panel">
          <div class="panel-head compact">
            <div>
              <p class="eyebrow"><span class="eyebrow-line"></span> Required details</p>
              <h2>Product information</h2>
            </div>
          </div>
          <div class="form-grid">
            <div class="field field-full">
              <label for="product-name">Product Name <span>*</span></label>
              <input class="input" id="product-name" data-form-field="name" type="text" placeholder="e.g. Orthopaedic Mattress" value="${escapeHtml(state.form.name)}" aria-describedby="name-error">
              <p class="field-error" id="name-error">${escapeHtml(state.formErrors.name || "")}</p>
            </div>

            <div class="field">
              <label for="product-category">Category <span>*</span></label>
              <div class="select-wrap">
                <select class="input select-input" id="product-category" data-form-field="categoryId" aria-describedby="category-error">
                  <option value="">Choose a category</option>
                  ${categories.map((category) => `
                    <option value="${escapeHtml(category.id)}"${state.form.categoryId === category.id ? " selected" : ""}>${escapeHtml(category.name)}</option>
                  `).join("")}
                </select>
                ${icon("chevron", "icon icon-small select-chevron")}
              </div>
              <p class="field-error" id="category-error">${escapeHtml(state.formErrors.categoryId || "")}</p>
            </div>

            <div class="field">
              <label for="product-price">Price (KSh) <span>*</span></label>
              <div class="price-wrap">
                <span class="price-prefix">KSh</span>
                <input class="input price-input" id="product-price" data-form-field="price" type="number" min="1" step="1" placeholder="0" value="${escapeHtml(state.form.price)}" aria-describedby="price-error">
              </div>
              <p class="field-error" id="price-error">${escapeHtml(state.formErrors.price || "")}</p>
            </div>

            <div class="field field-full">
              <label for="product-description">Product Description <span>*</span></label>
              <textarea class="input textarea" id="product-description" data-form-field="description" rows="4" placeholder="Describe the product in simple, customer-friendly language." aria-describedby="description-error">${escapeHtml(state.form.description)}</textarea>
              <p class="field-error" id="description-error">${escapeHtml(state.formErrors.description || "")}</p>
            </div>
          </div>
        </section>

        <section class="panel form-panel">
          <div class="panel-head compact">
            <div>
              <p class="eyebrow"><span class="eyebrow-line"></span> Availability</p>
              <h2>Stock & visibility</h2>
            </div>
          </div>
          <div class="form-grid">
            <div class="field">
              <label for="product-stock">Stock status</label>
              <div class="select-wrap">
                <select class="input select-input" id="product-stock" data-form-field="stockStatus">
                  ${stockStatuses.map((status) => `<option value="${escapeHtml(status.id)}"${state.form.stockStatus === status.id ? " selected" : ""}>${escapeHtml(status.label)}</option>`).join("")}
                </select>
                ${icon("chevron", "icon icon-small select-chevron")}
              </div>
              <p class="field-hint">Out-of-stock products show a restocking enquiry instead of a normal order button.</p>
            </div>
            <div class="field">
              <span class="field-label">Display options</span>
              <label class="check-row" for="product-featured">
                <input type="checkbox" id="product-featured" data-form-field="featured"${state.form.featured ? " checked" : ""}>
                <span>Featured on homepage</span>
              </label>
              <label class="check-row" for="product-published">
                <input type="checkbox" id="product-published" data-form-field="published"${state.form.published ? " checked" : ""}>
                <span>Published for customers</span>
              </label>
            </div>
          </div>
        </section>

        <section class="panel form-panel">
          <div class="panel-head compact">
            <div>
              <p class="eyebrow"><span class="eyebrow-line"></span> Product options</p>
              <h2>Sizes, variants & specifications</h2>
            </div>
          </div>
          <div class="form-grid">
            <div class="field">
              <label for="product-sizes">Available sizes</label>
              <input class="input" id="product-sizes" data-form-field="sizes" type="text" placeholder="e.g. 3ft, 4ft6, 5ft, 6ft" value="${escapeHtml(state.form.sizes)}">
              <p class="field-hint">Separate each size with a comma.</p>
            </div>
            <div class="field">
              <label for="product-types">Mattress type</label>
              <input class="input" id="product-types" data-form-field="types" type="text" placeholder="e.g. Foam, Spring, Orthopaedic" value="${escapeHtml(state.form.types)}">
              <p class="field-hint">Used by the shop type filter.</p>
            </div>
            <div class="field">
              <label for="product-variants">Variants</label>
              <input class="input" id="product-variants" data-form-field="variants" type="text" placeholder="e.g. Firm, Medium, Plush" value="${escapeHtml(state.form.variants)}">
            </div>
            <div class="field">
              <label for="product-keywords">Search keywords</label>
              <input class="input" id="product-keywords" data-form-field="keywords" type="text" placeholder="e.g. back support, breathable" value="${escapeHtml(state.form.keywords)}">
            </div>
            <div class="field field-full">
              <label for="product-specs">Specifications</label>
              <textarea class="input textarea" id="product-specs" data-form-field="specs" rows="5" placeholder="One per line, for example:
Material: Cotton blend
Warranty: 5 years">${escapeHtml(state.form.specs)}</textarea>
              <p class="field-hint">Write one “Label: value” pair per line.</p>
            </div>
          </div>
        </section>

        <section class="panel form-panel image-panel">
          <div class="panel-head compact">
            <div>
              <p class="eyebrow"><span class="eyebrow-line"></span> Product photo</p>
              <h2>Main product image</h2>
            </div>
          </div>
          <div class="image-panel-body">
            <div class="upload-zone" id="upload-zone" aria-label="Main product image upload area"></div>
            <input id="product-image-input" type="file" accept="${escapeHtml(config.allowedImageTypes.join(","))}" hidden>
            <p class="upload-help">JPG, PNG or WebP · Maximum ${config.maxImageSizeMB} MB. Large images are resized automatically for this demo.</p>
            <p class="field-error image-error" id="image-error">${escapeHtml(state.formErrors.image || "")}</p>
          </div>
        </section>

        <section class="panel form-panel image-panel">
          <div class="panel-head compact">
            <div>
              <p class="eyebrow"><span class="eyebrow-line"></span> Gallery</p>
              <h2>Additional product images</h2>
            </div>
          </div>
          <div class="image-panel-body">
            <div class="upload-zone gallery-upload-zone" id="gallery-upload-zone" aria-label="Additional product image upload area"></div>
            <input id="gallery-image-input" type="file" accept="${escapeHtml(config.allowedImageTypes.join(","))}" multiple hidden>
            <p class="upload-help">Add up to ${config.maxGalleryImages || 5} extra photos. They appear in the product-page gallery.</p>
          </div>
        </section>

        <div class="form-actions">
          <button class="btn btn-outline" type="button" data-action="cancel-product-form">Cancel</button>
          <button class="btn btn-navy" type="submit" id="save-product-btn">${icon("check", "icon icon-small")} ${saveLabel}</button>
        </div>
      </form>
    `;
  }

  function renderImagePreview() {
    const zone = qs("#upload-zone");
    if (!zone) return;

    if (state.form.image) {
      zone.classList.add("has-image");
      zone.innerHTML = `
        <div class="preview-frame">
          <img src="${escapeHtml(optimizedImage(state.form.image, 800))}" alt="Selected product image preview">
        </div>
        <div class="preview-actions">
          <button class="btn btn-outline btn-small" type="button" data-action="replace-image">${icon("upload", "icon icon-small")} Replace</button>
          <button class="btn btn-outline btn-small danger-outline" type="button" data-action="remove-image">${icon("trash", "icon icon-small")} Remove</button>
        </div>
      `;
    } else {
      zone.classList.remove("has-image");
      zone.innerHTML = `
        <span class="upload-icon">${icon("upload")}</span>
        <p class="upload-title">Drag and drop an image here</p>
        <p class="upload-or">or</p>
        <button class="btn btn-outline btn-small" type="button" data-action="browse-image">Browse files</button>
        <p class="upload-hint">Use a clear, well-lit product photo</p>
      `;
    }
  }

  function attachImageUpload(zone, input, onFile) {
    if (!zone || !input) return;

    ["dragenter", "dragover"].forEach((eventName) => {
      zone.addEventListener(eventName, (event) => {
        event.preventDefault();
        zone.classList.add("is-dragging");
      });
    });
    ["dragleave", "drop"].forEach((eventName) => {
      zone.addEventListener(eventName, (event) => {
        event.preventDefault();
        zone.classList.remove("is-dragging");
      });
    });
    zone.addEventListener("drop", (event) => {
      const file = event.dataTransfer.files && event.dataTransfer.files[0];
      if (file) onFile(file);
    });
    input.addEventListener("change", (event) => {
      const file = event.target.files && event.target.files[0];
      if (file) onFile(file);
      event.target.value = "";
    });
  }

  function setupFormInteractions() {
    renderImagePreview();
    renderGalleryPreview();
    attachImageUpload(qs("#upload-zone"), qs("#product-image-input"), (file) => {
      processImageFile(file, (dataUrl) => {
        state.form.image = dataUrl;
        clearFieldError("image");
        renderImagePreview();
      }, config.productImageMaxEdge || 1200, qs("#upload-zone"));
    });
    attachGalleryUpload(qs("#gallery-upload-zone"), qs("#gallery-image-input"));
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("Could not read that image file."));
      reader.readAsDataURL(file);
    });
  }

  function loadImage(source) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("That file is not a valid image."));
      image.src = source;
    });
  }

  async function resizeImage(file, maxEdge = config.productImageMaxEdge || 1200) {
    const source = await readFileAsDataUrl(file);
    const image = await loadImage(source);
    const scale = Math.min(1, maxEdge / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext("2d");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  }

  async function processImageFile(file, onReady, maxEdge = config.productImageMaxEdge || 1200, zone = null) {
    if (state.imageProcessing) return;
    if (!config.allowedImageTypes.includes(file.type)) {
      showToast("Please choose a JPG, PNG or WebP image.", "error");
      return;
    }
    if (file.size > config.maxImageSizeMB * 1024 * 1024) {
      showToast(`Image must be smaller than ${config.maxImageSizeMB} MB.`, "error");
      return;
    }

    state.imageProcessing = true;
    if (zone) {
      zone.classList.add("is-processing");
      zone.setAttribute("aria-busy", "true");
    }
    showToast("Preparing image...", "info");

    try {
      const dataUrl = await resizeImage(file, maxEdge);
      if (typeof onReady === "function") onReady(dataUrl);
      showToast("Image ready to save.", "success");
    } catch (error) {
      showToast(error.message || "Could not process that image.", "error");
    } finally {
      state.imageProcessing = false;
      if (zone) {
        zone.classList.remove("is-processing");
        zone.removeAttribute("aria-busy");
      }
    }
  }

  function renderGalleryPreview() {
    const zone = qs("#gallery-upload-zone");
    if (!zone) return;
    const images = state.form.galleryImages || [];
    const limit = config.maxGalleryImages || 5;

    if (!images.length) {
      zone.classList.remove("has-image");
      zone.innerHTML = `
        <span class="upload-icon">${icon("upload")}</span>
        <p class="upload-title">Add more product photos</p>
        <p class="upload-or">or</p>
        <button class="btn btn-outline btn-small" type="button" data-action="browse-gallery">Browse images</button>
        <p class="upload-hint">${limit} extra images maximum</p>
      `;
      return;
    }

    zone.classList.add("has-image");
    zone.innerHTML = `
      <div class="gallery-preview-grid">
        ${images.map((image, index) => `
          <div class="gallery-preview-item">
            <img src="${escapeHtml(optimizedImage(image, 160))}" alt="Gallery image ${index + 1}" loading="lazy" decoding="async">
            <button class="gallery-remove" type="button" data-action="remove-gallery-image" data-index="${index}" aria-label="Remove gallery image ${index + 1}">${icon("close", "icon icon-small")}</button>
          </div>
        `).join("")}
      </div>
      <div class="preview-actions">
        <button class="btn btn-outline btn-small" type="button" data-action="browse-gallery"${images.length >= limit ? " disabled" : ""}>${icon("plus", "icon icon-small")} Add more</button>
        <span class="gallery-count">${images.length} of ${limit}</span>
      </div>
    `;
  }

  function attachGalleryUpload(zone, input) {
    if (!zone || !input) return;
    ["dragenter", "dragover"].forEach((eventName) => {
      zone.addEventListener(eventName, (event) => {
        event.preventDefault();
        zone.classList.add("is-dragging");
      });
    });
    ["dragleave", "drop"].forEach((eventName) => {
      zone.addEventListener(eventName, (event) => {
        event.preventDefault();
        zone.classList.remove("is-dragging");
      });
    });
    zone.addEventListener("drop", (event) => {
      const files = Array.from(event.dataTransfer.files || []);
      if (files.length) processGalleryFiles(files, zone);
    });
    input.addEventListener("change", (event) => {
      const files = Array.from(event.target.files || []);
      if (files.length) processGalleryFiles(files, zone);
      event.target.value = "";
    });
  }

  async function processGalleryFiles(files, zone) {
    if (state.imageProcessing) return;
    const limit = config.maxGalleryImages || 5;
    const remaining = limit - (state.form.galleryImages || []).length;
    if (remaining <= 0) {
      showToast(`You can add up to ${limit} gallery images.`, "info");
      return;
    }
    const accepted = files
      .filter((file) => config.allowedImageTypes.includes(file.type) && file.size <= config.maxImageSizeMB * 1024 * 1024)
      .slice(0, remaining);
    if (!accepted.length) {
      showToast("Please choose valid JPG, PNG or WebP images under the size limit.", "error");
      return;
    }

    state.imageProcessing = true;
    zone.classList.add("is-processing");
    zone.setAttribute("aria-busy", "true");
    showToast("Preparing gallery images...", "info");
    try {
      for (const file of accepted) {
        const dataUrl = await resizeImage(file, config.productImageMaxEdge || 1200);
        state.form.galleryImages.push(dataUrl);
      }
      renderGalleryPreview();
      showToast(`${accepted.length} gallery image${accepted.length === 1 ? "" : "s"} ready to save.`, "success");
    } catch (error) {
      showToast(error.message || "Could not process those images.", "error");
    } finally {
      state.imageProcessing = false;
      zone.classList.remove("is-processing");
      zone.removeAttribute("aria-busy");
    }
  }

  function renderCategoryImagePreview() {
    const zone = qs("#category-upload-zone");
    if (!zone) return;

    if (state.categoryImage) {
      zone.classList.add("has-image");
      zone.innerHTML = `
        <div class="preview-frame">
          <img src="${escapeHtml(optimizedImage(state.categoryImage, 800))}" alt="Selected category image preview">
        </div>
        <div class="preview-actions">
          <button class="btn btn-outline btn-small" type="button" data-action="replace-category-image">${icon("upload", "icon icon-small")} Replace</button>
          <button class="btn btn-outline btn-small danger-outline" type="button" data-action="remove-category-image">${icon("trash", "icon icon-small")} Remove</button>
        </div>
      `;
    } else {
      zone.classList.remove("has-image");
      zone.innerHTML = `
        <span class="upload-icon">${icon("upload")}</span>
        <p class="upload-title">Drag and drop a category photo</p>
        <p class="upload-or">or</p>
        <button class="btn btn-outline btn-small" type="button" data-action="browse-category-image">Browse files</button>
        <p class="upload-hint">Use a clear, landscape image</p>
      `;
    }
  }

  function clearCategoryImageError() {
    const error = qs("#category-image-error");
    if (error) error.textContent = "";
    qs("#category-upload-zone")?.classList.remove("is-invalid");
  }

  function setupCategoryImageInteractions() {
    renderCategoryImagePreview();
    attachImageUpload(qs("#category-upload-zone"), qs("#category-image-input"), (file) => {
      processImageFile(file, (dataUrl) => {
        state.categoryImage = dataUrl;
        clearCategoryImageError();
        renderCategoryImagePreview();
      }, config.categoryImageMaxEdge || 1000, qs("#category-upload-zone"));
    });
  }

  function readFormFromDom() {
    state.form.name = qs("#product-name")?.value || "";
    state.form.categoryId = qs("#product-category")?.value || "";
    state.form.price = qs("#product-price")?.value || "";
    state.form.description = qs("#product-description")?.value || "";
    state.form.stockStatus = qs("#product-stock")?.value || "in-stock";
    state.form.sizes = qs("#product-sizes")?.value || "";
    state.form.types = qs("#product-types")?.value || "";
    state.form.variants = qs("#product-variants")?.value || "";
    state.form.keywords = qs("#product-keywords")?.value || "";
    state.form.specs = qs("#product-specs")?.value || "";
    state.form.featured = Boolean(qs("#product-featured")?.checked);
    state.form.published = Boolean(qs("#product-published")?.checked);
  }

  function displayFormErrors() {
    Object.keys(fieldErrorIds).forEach((field) => {
      const message = state.formErrors[field] || "";
      const error = qs(`#${fieldErrorIds[field]}`);
      if (error) error.textContent = message;
      const input = qs(`[data-form-field="${field}"]`);
      if (input) input.classList.toggle("is-invalid", Boolean(message));
    });
    const zone = qs("#upload-zone");
    if (zone) zone.classList.toggle("is-invalid", Boolean(state.formErrors.image));
  }

  function clearFieldError(field) {
    if (!state.formErrors[field]) return;
    delete state.formErrors[field];
    const error = qs(`#${fieldErrorIds[field]}`);
    if (error) error.textContent = "";
    const input = qs(`[data-form-field="${field}"]`);
    if (input) input.classList.remove("is-invalid");
    if (field === "image") qs("#upload-zone")?.classList.remove("is-invalid");
  }

  function validateProductForm() {
    const errors = {};
    if (state.form.name.trim().length < 2) errors.name = "Enter a product name.";
    if (!state.form.categoryId) errors.categoryId = "Choose a category.";
    const price = Number(state.form.price);
    if (!state.form.price || Number.isNaN(price) || price <= 0) errors.price = "Enter a price greater than zero.";
    if (state.form.description.trim().length < 10) errors.description = "Add a short description of at least 10 characters.";
    if (!state.form.image) errors.image = "Upload a product image.";
    state.formErrors = errors;
    displayFormErrors();
    return Object.keys(errors).length === 0;
  }

  function renderCategoriesView() {
    const categories = store.getCategories();
    return `
      <section class="page-intro">
        <div>
          <p class="eyebrow"><span class="eyebrow-line"></span> Catalogue groups</p>
          <h2>Organise your catalogue</h2>
          <p>Keep product groups clear for customers. Add your own groups with custom photos.</p>
        </div>
        <button class="btn btn-navy" type="button" data-action="add-category">${icon("plus")} Add Category</button>
      </section>

      <div class="category-grid">
        ${categories.map(renderCategoryCard).join("")}
      </div>

      <section class="integration-note">
        <span class="integration-icon">${icon("shield")}</span>
        <div>
          <strong>Prepared for Supabase</strong>
          <p>Custom categories, images and new products appear on the public site in this demo. Use Supabase Auth, catalogue tables and a <code>product-images</code> Storage bucket in production.</p>
        </div>
      </section>
    `;
  }

  function renderCategoryCard(category) {
    const usage = store.categoryUsage(category.id);
    return `
      <article class="category-card-admin">
        <div class="category-image-wrap">
          ${responsiveCategoryPicture(category)}
          <span class="count-badge">${plural(usage, "product", "products")}</span>
        </div>
        <div class="category-card-content">
          <h3>${escapeHtml(category.name)}</h3>
          <p>${escapeHtml(category.description || "No description yet.")}</p>
          <div class="category-actions">
            <button class="btn btn-outline btn-small" type="button" data-action="edit-category" data-id="${escapeHtml(category.id)}">${icon("edit", "icon icon-small")} Edit</button>
            <button class="btn btn-outline btn-small danger-outline" type="button" data-action="delete-category" data-id="${escapeHtml(category.id)}">${icon("trash", "icon icon-small")} Delete</button>
          </div>
        </div>
      </article>
    `;
  }

  /* Modals */
  function openModal(html, focusSelector) {
    state.lastFocused = document.activeElement;
    modal.innerHTML = html;
    modalBackdrop.hidden = false;
    document.body.classList.add("modal-open");
    const focusTarget = focusSelector ? qs(focusSelector, modal) : qs("button, input, textarea, select", modal);
    if (focusTarget) window.requestAnimationFrame(() => focusTarget.focus());
  }

  function closeModal() {
    if (modalBackdrop.hidden) return;
    modalBackdrop.hidden = true;
    modal.innerHTML = "";
    document.body.classList.remove("modal-open");
    state.editingCategoryId = null;
    state.categoryImage = "";
    if (state.lastFocused && typeof state.lastFocused.focus === "function") state.lastFocused.focus();
  }

  function openDeleteProductModal(id) {
    const product = store.getProduct(id);
    if (!product) return;
    openModal(`
      <div class="modal-head">
        <div>
          <p class="eyebrow"><span class="eyebrow-line"></span> Confirm deletion</p>
          <h2 id="modal-title">Delete product?</h2>
        </div>
        <button class="icon-btn" type="button" data-action="close-modal" aria-label="Close dialog">${icon("close")}</button>
      </div>
      <div class="modal-body">
        <p><strong>${escapeHtml(product.name)}</strong> will be removed from the demo catalogue. This action cannot be undone.</p>
      </div>
      <div class="modal-actions">
        <button class="btn btn-outline" type="button" data-action="close-modal">Cancel</button>
        <button class="btn btn-danger" type="button" data-action="confirm-delete-product" data-id="${escapeHtml(id)}">Delete Product</button>
      </div>
    `, '[data-action="confirm-delete-product"]');
  }

  function openDeleteCategoryModal(id) {
    const category = store.getCategory(id);
    if (!category) return;
    const usage = store.categoryUsage(id);

    if (usage > 0) {
      openModal(`
        <div class="modal-head">
          <div>
            <p class="eyebrow"><span class="eyebrow-line"></span> Category in use</p>
            <h2 id="modal-title">Cannot delete yet</h2>
          </div>
          <button class="icon-btn" type="button" data-action="close-modal" aria-label="Close dialog">${icon("close")}</button>
        </div>
        <div class="modal-body">
          <div class="modal-alert">${icon("alert")}<span><strong>${escapeHtml(category.name)}</strong> is assigned to ${plural(usage, "product", "products")}. Edit those products and choose another category first.</span></div>
        </div>
        <div class="modal-actions">
          <button class="btn btn-navy" type="button" data-action="close-modal">Close</button>
        </div>
      `, '[data-action="close-modal"]');
      return;
    }

    openModal(`
      <div class="modal-head">
        <div>
          <p class="eyebrow"><span class="eyebrow-line"></span> Confirm deletion</p>
          <h2 id="modal-title">Delete category?</h2>
        </div>
        <button class="icon-btn" type="button" data-action="close-modal" aria-label="Close dialog">${icon("close")}</button>
      </div>
      <div class="modal-body">
        <p><strong>${escapeHtml(category.name)}</strong> will be removed. It is not currently used by any products.</p>
      </div>
      <div class="modal-actions">
        <button class="btn btn-outline" type="button" data-action="close-modal">Cancel</button>
        <button class="btn btn-danger" type="button" data-action="confirm-delete-category" data-id="${escapeHtml(id)}">Delete Category</button>
      </div>
    `, '[data-action="confirm-delete-category"]');
  }

  function openCategoryModal(id) {
    state.editingCategoryId = id || null;
    const category = id ? store.getCategory(id) : null;
    if (id && !category) return;
    state.categoryImage = category?.image || "";

    openModal(`
      <div class="modal-head">
        <div>
          <p class="eyebrow"><span class="eyebrow-line"></span> ${category ? "Edit group" : "New group"}</p>
          <h2 id="modal-title">${category ? "Edit Category" : "Add Category"}</h2>
        </div>
        <button class="icon-btn" type="button" data-action="close-modal" aria-label="Close dialog">${icon("close")}</button>
      </div>
      <form id="category-form" class="modal-form" novalidate>
        <div class="field">
          <label for="category-name">Category Name <span>*</span></label>
          <input class="input" id="category-name" type="text" placeholder="e.g. Beddings" value="${escapeHtml(category?.name || "")}" aria-describedby="category-name-error">
          <p class="field-error" id="category-name-error"></p>
        </div>
        <div class="field">
          <label for="category-description">Description</label>
          <textarea class="input textarea" id="category-description" rows="3" placeholder="Optional short description">${escapeHtml(category?.description || "")}</textarea>
          <p class="field-error" id="category-description-error"></p>
        </div>
        <div class="field">
          <label for="category-image-input">Category Image <span>*</span></label>
          <div class="upload-zone category-upload-zone" id="category-upload-zone" aria-label="Category image upload area" aria-describedby="category-image-error"></div>
          <input id="category-image-input" type="file" accept="${escapeHtml(config.allowedImageTypes.join(","))}" hidden>
          <p class="upload-help">JPG, PNG or WebP · Maximum ${config.maxImageSizeMB} MB. Large images are resized automatically.</p>
          <p class="field-error" id="category-image-error"></p>
        </div>
        <div class="modal-actions">
          <button class="btn btn-outline" type="button" data-action="close-modal">Cancel</button>
          <button class="btn btn-navy" type="submit" id="save-category-btn">${category ? "Save Changes" : "Add Category"}</button>
        </div>
      </form>
    `, "#category-name");

    setupCategoryImageInteractions();
  }

  function openLogoutModal() {
    openModal(`
      <div class="modal-head">
        <div>
          <p class="eyebrow"><span class="eyebrow-line"></span> Account</p>
          <h2 id="modal-title">Log out?</h2>
        </div>
        <button class="icon-btn" type="button" data-action="close-modal" aria-label="Close dialog">${icon("close")}</button>
      </div>
      <div class="modal-body">
        <p>In the live system, this ends the protected Supabase administrator session.</p>
      </div>
      <div class="modal-actions">
        <button class="btn btn-outline" type="button" data-action="close-modal">Cancel</button>
        <button class="btn btn-navy" type="button" data-action="confirm-logout">Log Out</button>
      </div>
    `, '[data-action="confirm-logout"]');
  }

  /* Menus and sidebar */
  function openSidebar() {
    sidebar.classList.add("is-open");
    mobileScrim.hidden = false;
    document.body.classList.add("sidebar-open");
    mobileMenuBtn.setAttribute("aria-expanded", "true");
    mobileMenuBtn.setAttribute("aria-label", "Close navigation");
  }

  function closeSidebar() {
    if (!sidebar.classList.contains("is-open")) return;
    sidebar.classList.remove("is-open");
    mobileScrim.hidden = true;
    document.body.classList.remove("sidebar-open");
    mobileMenuBtn.setAttribute("aria-expanded", "false");
    mobileMenuBtn.setAttribute("aria-label", "Open navigation");
  }

  function toggleSidebar() {
    if (sidebar.classList.contains("is-open")) closeSidebar();
    else openSidebar();
  }

  function toggleAccountMenu(force) {
    const shouldOpen = typeof force === "boolean" ? force : !state.accountOpen;
    state.accountOpen = shouldOpen;
    accountDropdown.hidden = !shouldOpen;
    profileBtn.setAttribute("aria-expanded", String(shouldOpen));
  }

  function closeAccountMenu() {
    if (state.accountOpen) toggleAccountMenu(false);
  }

  /* Toasts and loading */
  function showToast(message, type = "success") {
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.setAttribute("role", type === "error" ? "alert" : "status");
    const iconName = type === "error" ? "alert" : type === "info" ? "info" : "check";
    toast.innerHTML = `${icon(iconName)}<span>${escapeHtml(message)}</span>`;
    toastRegion.appendChild(toast);
    window.setTimeout(() => toast.remove(), 2800);
  }

  function setButtonLoading(button, label) {
    button.disabled = true;
    button.dataset.originalHtml = button.innerHTML;
    button.innerHTML = `<span class="spinner" aria-hidden="true"></span> ${escapeHtml(label)}`;
  }

  function restoreButton(button) {
    if (!button) return;
    button.disabled = false;
    if (button.dataset.originalHtml) button.innerHTML = button.dataset.originalHtml;
  }

  /* Event handling */
  document.addEventListener("click", (event) => {
    const pageButton = event.target.closest("[data-page]");
    if (pageButton && !pageButton.disabled) {
      state.productPage = Number(pageButton.dataset.page);
      refreshProductsResults();
      return;
    }

    if (event.target.closest("#profile-btn")) {
      toggleAccountMenu();
      return;
    }

    if (event.target.closest("#mobile-menu-btn")) {
      toggleSidebar();
      return;
    }

    const actionElement = event.target.closest("[data-action]");
    if (actionElement) {
      const action = actionElement.dataset.action;
      const id = actionElement.dataset.id;

      if (action === "edit-product") navigate(`edit-product/${encodeURIComponent(id)}`);
      else if (action === "delete-product") openDeleteProductModal(id);
      else if (action === "confirm-delete-product") {
        try {
          store.deleteProduct(id);
          closeModal();
          renderRoute();
          showToast("Product deleted.", "success");
        } catch (error) {
          showToast(error.message, "error");
        }
      } else if (action === "add-category") openCategoryModal(null);
      else if (action === "edit-category") openCategoryModal(id);
      else if (action === "delete-category") openDeleteCategoryModal(id);
      else if (action === "confirm-delete-category") {
        try {
          store.deleteCategory(id);
          closeModal();
          renderRoute();
          showToast("Category deleted.", "success");
        } catch (error) {
          showToast(error.message, "error");
        }
      } else if (action === "close-modal") closeModal();
      else if (action === "logout") {
        closeAccountMenu();
        closeSidebar();
        openLogoutModal();
      } else if (action === "confirm-logout") {
        closeModal();
        showToast("Signed out of the demo session.", "info");
      } else if (action === "cancel-product-form") navigate("products");
      else if (action === "browse-image" || action === "replace-image") qs("#product-image-input")?.click();
      else if (action === "remove-image") {
        state.form.image = "";
        renderImagePreview();
      } else if (action === "browse-category-image" || action === "replace-category-image") {
        qs("#category-image-input")?.click();
      } else if (action === "remove-category-image") {
        state.categoryImage = "";
        renderCategoryImagePreview();
      } else if (action === "browse-gallery") {
        qs("#gallery-image-input")?.click();
      } else if (action === "remove-gallery-image") {
        const index = Number(actionElement.dataset.index);
        if (Number.isInteger(index) && state.form.galleryImages) {
          state.form.galleryImages.splice(index, 1);
          renderGalleryPreview();
        }
      }
    }

    if (!event.target.closest(".account-menu")) closeAccountMenu();
  });

  document.addEventListener("input", (event) => {
    if (event.target.id === "product-search") {
      state.productSearch = event.target.value;
      state.productPage = 1;
      refreshProductsResults();
      return;
    }
    if (event.target.matches("[data-form-field]")) {
      const field = event.target.dataset.formField;
      state.form[field] = event.target.type === "checkbox" ? event.target.checked : event.target.value;
      clearFieldError(field);
    }
  });

  document.addEventListener("change", (event) => {
    if (event.target.id === "category-filter") {
      state.productCategory = event.target.value;
      state.productPage = 1;
      refreshProductsResults();
      return;
    }
    if (event.target.matches("[data-stock-id]")) {
      const id = event.target.dataset.stockId;
      try {
        store.updateStockStatus(id, event.target.value);
        showToast("Stock status updated.", "success");
        renderRoute();
      } catch (error) {
        showToast(error.message, "error");
      }
      return;
    }
    if (event.target.matches("[data-featured-id]")) {
      const id = event.target.dataset.featuredId;
      try {
        store.setFeatured(id, event.target.checked);
        showToast(event.target.checked ? "Product marked as featured." : "Product removed from featured.", "success");
        renderRoute();
      } catch (error) {
        showToast(error.message, "error");
      }
      return;
    }
    if (event.target.matches("[data-form-field]")) {
      const field = event.target.dataset.formField;
      state.form[field] = event.target.type === "checkbox" ? event.target.checked : event.target.value;
      clearFieldError(field);
    }
  });

  document.addEventListener("submit", (event) => {
    if (event.target.id === "product-form") {
      event.preventDefault();
      if (state.saving) return;
      readFormFromDom();
      if (!validateProductForm()) {
        showToast("Please check the highlighted fields.", "error");
        return;
      }

      const isEdit = state.route === "edit-product";
      const button = qs("#save-product-btn");
      state.saving = true;
      setButtonLoading(button, isEdit ? "Saving changes..." : "Saving product...");

      window.setTimeout(() => {
        const payload = {
          name: state.form.name.trim(),
          categoryId: state.form.categoryId,
          price: Number(state.form.price),
          description: state.form.description.trim(),
          image: state.form.image,
          images: [state.form.image, ...(state.form.galleryImages || [])].filter(Boolean),
          sizes: splitList(state.form.sizes),
          types: splitList(state.form.types),
          variants: splitList(state.form.variants),
          keywords: splitList(state.form.keywords),
          specs: parseSpecs(state.form.specs),
          stockStatus: state.form.stockStatus,
          featured: Boolean(state.form.featured),
          published: Boolean(state.form.published)
        };
        try {
          if (isEdit) store.updateProduct(state.routeId, payload);
          else store.addProduct(payload);
          state.saving = false;
          showToast(isEdit ? "Product updated successfully." : "Product added successfully.", "success");
          navigate("products");
        } catch (error) {
          state.saving = false;
          restoreButton(button);
          showToast(error.message || "Could not save the product.", "error");
        }
      }, 650);
      return;
    }

    if (event.target.id === "category-form") {
      event.preventDefault();
      const nameInput = qs("#category-name");
      const descriptionInput = qs("#category-description");
      const name = nameInput.value.trim();
      const description = descriptionInput.value.trim();
      const nameError = qs("#category-name-error");
      const imageError = qs("#category-image-error");
      const imageZone = qs("#category-upload-zone");
      let hasError = false;

      nameError.textContent = "";
      nameInput.classList.remove("is-invalid");
      if (imageError) imageError.textContent = "";
      imageZone?.classList.remove("is-invalid");

      if (name.length < 2) {
        nameError.textContent = "Enter a category name.";
        nameInput.classList.add("is-invalid");
        hasError = true;
      } else {
        const duplicate = store.getCategories().some((category) =>
          category.id !== state.editingCategoryId && category.name.toLowerCase() === name.toLowerCase()
        );
        if (duplicate) {
          nameError.textContent = "A category with this name already exists.";
          nameInput.classList.add("is-invalid");
          hasError = true;
        }
      }

      if (!state.categoryImage) {
        if (imageError) imageError.textContent = "Upload a custom category image.";
        imageZone?.classList.add("is-invalid");
        hasError = true;
      }

      if (hasError) {
        showToast("Please check the category name and photo.", "error");
        return;
      }

      const wasEditing = Boolean(state.editingCategoryId);
      const button = qs("#save-category-btn");
      setButtonLoading(button, "Saving...");
      window.setTimeout(() => {
        try {
          const payload = { name, description, image: state.categoryImage };
          if (state.editingCategoryId) store.updateCategory(state.editingCategoryId, payload);
          else store.addCategory(payload);
          closeModal();
          renderRoute();
          showToast(wasEditing ? "Category updated successfully." : "Category added successfully.", "success");
        } catch (error) {
          restoreButton(button);
          showToast(error.message || "Could not save the category.", "error");
        }
      }, 450);
    }
  });

  mobileScrim.addEventListener("click", closeSidebar);
  modalBackdrop.addEventListener("click", (event) => {
    if (event.target === modalBackdrop) closeModal();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (!modalBackdrop.hidden) closeModal();
      else {
        closeSidebar();
        closeAccountMenu();
      }
      return;
    }

    if (event.key !== "Tab" || modalBackdrop.hidden) return;
    const focusable = qsa("button, input, textarea, select, a[href]", modal)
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

  window.addEventListener("hashchange", renderRoute);
  window.addEventListener("resize", () => {
    if (window.innerWidth > 980) closeSidebar();
  });

  if (!window.location.hash) window.history.replaceState(null, "", "#dashboard");
  renderRoute();
})();
