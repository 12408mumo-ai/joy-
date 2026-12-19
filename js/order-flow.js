/*
 * Lightweight customer order-request and enquiry flows.
 * Order requests are prepared for WhatsApp review; the customer must send the
 * message, and Rafna Investments confirms any order separately.
 */
(function () {
  "use strict";

  const site = window.RAFNA_SITE;
  const utils = window.RAFNA_PRODUCT_UTILS;
  const business = window.RAFNA_BUSINESS;
  if (!site || !utils || !business) return;

  const { qs, escapeHtml, icon, whatsappUrl } = site;
  const dialogMarkup = `
    <dialog class="order-dialog" id="rafna-order-dialog" aria-labelledby="order-title" aria-describedby="order-intro">
      <div class="order-dialog-inner">
        <header class="order-dialog-head">
          <div>
            <p class="eyebrow"><span class="eyebrow-line"></span> WhatsApp order request</p>
            <h2 id="order-title">Quick order</h2>
            <p id="order-intro">Choose the quantity for each product, then enter your phone number and select pickup or delivery. WhatsApp will open with a draft for you to review and send.</p>
          </div>
          <button class="icon-btn order-dialog-close" type="button" data-close-order aria-label="Close order form">${icon("close")}</button>
        </header>
        <form id="rafna-order-form">
          <section class="order-items-section" aria-labelledby="order-items-heading">
            <div class="order-section-heading">
              <h3 id="order-items-heading">Order summary</h3>
              <span class="order-request-label">Request — not confirmed</span>
            </div>
            <div class="order-items-list" id="order-items-list" aria-live="polite"></div>
          </section>
          <section class="order-customer-section" aria-labelledby="order-customer-heading">
            <h3 id="order-customer-heading">Order details</h3>
            <div class="order-customer-grid">
              <label class="order-field">Phone number <span aria-hidden="true">*</span>
                <input class="input" id="order-customer-phone" name="customerPhone" type="tel" autocomplete="tel" inputmode="tel" maxlength="32" placeholder="Your phone number" required>
              </label>
              <label class="order-field">Order method <span aria-hidden="true">*</span>
                <select class="input select-input" id="order-method" name="orderMethod" required>
                  <option value="">Choose pickup or delivery</option>
                  <option value="Shop Pickup">Shop Pickup</option>
                  <option value="Delivery">Delivery</option>
                </select>
              </label>
            </div>
          </section>
          <p class="order-disclaimer">Continue opens a pre-filled WhatsApp message. Review and send it there. Your order is not confirmed until Rafna Investments confirms it.</p>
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
  const status = qs("#order-form-status");
  let orderItems = [];
  let lastOrderTrigger = null;

  function findProduct(id) {
    const products = window.RAFNA_CATALOG_DATA?.products || [];
    return products.find((product) => String(product.id) === String(id));
  }

  function quantityFromTrigger(trigger, item) {
    const supplied = item?.quantity || trigger.dataset.orderQuantity;
    if (supplied) return Math.max(1, Number.parseInt(supplied, 10) || 1);
    const context = trigger.closest("[data-order-cart], [data-cart-item], .product-card") || document;
    const control = context.querySelector('[data-product-quantity], input[name="quantity"], select[name="quantity"]');
    return Math.max(1, Number.parseInt(control?.value, 10) || 1);
  }

  function selectedOrderItems(trigger) {
    const suppliedItems = trigger.dataset.orderItems;
    if (suppliedItems) {
      try {
        const parsed = JSON.parse(suppliedItems);
        if (Array.isArray(parsed)) {
          return parsed.filter((item) => item && typeof item === "object").map((item) => ({
            productId: item.productId || item.id,
            quantity: quantityFromTrigger(trigger, item),
            size: String(item.size || ""),
            variant: String(item.variant || "")
          })).filter((item) => findProduct(item.productId));
        }
      } catch (error) {
        console.warn("Ignoring invalid order item data.", error);
      }
    }

    const productId = trigger.dataset.orderProductId || "";
    if (!productId || !findProduct(productId)) return [];
    return [{
      productId,
      quantity: quantityFromTrigger(trigger),
      size: trigger.dataset.orderSize || "",
      variant: trigger.dataset.orderVariant || ""
    }];
  }

  function renderOrderSummary() {
    if (!rows) return;
    if (!orderItems.length) {
      rows.innerHTML = '<p class="order-empty">No product was selected. You can describe what you need in WhatsApp after it opens.</p>';
      return;
    }

    rows.innerHTML = orderItems.map((item, index) => {
      const product = findProduct(item.productId);
      if (!product) return "";
      const options = [item.size ? `Size: ${item.size}` : "", item.variant ? `Variant: ${item.variant}` : ""]
        .filter(Boolean).join(" · ");
      return `
        <article class="order-item-row" data-order-row="${index}">
          <div class="order-item-summary">
            <div>
              <h4>${escapeHtml(product.name)}</h4>
              <p>${options ? escapeHtml(options) : "Set the quantity you’d like to request."}</p>
            </div>
            <span class="stock-badge ${escapeHtml(utils.stockClass(product))}">${escapeHtml(utils.stockLabel(product))}</span>
          </div>
          <div class="order-item-controls">
            <label class="order-item-option" for="order-item-quantity-${index}">Quantity
              <input class="input" id="order-item-quantity-${index}" name="quantity-${index}" type="number" min="1" step="1" inputmode="numeric" autocomplete="off" value="${Math.max(1, Number(item.quantity) || 1)}" data-order-quantity-index="${index}" required>
            </label>
          </div>
        </article>
      `;
    }).join("");
  }

  function handleQuantityInput(event) {
    const input = event.target instanceof Element
      ? event.target.closest("input[data-order-quantity-index]")
      : null;
    if (!(input instanceof HTMLInputElement)) return;
    const index = Number.parseInt(input.dataset.orderQuantityIndex || "", 10);
    const quantity = Number(input.value);
    if (!Number.isInteger(index) || !orderItems[index] || !Number.isSafeInteger(quantity) || quantity < 1) return;
    orderItems[index].quantity = quantity;
  }

  function handleQuantityChange(event) {
    const input = event.target instanceof Element
      ? event.target.closest("input[data-order-quantity-index]")
      : null;
    if (!(input instanceof HTMLInputElement)) return;
    const index = Number.parseInt(input.dataset.orderQuantityIndex || "", 10);
    if (!Number.isInteger(index) || !orderItems[index]) return;
    const parsed = Math.floor(Number(input.value));
    const quantity = Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
    input.value = String(quantity);
    orderItems[index].quantity = quantity;
  }

  if (rows) {
    rows.addEventListener("input", handleQuantityInput);
    rows.addEventListener("change", handleQuantityChange);
  }

  function openOrder(trigger) {
    lastOrderTrigger = trigger;
    orderItems = selectedOrderItems(trigger);
    renderOrderSummary();
    const intro = qs("#order-intro");
    if (intro) {
      intro.textContent = orderItems.length
        ? "Choose a quantity for each product, then enter your phone number and select pickup or delivery. WhatsApp will open with a draft for you to review and send."
        : "Enter your phone number and choose pickup or delivery. WhatsApp will open so you can describe what you need.";
    }
    form.reset();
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
    const customerPhone = String(formData.get("customerPhone") || "").trim();
    const orderMethod = String(formData.get("orderMethod") || "").trim();
    const products = orderItems.map((item) => ({ item, product: findProduct(item.productId) }))
      .filter((entry) => entry.product);
    const outOfStock = products.filter(({ product }) => utils.isOutOfStock(product));
    const onRequest = products.filter(({ product }) => utils.isOnRequest(product));

    let opening = "I would like to place an order.";
    let closing = "Please assist me with my order.";
    if (products.length && outOfStock.length === products.length) {
      opening = "I would like to enquire about restocking this product.";
      closing = "Please let me know about restocking. Thank you.";
    } else if (outOfStock.length) {
      opening = "I would like to place an order and check restocking for any out-of-stock product below.";
      closing = "Please assist me with availability and my order.";
    } else if (products.length && onRequest.length === products.length) {
      opening = "I would like to check availability for this product.";
      closing = "Please confirm availability. Thank you.";
    } else if (onRequest.length) {
      opening = "I would like to place an order and check availability for the product(s) marked Available on Request.";
      closing = "Please assist me with availability and my order.";
    }

    const productLines = products.flatMap(({ item, product }, index) => {
      const productPage = site.productUrl ? site.productUrl(product.id) : `product.html?id=${encodeURIComponent(product.id)}`;
      const lines = [
        `Product: ${product.name}`,
        `Quantity: ${Math.max(1, Number(item.quantity) || 1)}`,
        `Price: ${utils.formatPrice(product.price)}`,
        `Product page: ${productPage}`
      ];
      if (item.size) lines.push(`Size: ${item.size}`);
      if (item.variant) lines.push(`Variant: ${item.variant}`);
      if (utils.isOutOfStock(product)) lines.push("Availability: Out of Stock");
      else if (utils.isOnRequest(product)) lines.push("Availability: Available on Request");
      return index ? ["", ...lines] : lines;
    });

    const message = [
      `Hello ${business.name},`,
      "",
      opening,
      "",
      `Phone Number: ${customerPhone}`,
      `Order Method: ${orderMethod}`,
      ...(productLines.length ? ["", ...productLines] : []),
      ...(orderMethod === "Delivery" ? ["", "Delivery location: I will share it with you in WhatsApp."] : []),
      "",
      closing,
      "This is a request only; the order is not confirmed until Rafna Investments confirms it."
    ];
    return message.join("\n");
  }

  function openWhatsAppDraft(message) {
    const url = whatsappUrl(message);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    anchor.setAttribute("aria-hidden", "true");
    anchor.tabIndex = -1;
    anchor.style.position = "fixed";
    anchor.style.left = "-9999px";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    return url;
  }

  function handleOrderSubmit(event) {
    if (event.target !== form) return;
    event.preventDefault();
    if (!form.reportValidity()) return;
    const message = buildOrderMessage(new FormData(form));
    const url = openWhatsAppDraft(message);
    if (status) {
      status.innerHTML = `Your WhatsApp draft is ready. Review and press Send; this is not a confirmed order. <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">Open WhatsApp</a>`;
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
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const trigger = target.closest("[data-order-trigger]");
    if (trigger) {
      event.preventDefault();
      openOrder(trigger);
      return;
    }
    if (target.closest("[data-close-order]")) {
      closeOrder();
      return;
    }
    if (target === dialog) closeOrder();
  });

  document.addEventListener("submit", (event) => {
    if (event.target === form) handleOrderSubmit(event);
    else if (event.target instanceof HTMLFormElement) handleContactEnquiry(event);
  });

  dialog.addEventListener("close", () => {
    document.body.classList.remove("order-open");
    if (lastOrderTrigger && document.contains(lastOrderTrigger)) lastOrderTrigger.focus();
  });

  window.RAFNA_ORDER_FLOW = Object.freeze({
    openOrder,
    buildOrderMessage,
    getOrderItems: () => orderItems.map((item) => ({ ...item }))
  });
})();
