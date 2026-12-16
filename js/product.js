(function () {
  "use strict";

  const site = window.RAFNA_SITE;
  const utils = window.RAFNA_PRODUCT_UTILS;
  const catalog = window.RAFNA_CATALOG;
  if (!site || !utils || !catalog) return;

  const { qs, escapeHtml, icon, responsivePicture, optimizedImage, stockBadge, productCta, hydrateBusinessInfo, hydrateWhatsAppLinks } = site;
  const detail = qs("#product-detail");
  const relatedSection = qs("#related-section");
  const relatedGrid = qs("#related-products");
  const breadcrumbName = qs("#breadcrumb-name");

  const id = new URLSearchParams(window.location.search).get("id") || "";
  const product = id ? catalog.getProduct(id) : null;

  function renderNotFound() {
    if (relatedSection) {
      relatedSection.hidden = true;
      relatedSection.setAttribute("aria-busy", "false");
    }
    if (breadcrumbName) breadcrumbName.textContent = "Product not found";
    if (detail) {
      detail.setAttribute("aria-busy", "false");
      detail.innerHTML = `
        <section class="product-not-found">
          <span class="empty-icon">${icon("box")}</span>
          <h1>We couldn’t find that product</h1>
          <p>It may have been removed or the link may be incomplete. Browse the full catalogue to find something similar.</p>
          <a class="btn btn-navy" href="shop.html">Browse all products</a>
        </section>
      `;
    }
    document.title = "Product not found | RAFNA Investments";
  }

  function specsHtml(product) {
    const rows = [...(product.specs || [])];
    if ((product.sizes || []).length) rows.push({ label: "Available sizes", value: product.sizes.join(", ") });
    if ((product.types || []).length) rows.push({ label: "Mattress type", value: product.types.join(", ") });
    if ((product.variants || []).length) rows.push({ label: "Variants", value: product.variants.join(", ") });
    if (!rows.length) return '<p class="product-spec-empty">Specifications will be added soon.</p>';
    return `
      <dl class="spec-list">
        ${rows.map((row) => `
          <div class="spec-row">
            <dt>${escapeHtml(row.label)}</dt>
            <dd>${escapeHtml(row.value)}</dd>
          </div>
        `).join("")}
      </dl>
    `;
  }

  function optionsHtml(product) {
    const sizeOptions = (product.sizes || []).length
      ? `<div class="product-option">
          <label for="product-size">Size</label>
          <select class="input select-input" id="product-size">
            ${product.sizes.map((size) => `<option value="${escapeHtml(size)}">${escapeHtml(size)}</option>`).join("")}
          </select>
        </div>`
      : "";
    const variantOptions = (product.variants || []).length
      ? `<div class="product-option">
          <label for="product-variant">Variant</label>
          <select class="input select-input" id="product-variant">
            ${product.variants.map((variant) => `<option value="${escapeHtml(variant)}">${escapeHtml(variant)}</option>`).join("")}
          </select>
        </div>`
      : "";
    if (!sizeOptions && !variantOptions) return "";
    return `<div class="product-options">${sizeOptions}${variantOptions}</div>`;
  }

  function stockNote(product) {
    if (utils.isOutOfStock(product)) {
      return '<p class="stock-note stock-note-warning">This product is currently out of stock. Normal ordering is unavailable; send a restocking enquiry instead.</p>';
    }
    if (utils.isOnRequest(product)) {
      return '<p class="stock-note">Available on request. Send an enquiry and we will confirm availability and lead time.</p>';
    }
    return '<p class="stock-note">This opens a WhatsApp order request for your review. Rafna Investments will confirm availability and your order details.</p>';
  }

  function renderGallery(product) {
    const images = product.images && product.images.length ? product.images : [product.image];
    const main = qs("#gallery-main");
    const thumbs = qs("#gallery-thumbs");
    if (!main || !thumbs) return;

    const setMain = (index) => {
      main.innerHTML = responsivePicture(images[index], `${product.name} — view ${index + 1}`, "gallery-main-image", "(max-width: 800px) 100vw, 560px", 1024, 1024, "eager");
      thumbs.querySelectorAll("[data-gallery-index]").forEach((button) => {
        const active = Number(button.dataset.galleryIndex) === index;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      });
    };

    thumbs.innerHTML = images.map((image, index) => `
      <button class="gallery-thumb${index === 0 ? " is-active" : ""}" type="button" data-gallery-index="${index}" aria-label="Show image ${index + 1} of ${images.length}" aria-pressed="${index === 0}">
        <img src="${escapeHtml(optimizedImage(image, 160))}" alt="" width="80" height="80" loading="lazy" decoding="async">
      </button>
    `).join("");
    setMain(0);

    thumbs.addEventListener("click", (event) => {
      const button = event.target.closest("[data-gallery-index]");
      if (!button) return;
      setMain(Number(button.dataset.galleryIndex));
    });
  }

  function updateCta(product) {
    const button = qs("#product-whatsapp");
    if (!button) return;
    const size = qs("#product-size")?.value || "";
    const variant = qs("#product-variant")?.value || "";
    const cta = productCta(product, { size, variant });
    const isOrder = cta.kind === "order";
    button.className = `btn ${isOrder ? "btn-gold" : "btn-outline"} product-whatsapp-btn is-${cta.kind}`;
    button.setAttribute("data-whatsapp", cta.message);
    button.setAttribute("data-order-trigger", "");
    button.setAttribute("data-order-product-id", product.id);
    button.setAttribute("data-order-size", qs("#product-size")?.value || "");
    button.setAttribute("data-order-variant", qs("#product-variant")?.value || "");
    button.setAttribute("aria-label", cta.ariaLabel || `Order ${product.name} on WhatsApp`);
    button.innerHTML = `${icon("whatsapp")}<span>${escapeHtml(cta.label)}</span>`;
    hydrateWhatsAppLinks(button.parentElement || document);
  }

  function relatedCard(product) {
    return `
      <article class="product-card related-product-card">
        <div class="product-image">
          <a class="product-media-link" href="${escapeHtml(product.href)}" aria-label="View ${escapeHtml(product.name)} details">
            ${responsivePicture(product.image, product.alt, "", "(max-width: 600px) 45vw, 240px", 1024, 1024)}
          </a>
          ${stockBadge(product)}
        </div>
        <div class="product-body">
          <p class="product-category">${escapeHtml(product.category)}</p>
          <h3 class="product-name"><a class="product-name-link" href="${escapeHtml(product.href)}">${escapeHtml(product.name)}</a></h3>
          <p class="product-price">${escapeHtml(product.priceLabel)}</p>
        </div>
      </article>
    `;
  }

  function renderRelated(product) {
    if (!relatedSection || !relatedGrid) return;
    const related = catalog.getRelatedProducts(product.id, 4);
    if (!related.length) {
      relatedSection.hidden = true;
      relatedSection.setAttribute("aria-busy", "false");
      return;
    }
    relatedGrid.innerHTML = related.map(relatedCard).join("");
    relatedSection.hidden = false;
    relatedSection.setAttribute("aria-busy", "false");
  }

  function renderProduct(product) {
    if (!detail) return;
    detail.setAttribute("aria-busy", "false");
    const normalized = utils.normalizeProduct(product);
    document.title = `${normalized.name} | RAFNA Investments`;
    const descriptionMeta = document.querySelector('meta[name="description"]');
    if (descriptionMeta) descriptionMeta.setAttribute("content", `${normalized.name} — ${normalized.description}`.slice(0, 160));
    if (breadcrumbName) breadcrumbName.textContent = normalized.name;

    detail.innerHTML = `
      <section class="product-detail-grid">
        <div class="product-gallery">
          <div class="gallery-main" id="gallery-main"></div>
          <div class="gallery-thumbs" id="gallery-thumbs" aria-label="Product image gallery"></div>
        </div>
        <div class="product-info">
          <p class="eyebrow"><span class="eyebrow-line"></span> ${escapeHtml(normalized.category)}</p>
          <h1>${escapeHtml(normalized.name)}</h1>
          <div class="product-meta-line">
            <p class="product-detail-price">${escapeHtml(normalized.priceLabel || utils.formatPrice(normalized.price))}</p>
            ${stockBadge(normalized)}
          </div>
          <p class="product-detail-description">${escapeHtml(normalized.description)}</p>
          ${optionsHtml(normalized)}
          <div class="product-order-panel">
            <a class="btn btn-gold product-whatsapp-btn" id="product-whatsapp" href="#">${icon("whatsapp")}<span>Order</span></a>
            ${stockNote(normalized)}
          </div>
          <div class="product-support" aria-label="Customer support">
            <p>Need help before ordering?</p>
            <div class="product-support-links">
              <a data-business-phone href="tel:" aria-label="Call Rafna Investments"><span data-business-phone-text></span></a>
              <a data-whatsapp="I have a question about ${escapeHtml(normalized.name)}." href="#" aria-label="Ask Rafna Investments about ${escapeHtml(normalized.name)}">WhatsApp support</a>
              <a data-business-location href="#" target="_blank" rel="noopener noreferrer"><span data-business-location-text></span><span>Get directions</span></a>
            </div>
          </div>
          <div class="product-specs">
            <h2>Product specifications</h2>
            ${specsHtml(normalized)}
          </div>
          <a class="back-link product-back-link" href="shop.html">${icon("arrow-left", "icon icon-small")} Back to all products</a>
        </div>
      </section>
    `;

    renderGallery(normalized);
    updateCta(normalized);
    qs("#product-size")?.addEventListener("change", () => updateCta(normalized));
    qs("#product-variant")?.addEventListener("change", () => updateCta(normalized));
    hydrateBusinessInfo(detail);
    hydrateWhatsAppLinks(detail);
  }

  if (!product) {
    renderNotFound();
  } else {
    renderProduct(product);
    renderRelated(product);
    window.addEventListener("rafna:catalog-updated", () => {
      const updated = catalog.getProduct(id);
      if (!updated) renderNotFound();
      else {
        renderProduct(updated);
        renderRelated(updated);
      }
    });
  }
})();
