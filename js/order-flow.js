/*
 * Customer order-request and enquiry flow.
 * Orders remain draft WhatsApp requests: the customer reviews and sends them,
 * then RAFNA Investments confirms availability and order details separately.
 */
(function () {
  "use strict";

  const site = window.RAFNA_SITE;
  const utils = window.RAFNA_PRODUCT_UTILS;
  const business = window.RAFNA_BUSINESS;
  if (!site || !utils || !business) return;

  const { qs, qsa, escapeHtml, icon, whatsappUrl, productUrl } = site;
  const dialogMarkup = `
    <dialog class="order-dialog" id="rafna-order-dialog" aria-labelledby="order-title" aria-describedby="order-intro">
      <div class="order-dialog-inner">
        <header class="order-dialog-head">
          <div>
            <p class="eyebrow"><span class="eyebrow-line"></span> WhatsApp order request</p>
            <h2 id="order-title">Review your order</h2>
            <p id="order-intro">Add products and your delivery details. WhatsApp will open with a draft for you to review and send.</p>
          </div>
          <button class="icon-btn order-dialog-close" type="button" data-close-order aria-label="Close order form">${icon("close")}</button>
        </header>
        <form id="rafna-order-form">
          <section class="order-items-section" aria-labelledby="order-items-heading">
            <div class="order-section-heading">
              <h3 id="order-items-heading">Your items</h3>
              <span class="order-request-label">Order request — not confirmed</span>
            </div>
            <div class="order-items-list" id="order-items-list" aria-live="polite"></div>
            <div class="order-add-product">
              <label for="order-add-product-select">Add another product</label>
              <div class="order-add-row">
                <select class="input select-input" id="order-add-product-select" aria-label="Choose another product"></select>
                <button class="btn btn-outline" type="button" data-add-order-product>Add product</button>
              </div>
            </div>
            <div class="order-total-row" aria-live="polite">
              <span>Order total</span>
              <strong id="order-total">KSh 0</strong>
            </div>
          </section>
          <section class="order-customer-section" aria-labelledby="order-customer-heading">
            <h3 id="order-customer-heading">Your details</h3>
            <div class="order-customer-grid">
              <label class="order-field">Full name <span aria-hidden="true">*</span>
                <input class="input" id="order-customer-name" name="customerName" type="text" autocomplete="name" maxlength="120" required>
              </label>
              <label class="order-field">Phone number <span aria-hidden="true">*</span>
                <input class="input" name="customerPhone" type="tel" autocomplete="tel" inputmode="tel" maxlength="32" placeholder="Your phone number" required>
              </label>
              <label class="order-field order-field-wide">Delivery location <span aria-hidden="true">*</span>
                <textarea class="input" name="deliveryLocation" rows="2" autocomplete="street-address" maxlength="500" placeholder="Area, estate/building and any useful directions" required></textarea>
              </label>
              <label class="order-field order-field-wide">Additional instructions <span class="optional-label">Optional</span>
                <textarea class="input" name="instructions" rows="2" maxlength="1000" placeholder="Preferred delivery time, size notes or other instructions"></textarea>
              </label>
            </div>
          </section>
          <p class="order-disclaimer">Selecting “Continue to WhatsApp” only prepares a message. Review and send it in WhatsApp; your order is not confirmed until Rafna Investments confirms it.</p>
          <div class="order-form-actions">
            <button class="btn btn-gold order-submit" type="submit">Continue to WhatsApp ${icon("arrow")}</button>
          </div>
          <p class="order-form-status" id="order-form-status" role="status" aria-live="polite" hidden></p>
        </form>
      </div>
    </dialog>
  `;

  document.body.insertAdjacentHTML("beforeend", dialogMarkup);

  const dialog = qs("#rafna-order-dialog");
  const form = qs("#rafna-order-form");
  const rows = qs("#order-items-list");
  const productSelect = qs("#order-add-product-select");
  const totalDisplay = qs("#order-total");
  const status = qs("#order-form-status");
  let orderItems = [];
  let lastOrderTrigger = null;

  function catalogProducts() {
    const data = window.RAFNA_CATALOG_DATA || {};
    return (Array.isArray(data.products) ? data.products : [])
      .filter((product) => product && product.published !== false);
  }

  function findProduct(id) {
    return catalogProducts().find((product) => String(product.id) === String(id));
  }

  function formatPrice(value) {
    return utils.formatPrice(Number(value) || 0);
  }

  function selectOptions(values, selected, emptyLabel) {
    const list = Array.isArray(values) ? values : [];
    return [
      `<option value="">${escapeHtml(emptyLabel)}</option>`,
      ...list.map((value) => `<option value="${escapeHtml(value)}"${value === selected ? " selected" : ""}>${escapeHtml(value)}</option>`)
    ].join("");
  }

  function renderProductChoices() {
    if (!productSelect) return;
    const products = catalogProducts();
    productSelect.innerHTML = products.length
      ? `<option value="">Choose a product</option>${products.map((product) => `<option value="${escapeHtml(product.id)}">${escapeHtml(product.name)} — ${escapeHtml(formatPrice(product.price))}</option>`).join("")}`
      : '<option value="">No published products available</option>';
    productSelect.disabled = products.length === 0;
  }

  function renderOrderItems() {
    orderItems = orderItems.filter((item) => findProduct(item.productId));
    if (!rows) return;
    if (!orderItems.length) {
      rows.innerHTML = '<p class="order-empty">Choose a product to start your order request.</p>';
      updateOrderTotal();
      return;
    }

    rows.innerHTML = orderItems.map((item, index) => {
      const product = findProduct(item.productId);
      const stockLabel = utils.stockLabel(product);
      const stockClass = utils.stockClass(product);
      const sizes = product.sizes || [];
      const variants = product.variants || [];
      const sizeField = sizes.length
        ? `<label class="order-item-option">Size <select class="input select-input" data-order-size="${index}">${selectOptions(sizes, item.size || "", "Choose size")}</select></label>`
        : "";
      const variantField = variants.length
        ? `<label class="order-item-option">Variant <select class="input select-input" data-order-variant="${index}">${selectOptions(variants, item.variant || "", "Choose variant")}</select></label>`
        : "";
      return `
        <article class="order-item-row" data-order-row="${index}">
          <div class="order-item-summary">
            <div><h4>${escapeHtml(product.name)}</h4><p>${escapeHtml(formatPrice(product.price))} each</p></div>
            <span class="stock-badge ${escapeHtml(stockClass)}">${escapeHtml(stockLabel)}</span>
          </div>
          <div class="order-item-controls">
            ${sizeField}
            ${variantField}
            <label class="order-item-option order-quantity-field">Quantity
              <input class="input" type="number" min="1" step="1" inputmode="numeric" value="${Math.max(1, Number(item.quantity) || 1)}" data-order-quantity="${index}" aria-label="Quantity of ${escapeHtml(product.name)}" required>
            </label>
            <button class="order-remove-item" type="button" data-remove-order-item="${index}" aria-label="Remove ${escapeHtml(product.name)}">Remove</button>
          </div>
          <p class="order-line-total">Line total <strong data-order-line-total="${index}">${escapeHtml(formatPrice(Number(product.price) * Math.max(1, Number(item.quantity) || 1)))}</strong></p>
        </article>
      `;
    }).join("");
    updateOrderTotal();
  }

  function updateOrderTotal() {
    const total = orderItems.reduce((sum, item) => {
      const product = findProduct(item.productId);
      return sum + (product ? Number(product.price || 0) * Math.max(1, Number(item.quantity) || 1) : 0);
    }, 0);
    if (totalDisplay) totalDisplay.textContent = formatPrice(total);
    orderItems.forEach((item, index) => {
      const product = findProduct(item.productId);
      const lineTotal = qs(`[data-order-line-total="${index}"]`, rows || document);
      if (product && lineTotal) lineTotal.textContent = formatPrice(Number(product.price || 0) * Math.max(1, Number(item.quantity) || 1));
    });
    return total;
  }

  function addProduct(productId, size = "", variant = "") {
    const product = findProduct(productId);
    if (!product) return;
    const existing = orderItems.find((item) => item.productId === product.id);
    if (existing) {
      existing.quantity = Math.max(1, Number(existing.quantity) || 1) + 1;
      if (size) existing.size = size;
      if (variant) existing.variant = variant;
    } else {
      orderItems.push({ productId: product.id, quantity: 1, size, variant });
    }
    renderOrderItems();
  }

  function openOrder(trigger) {
    const productId = trigger.dataset.orderProductId || "";
    const selectedProduct = productId ? findProduct(productId) : null;
    if (productId && !selectedProduct) return;
    lastOrderTrigger = trigger;
    orderItems = selectedProduct ? [{
      productId: selectedProduct.id,
      quantity: 1,
      size: trigger.dataset.orderSize || "",
      variant: trigger.dataset.orderVariant || ""
    }] : [];
    renderProductChoices();
    renderOrderItems();
    if (status) {
      status.hidden = true;
      status.textContent = "";
    }
    if (!dialog.open) dialog.showModal();
    document.body.classList.add("order-open");
    qs(".order-dialog-close")?.focus({ preventScroll: true });
  }

  function closeOrder() {
    if (dialog.open) dialog.close();
  }

  function buildOrderMessage(formData) {
    const customerName = String(formData.get("customerName") || "").trim();
    const customerPhone = String(formData.get("customerPhone") || "").trim();
    const deliveryLocation = String(formData.get("deliveryLocation") || "").trim();
    const instructions = String(formData.get("instructions") || "").trim() || "None";
    const validItems = orderItems
      .map((item) => ({ item, product: findProduct(item.productId) }))
      .filter((entry) => entry.product);
    const outOfStockItems = validItems.filter(({ product }) => utils.isOutOfStock(product));
    const onRequestItems = validItems.filter(({ product }) => utils.isOnRequest(product));
    const itemLines = orderItems.map((item, index) => {
      const product = findProduct(item.productId);
      if (!product) return "";
      const quantity = Math.max(1, Number(item.quantity) || 1);
      const subtotal = Number(product.price || 0) * quantity;
      const details = [item.size ? `Size: ${item.size}` : "", item.variant ? `Variant: ${item.variant}` : ""]
        .filter(Boolean).join(" | ");
      const extra = details ? `\n   ${details}` : "";
      return `${index + 1}. Product: ${product.name}${extra}\n   Quantity: ${quantity}\n   Unit Price: ${formatPrice(product.price)}\n   Line Total: ${formatPrice(subtotal)}\n   Availability: ${utils.stockLabel(product)}\n   Product page: ${productUrl(product.id)}`;
    }).filter(Boolean);
    const total = updateOrderTotal();
    let intent = "I would like to place an order.";
    let closing = "Please confirm my order. Thank you.";
    let requestNote = "This is an order request only and is not confirmed until Rafna Investments confirms it.";
    if (outOfStockItems.length === validItems.length) {
      intent = "I would like to enquire about restocking the product(s) below.";
      closing = "Please let me know when these products are available. Thank you.";
      requestNote = "This is a restocking enquiry only, not a confirmed order.";
    } else if (outOfStockItems.length) {
      intent = "I would like to place an order request and enquire about restocking any out-of-stock item(s) below.";
      closing = "Please confirm availability and order details. Thank you.";
    } else if (onRequestItems.length === validItems.length) {
      intent = "I would like to request availability for the product(s) below.";
      closing = "Please confirm availability and lead time. Thank you.";
      requestNote = "This is an availability request only, not a confirmed order.";
    } else if (onRequestItems.length) {
      intent = "I would like to place an order request and confirm availability for the items marked Available on Request.";
      closing = "Please confirm availability and order details. Thank you.";
    }
    return [
      `Hello ${business.name},`,
      "",
      intent,
      "",
      `Customer Name: ${customerName}`,
      `Phone: ${customerPhone}`,
      "",
      "Items:",
      ...itemLines,
      "",
      `Total: ${formatPrice(total)}`,
      `Delivery Location: ${deliveryLocation}`,
      `Additional Instructions: ${instructions}`,
      "",
      closing,
      requestNote
    ].join("\n");
  }

  function openWhatsAppDraft(message) {
    const anchor = document.createElement("a");
    anchor.href = whatsappUrl(message);
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    anchor.setAttribute("aria-hidden", "true");
    anchor.tabIndex = -1;
    anchor.style.position = "fixed";
    anchor.style.left = "-9999px";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    return whatsappUrl(message);
  }

  function handleOrderSubmit(event) {
    if (event.target !== form) return;
    event.preventDefault();
    if (!form.reportValidity()) return;
    if (!orderItems.length) {
      if (status) {
        status.hidden = false;
        status.textContent = "Add at least one product before continuing.";
      }
      return;
    }
    const message = buildOrderMessage(new FormData(form));
    const url = openWhatsAppDraft(message);
    if (status) {
      status.innerHTML = `WhatsApp is ready with your order request. Review and send it there; your order is not confirmed until Rafna Investments confirms it. <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">Open WhatsApp</a>`;
      status.hidden = false;
    }
  }

  function handleContactEnquiry(event) {
    const enquiryForm = event.target.closest("form[data-contact-form]");
    if (!enquiryForm) return;
    event.preventDefault();
    if (!enquiryForm.reportValidity()) return;
    const values = new FormData(enquiryForm);
    const name = String(values.get("name") || "").trim();
    const phone = String(values.get("phone") || "").trim();
    const email = String(values.get("email") || "").trim() || "Not provided";
    const subject = String(values.get("subject") || "General enquiry").trim();
    const messageText = String(values.get("message") || "").trim();
    const message = [
      `Hello ${business.name},`,
      "",
      "I have a customer enquiry.",
      "",
      `Name: ${name}`,
      `Phone: ${phone}`,
      `Email: ${email}`,
      `Subject: ${subject}`,
      `Message: ${messageText}`
    ].join("\n");
    const url = openWhatsAppDraft(message);
    const statusNode = qs("[data-contact-status]", enquiryForm);
    if (statusNode) {
      statusNode.innerHTML = `Your enquiry is ready in WhatsApp. Review and send the message to contact Rafna Investments. <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">Open WhatsApp</a>`;
      statusNode.hidden = false;
    }
  }

  document.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-order-trigger]");
    if (trigger) {
      event.preventDefault();
      openOrder(trigger);
      return;
    }
    const addButton = event.target.closest("[data-add-order-product]");
    if (addButton) {
      addProduct(productSelect?.value || "");
      return;
    }
    const removeButton = event.target.closest("[data-remove-order-item]");
    if (removeButton) {
      orderItems.splice(Number(removeButton.dataset.removeOrderItem), 1);
      renderOrderItems();
      return;
    }
    if (event.target.closest("[data-close-order]")) {
      closeOrder();
      return;
    }
    if (event.target === dialog) closeOrder();
  });

  document.addEventListener("input", (event) => {
    const quantityInput = event.target.closest("[data-order-quantity]");
    if (!quantityInput) return;
    const index = Number(quantityInput.dataset.orderQuantity);
    if (!orderItems[index]) return;
    const quantity = Math.max(1, Number.parseInt(quantityInput.value, 10) || 1);
    orderItems[index].quantity = quantity;
    if (quantityInput.value !== String(quantity)) quantityInput.value = String(quantity);
    updateOrderTotal();
  });

  document.addEventListener("change", (event) => {
    const sizeSelect = event.target.closest("[data-order-size]");
    const variantSelect = event.target.closest("[data-order-variant]");
    if (sizeSelect && orderItems[Number(sizeSelect.dataset.orderSize)]) {
      orderItems[Number(sizeSelect.dataset.orderSize)].size = sizeSelect.value;
    }
    if (variantSelect && orderItems[Number(variantSelect.dataset.orderVariant)]) {
      orderItems[Number(variantSelect.dataset.orderVariant)].variant = variantSelect.value;
    }
  });

  document.addEventListener("submit", (event) => {
    if (event.target === form) handleOrderSubmit(event);
    else handleContactEnquiry(event);
  });

  dialog.addEventListener("close", () => {
    document.body.classList.remove("order-open");
    if (lastOrderTrigger && document.contains(lastOrderTrigger)) lastOrderTrigger.focus();
  });

  renderProductChoices();
  window.RAFNA_ORDER_FLOW = Object.freeze({
    openOrder,
    buildOrderMessage,
    getOrderItems: () => orderItems.map((item) => ({ ...item })),
    formatPrice
  });
})();
