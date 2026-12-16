/*
 * Shared catalogue configuration, demo seed and product-model helpers.
 *
 * Both the public site and admin dashboard load this file so there is one
 * catalogue shape and no admin-only seed script on public pages. The current
 * runtime is a local localStorage demo; the Firebase deployment notes describe
 * the Firestore/Auth/Storage changes required for production.
 */
window.RAFNA_ADMIN_CONFIG = {
  mode: "local-demo",
  storageKey: "rafna-admin-catalog-v1",
  pageSize: 3,
  maxImageSizeMB: 5,
  maxGalleryImages: 5,
  productImageMaxEdge: 1200,
  categoryImageMaxEdge: 1000,
  allowedImageTypes: ["image/jpeg", "image/png", "image/webp"],
  stockStatuses: [
    { id: "in-stock", label: "In Stock" },
    { id: "out-of-stock", label: "Out of Stock" },
    { id: "on-request", label: "Available on Request" }
  ],
  mattressSizes: ["3ft", "4ft", "4ft6", "5ft", "6ft"],
  mattressTypes: ["Foam", "Fibre", "Spring", "Orthopaedic"],
  supabase: {
    url: "",
    anonKey: "",
    storageBucket: "product-images",
    tables: {
      products: "products",
      categories: "categories"
    }
  }
};

window.RAFNA_ADMIN_SEED = {
  categories: [
    {
      id: "mattresses",
      name: "Mattresses",
      description: "Everyday spring, foam and hybrid mattresses.",
      image: "../assets/images/category-mattresses.jpg"
    },
    {
      id: "orthopaedic-mattresses",
      name: "Orthopaedic Mattresses",
      description: "Firmer support-focused mattresses.",
      image: "../assets/images/product-orthopaedic-mattress.jpg"
    },
    {
      id: "beddings",
      name: "Beddings",
      description: "Duvets, sheets and coordinated bedding sets.",
      image: "../assets/images/category-bedding.jpg"
    },
    {
      id: "household-products",
      name: "Household Products",
      description: "Pillows, blankets and other home comfort essentials.",
      image: "../assets/images/category-pillows.jpg"
    }
  ],

  products: [
    {
      id: "orthopaedic-mattress",
      name: "Orthopaedic Mattress",
      categoryId: "orthopaedic-mattresses",
      price: 28500,
      description: "Firm, supportive quilted mattress designed for balanced spinal alignment and lasting everyday comfort.",
      image: "../assets/images/product-orthopaedic-mattress.jpg",
      images: [
        "../assets/images/product-orthopaedic-mattress.jpg",
        "../assets/images/product-orthopaedic-mattress-detail-a.jpg",
        "../assets/images/product-orthopaedic-mattress-detail-b.jpg"
      ],
      sizes: ["3ft", "4ft", "4ft6", "5ft", "6ft"],
      types: ["Orthopaedic"],
      variants: ["Firm", "Extra Firm"],
      specs: [
        { label: "Comfort", value: "Firm orthopaedic support" },
        { label: "Core", value: "High-density reflex foam" },
        { label: "Cover", value: "Quilted breathable fabric" },
        { label: "Depth", value: "Approximately 25 cm" },
        { label: "Warranty", value: "5 years" }
      ],
      keywords: ["orthopaedic", "firm", "back support", "foam", "mattress"],
      stockStatus: "in-stock",
      featured: true,
      published: true,
      addedAt: "2026-12-15T09:30:00.000Z",
      dateLabel: "Today",
      isRecent: true
    },
    {
      id: "spring-mattress",
      name: "Spring Mattress",
      categoryId: "mattresses",
      price: 22900,
      description: "Plush quilted spring mattress with a supportive core and a soft, breathable sleeping surface.",
      image: "../assets/images/product-spring-mattress.jpg",
      images: [
        "../assets/images/product-spring-mattress.jpg",
        "../assets/images/product-spring-mattress-detail-a.jpg",
        "../assets/images/product-spring-mattress-detail-b.jpg"
      ],
      sizes: ["3ft", "4ft", "4ft6", "5ft", "6ft"],
      types: ["Spring"],
      variants: ["Medium", "Plush"],
      specs: [
        { label: "Comfort", value: "Medium-plush" },
        { label: "Core", value: "Bonnell spring unit" },
        { label: "Cover", value: "Soft knitted fabric" },
        { label: "Depth", value: "Approximately 23 cm" },
        { label: "Warranty", value: "3 years" }
      ],
      keywords: ["spring", "plush", "medium", "mattress", "bed"],
      stockStatus: "in-stock",
      featured: true,
      published: true,
      addedAt: "2026-12-14T11:00:00.000Z",
      dateLabel: "Yesterday",
      isRecent: true
    },
    {
      id: "premium-duvet",
      name: "Premium Duvet",
      categoryId: "beddings",
      price: 6800,
      description: "Soft, lofty duvet with matching pillowcases for a clean and comfortable bedroom finish.",
      image: "../assets/images/product-premium-duvet.jpg",
      images: [
        "../assets/images/product-premium-duvet.jpg",
        "../assets/images/product-premium-duvet-detail-a.jpg",
        "../assets/images/product-premium-duvet-detail-b.jpg"
      ],
      sizes: ["Single", "Double", "Queen", "King"],
      types: [],
      variants: ["4.5 Tog", "10.5 Tog", "13.5 Tog"],
      specs: [
        { label: "Filling", value: "Hypoallergenic microfibre" },
        { label: "Cover", value: "Cotton-rich percale" },
        { label: "Care", value: "Machine washable" },
        { label: "Includes", value: "Matching pillowcases" }
      ],
      keywords: ["duvet", "bedding", "blanket", "pillowcase", "soft"],
      stockStatus: "on-request",
      featured: false,
      published: true,
      addedAt: "2026-12-12T14:15:00.000Z",
      dateLabel: "12 Dec 2026",
      isRecent: false
    },
    {
      id: "comfort-pillows",
      name: "Comfort Pillows",
      categoryId: "household-products",
      price: 2400,
      description: "A pair of plump, breathable pillows with crisp piped cotton covers for everyday comfort.",
      image: "../assets/images/product-comfort-pillows.jpg",
      images: [
        "../assets/images/product-comfort-pillows.jpg",
        "../assets/images/product-comfort-pillows-detail-a.jpg",
        "../assets/images/product-comfort-pillows-detail-b.jpg"
      ],
      sizes: ["Standard", "King"],
      types: [],
      variants: ["Pair", "Single"],
      specs: [
        { label: "Filling", value: "Breathable hollowfibre" },
        { label: "Cover", value: "Piped cotton blend" },
        { label: "Support", value: "Medium" },
        { label: "Care", value: "Machine washable" }
      ],
      keywords: ["pillow", "pillows", "cushion", "bedding", "pair"],
      stockStatus: "out-of-stock",
      featured: false,
      published: true,
      addedAt: "2026-12-08T10:45:00.000Z",
      dateLabel: "08 Dec 2026",
      isRecent: false
    }
  ]
};

/* Shared product-model helpers used by the public site and admin dashboard. */
(function () {
  "use strict";

  const STATUS_LABELS = {
    "in-stock": "In Stock",
    "out-of-stock": "Out of Stock",
    "on-request": "Available on Request"
  };

  function uniqueStrings(values) {
    const seen = new Set();
    return values
      .map((value) => String(value == null ? "" : value).trim())
      .filter((value) => {
        if (!value || seen.has(value.toLowerCase())) return false;
        seen.add(value.toLowerCase());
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
      return value
        .map((item) => {
          if (typeof item === "string") {
            const index = item.indexOf(":");
            return index > -1
              ? { label: item.slice(0, index).trim(), value: item.slice(index + 1).trim() }
              : { label: "Detail", value: item.trim() };
          }
          return {
            label: String(item.label || "").trim(),
            value: String(item.value == null ? "" : item.value).trim()
          };
        })
        .filter((item) => item.label && item.value);
    }
    return String(value || "")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const index = line.indexOf(":");
        return index > -1
          ? { label: line.slice(0, index).trim(), value: line.slice(index + 1).trim() }
          : { label: "Detail", value: line };
      })
      .filter((item) => item.label && item.value);
  }

  function specsToText(specs) {
    return parseSpecs(specs).map((item) => `${item.label}: ${item.value}`).join("\n");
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
    return Number.isFinite(amount) && amount > 0
      ? `KSh ${amount.toLocaleString("en-KE")}`
      : "KSh —";
  }

  function stockLabel(statusOrProduct) {
    const status = typeof statusOrProduct === "string"
      ? statusOrProduct
      : statusOrProduct && statusOrProduct.stockStatus;
    return STATUS_LABELS[validStatus(status)];
  }

  function stockClass(statusOrProduct) {
    const status = typeof statusOrProduct === "string"
      ? statusOrProduct
      : statusOrProduct && statusOrProduct.stockStatus;
    return `stock-${validStatus(status)}`;
  }

  function isOutOfStock(product) {
    return validStatus(product && product.stockStatus) === "out-of-stock";
  }

  function isOnRequest(product) {
    return validStatus(product && product.stockStatus) === "on-request";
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

    if (mode === "restock") {
      return `Hello ${businessName}, I would like to enquire about restocking the ${normalized.name} (${price}).${link}`;
    }
    if (mode === "request") {
      return `Hello ${businessName}, I would like to request availability for the ${normalized.name} (${price}).${size}${variant}${link}`;
    }
    return `Hello ${businessName}, I would like to order the ${normalized.name} (${price}).${size}${variant}${link}`;
  }

  window.RAFNA_PRODUCT_UTILS = {
    STATUS_LABELS,
    splitList,
    parseSpecs,
    specsToText,
    normalizeProduct,
    formatPrice,
    stockLabel,
    stockClass,
    isOutOfStock,
    isOnRequest,
    productKeywords,
    buildWhatsAppMessage
  };
})();
