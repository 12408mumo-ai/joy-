/*
 * Shared public-site helpers and lightweight page chrome behaviour.
 *
 * This file is loaded on the homepage, shop and individual product pages so
 * they use one implementation of image handling, WhatsApp links, stock labels
 * and mobile navigation. The homepage keeps its inline above-the-fold markup
 * for LCP; these scripts only enhance behaviour after the HTML is parsed.
 */
(function () {
  "use strict";

  const utils = window.RAFNA_PRODUCT_UTILS;
  const business = window.RAFNA_BUSINESS || {};
  const imageWidths = [160, 400, 800];

  const qs = (selector, scope = document) => scope.querySelector(selector);
  const qsa = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  const escapeHtml = (value) => String(value == null ? "" : value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

  const icon = (name, className = "icon") =>
    `<svg class="${className}" aria-hidden="true"><use href="#icon-${name}"></use></svg>`;

  const fallbackImage = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="#f7f3e9"/><path d="M90 270h220v-60a30 30 0 0 0-30-30H120a30 30 0 0 0-30 30v60Z" fill="#fffdf7" stroke="#d9bf8d" stroke-width="8"/><path d="M120 180v-30a80 80 0 0 1 160 0v30" fill="none" stroke="#d9bf8d" stroke-width="8"/></svg>'
  )}`;

  function localImageBase(image) {
    const match = String(image || "").match(/(?:\.\.\/|\.\/)?assets\/images\/([^/?#]+)\.jpg$/);
    return match ? match[1] : null;
  }

  function optimizedSrcset(base, extension) {
    return imageWidths
      .map((width) => `assets/images/optimized/${base}-${width}.${extension} ${width}w`)
      .join(", ");
  }

  function optimizedImage(image, width = 400, extension = "webp") {
    const base = localImageBase(image);
    return base ? `assets/images/optimized/${base}-${width}.${extension}` : image;
  }

  function thumbnailImage(image) {
    return optimizedImage(image, 160, "webp");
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

  function whatsappUrl(message) {
    const businessName = business.name || "Rafna Investments";
    const rawMessage = String(message || "I would like to enquire about your products.").trim();
    const text = /^hello\s+/i.test(rawMessage)
      ? rawMessage.replace(/^hello\s+RAFNA Investments/i, `Hello ${businessName}`)
      : `Hello ${businessName},\n\n${rawMessage}`;
    const base = business.whatsapp?.url || "https://wa.me/";
    return `${base}?text=${encodeURIComponent(text)}`;
  }

  function hydrateBusinessInfo(scope = document) {
    if (business.name) {
      qsa("[data-business-name]", scope).forEach((element) => {
        element.textContent = business.name;
      });
    }
    qsa("[data-business-phone]", scope).forEach((link) => {
      if (!business.phone) return;
      link.href = business.phone.href;
      const label = qs("[data-business-phone-text]", link);
      if (label) label.textContent = business.phone.display;
    });
    qsa("[data-business-email]", scope).forEach((link) => {
      if (!business.email) return;
      link.href = `mailto:${business.email}`;
      const label = qs("[data-business-email-text]", link);
      if (label) label.textContent = business.email;
    });
    qsa("[data-business-location]", scope).forEach((link) => {
      if (!business.location || !business.directionsUrl) return;
      link.href = business.directionsUrl;
      const label = qs("[data-business-location-text]", link);
      if (label) label.textContent = business.location;
    });
  }

  function hydrateWhatsAppLinks(scope = document) {
    qsa("[data-whatsapp]", scope).forEach((link) => {
      const message = link.getAttribute("data-whatsapp") || "";
      link.setAttribute("href", whatsappUrl(message));
      link.setAttribute("target", "_blank");
      link.setAttribute("rel", "noopener noreferrer");
    });
  }

  function productUrl(id) {
    const url = new URL("product.html", document.baseURI);
    url.search = "";
    url.searchParams.set("id", id);
    return url.toString();
  }

  function shopUrl(params) {
    const url = new URL("shop.html", document.baseURI);
    url.search = "";
    Object.entries(params || {}).forEach(([key, value]) => {
      if (value !== "" && value != null) url.searchParams.set(key, value);
    });
    return url.toString();
  }

  function stockBadge(productOrStatus) {
    const label = utils.stockLabel(productOrStatus);
    const statusClass = utils.stockClass(productOrStatus);
    return `<span class="stock-badge ${statusClass}">${escapeHtml(label)}</span>`;
  }

  function productCta(product, options) {
    const settings = options || {};
    const normalized = utils.normalizeProduct(product);
    const mode = utils.isOutOfStock(normalized)
      ? "restock"
      : utils.isOnRequest(normalized)
        ? "request"
        : "order";
    const pageUrl = settings.pageUrl || productUrl(normalized.id);
    const message = utils.buildWhatsAppMessage(normalized, {
      mode,
      pageUrl,
      size: settings.size,
      variant: settings.variant
    });
    const ariaLabels = {
      order: `Order ${normalized.name} on WhatsApp`,
      restock: `Send a restocking enquiry for ${normalized.name} on WhatsApp`,
      request: `Request availability for ${normalized.name} on WhatsApp`
    };
    return {
      kind: mode,
      label: "Order",
      ariaLabel: ariaLabels[mode] || `Order ${normalized.name} on WhatsApp`,
      message,
      pageUrl
    };
  }

  function attachImageFallback() {
    document.addEventListener("error", (event) => {
      const target = event.target;
      if (target instanceof HTMLImageElement && !target.dataset.fallbackApplied) {
        target.dataset.fallbackApplied = "true";
        target.src = fallbackImage;
      }
    }, true);
  }

  const header = qs(".site-header");
  const menuToggle = qs(".menu-toggle");
  const mobilePanel = qs("#mobile-panel");
  const menuScrim = qs("#menu-scrim");
  const bottomMore = qs(".mobile-bottom-more");
  const benefits = qs(".benefits");
  const floatingWhatsApp = qs(".floating-whatsapp");

  function openMenu() {
    if (!mobilePanel || !menuToggle) return;
    mobilePanel.hidden = false;
    if (menuScrim) menuScrim.hidden = false;
    document.body.classList.add("menu-open");
    menuToggle.setAttribute("aria-expanded", "true");
    menuToggle.setAttribute("aria-label", "Close menu");
    bottomMore?.setAttribute("aria-expanded", "true");
    bottomMore?.setAttribute("aria-label", "Close more navigation");
  }

  function closeMenu(restoreFocus = false) {
    if (!mobilePanel || !menuToggle || mobilePanel.hidden) return;
    mobilePanel.hidden = true;
    if (menuScrim) menuScrim.hidden = true;
    document.body.classList.remove("menu-open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open menu");
    bottomMore?.setAttribute("aria-expanded", "false");
    bottomMore?.setAttribute("aria-label", "Open more navigation");
    if (restoreFocus) menuToggle.focus();
  }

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

  function initCommon() {
    attachImageFallback();
    hydrateBusinessInfo();
    hydrateWhatsAppLinks();

    if (menuToggle) {
      menuToggle.addEventListener("click", () => {
        if (mobilePanel.hidden) openMenu();
        else closeMenu();
      });
    }
    if (bottomMore) {
      bottomMore.addEventListener("click", () => {
        if (mobilePanel?.hidden) openMenu();
        else closeMenu();
      });
    }
    if (menuScrim) menuScrim.addEventListener("click", () => closeMenu());
    qsa("a", mobilePanel || document.createElement("div")).forEach((link) => {
      link.addEventListener("click", () => closeMenu());
    });

    window.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 980) closeMenu();
      updateScrollState();
    });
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

    const year = qs("#year");
    if (year) year.textContent = String(new Date().getFullYear());
  }

  const api = {
    qs,
    qsa,
    escapeHtml,
    icon,
    fallbackImage,
    localImageBase,
    optimizedSrcset,
    optimizedImage,
    thumbnailImage,
    responsivePicture,
    whatsappUrl,
    hydrateBusinessInfo,
    hydrateWhatsAppLinks,
    productUrl,
    shopUrl,
    stockBadge,
    productCta,
    openMenu,
    closeMenu,
    updateScrollState,
    initCommon
  };

  window.RAFNA_SITE = api;
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initCommon, { once: true });
  } else {
    initCommon();
  }
})();
