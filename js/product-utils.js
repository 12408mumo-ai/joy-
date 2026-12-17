/* Shared customer-facing product format and stock helpers. */
(function () {
  "use strict";

  const STATUS_LABELS = {
    "in-stock": "In Stock",
    "out-of-stock": "Out of Stock",
    "on-request": "Available on Request"
  };

  function uniqueStrings(values) {
    const seen = new Set();
    return values.map((value) => String(value == null ? "" : value).trim()).filter((value) => {
      const key = value.toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function splitList(value) {
    if (Array.isArray(value)) return uniqueStrings(value);
    if (value == null) return [];
    return uniqueStrings(String(value).split(/[,;\n]+/));
  }

  function parseSpecs(value) {
    if (Array.isArray(value)) {
      return value.map((item) => {
        if (typeof item === "string") {
          const index = item.indexOf(":");
          return index > -1
            ? { label: item.slice(0, index).trim(), value: item.slice(index + 1).trim() }
            : { label: "Detail", value: item.trim() };
        }
        return {
          label: String(item?.label || "").trim(),
          value: String(item?.value == null ? "" : item.value).trim()
        };
      }).filter((item) => item.label && item.value);
    }
    return String(value || "").split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
      const index = line.indexOf(":");
      return index > -1
        ? { label: line.slice(0, index).trim(), value: line.slice(index + 1).trim() }
        : { label: "Detail", value: line };
    }).filter((item) => item.label && item.value);
  }

  function validStatus(value) {
    return Object.prototype.hasOwnProperty.call(STATUS_LABELS, value) ? value : "in-stock";
  }

  function normalizeProduct(product) {
    const source = product && typeof product === "object" ? product : {};
    const images = uniqueStrings(Array.isArray(source.images) ? source.images : [source.image]);
    const image = source.image || images[0] || "";
    return {
      ...source,
      id: source.id || String(source.name || "product").toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      name: String(source.name || "").trim(),
      categoryId: source.categoryId || "",
      price: Number(source.price) || 0,
      description: String(source.description || "").trim(),
      image,
      images: images.length ? images : (image ? [image] : []),
      sizes: splitList(source.sizes),
      types: splitList(source.types),
      variants: splitList(source.variants),
      keywords: splitList(source.keywords),
      specs: parseSpecs(source.specs),
      stockStatus: validStatus(source.stockStatus),
      featured: Boolean(source.featured),
      published: source.published !== false
    };
  }

  function formatPrice(value) {
    const amount = Number(value);
    return Number.isFinite(amount) && amount > 0 ? `KSh ${amount.toLocaleString("en-KE")}` : "KSh —";
  }

  function stockLabel(statusOrProduct) {
    const status = typeof statusOrProduct === "string" ? statusOrProduct : statusOrProduct?.stockStatus;
    return STATUS_LABELS[validStatus(status)];
  }

  function stockClass(statusOrProduct) {
    const status = typeof statusOrProduct === "string" ? statusOrProduct : statusOrProduct?.stockStatus;
    return `stock-${validStatus(status)}`;
  }

  function isOutOfStock(product) {
    return validStatus(product?.stockStatus) === "out-of-stock";
  }

  function isOnRequest(product) {
    return validStatus(product?.stockStatus) === "on-request";
  }

  function productKeywords(product, categoryName) {
    const normalized = normalizeProduct(product);
    return uniqueStrings([
      normalized.name,
      normalized.description,
      categoryName,
      ...normalized.keywords,
      ...normalized.sizes,
      ...normalized.types,
      ...normalized.variants,
      ...normalized.specs.map((item) => `${item.label} ${item.value}`)
    ]).map((value) => value.toLowerCase());
  }

  function buildWhatsAppMessage(product, options) {
    const settings = options || {};
    const normalized = normalizeProduct(product);
    const price = formatPrice(normalized.price);
    const size = settings.size ? ` Selected size: ${settings.size}.` : "";
    const variant = settings.variant ? ` Variant: ${settings.variant}.` : "";
    const link = settings.pageUrl ? ` Product page: ${settings.pageUrl}` : "";
    const mode = settings.mode || (isOutOfStock(normalized) ? "restock" : isOnRequest(normalized) ? "request" : "order");
    const businessName = window.RAFNA_BUSINESS?.name || "Rafna Investments";

    if (mode === "restock") return `Hello ${businessName}, I would like to enquire about restocking the ${normalized.name} (${price}).${link}`;
    if (mode === "request") return `Hello ${businessName}, I would like to request availability for the ${normalized.name} (${price}).${size}${variant}${link}`;
    return `Hello ${businessName}, I would like to order the ${normalized.name} (${price}).${size}${variant}${link}`;
  }

  window.RAFNA_PRODUCT_UTILS = Object.freeze({
    STATUS_LABELS,
    splitList,
    parseSpecs,
    normalizeProduct,
    formatPrice,
    stockLabel,
    stockClass,
    isOutOfStock,
    isOnRequest,
    productKeywords,
    buildWhatsAppMessage
  });
})();
