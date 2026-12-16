/*
 * Public-site adapter for the local admin catalogue.
 *
 * The admin dashboard stores products and categories under one localStorage key.
 * This adapter maps those records to one normalized public product shape, so the
 * homepage, shop, product pages and search all use the same data.
 */
(function () {
  "use strict";

  const seed = window.RAFNA_ADMIN_SEED;
  const config = window.RAFNA_ADMIN_CONFIG;
  const content = window.RAFNA_CONTENT;
  const utils = window.RAFNA_PRODUCT_UTILS;
  const site = window.RAFNA_SITE;
  if (!seed || !config || !content || !utils) return;

  const fallbackCategoryImage = content.categories[0]?.image || "assets/images/category-mattresses.jpg";
  const fallbackProductImage = content.products[0]?.image || fallbackCategoryImage;

  const productUrl = (id) => site?.productUrl
    ? site.productUrl(id)
    : `product.html?id=${encodeURIComponent(id)}`;
  const shopUrl = (params) => site?.shopUrl
    ? site.shopUrl(params)
    : "shop.html";

  function readCatalog() {
    try {
      const raw = window.localStorage.getItem(config.storageKey);
      if (!raw) return { categories: seed.categories, products: seed.products };
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.categories) || !Array.isArray(parsed.products)) {
        return { categories: seed.categories, products: seed.products };
      }
      return parsed;
    } catch (error) {
      return { categories: seed.categories, products: seed.products };
    }
  }

  function publicImage(value, fallback) {
    const path = String(value || "").trim();
    if (!path) return fallback;
    if (/^(data:|blob:|https?:|\/)/i.test(path)) return path;
    return path.replace(/^\.\.\//, "").replace(/^\.\//, "");
  }

  function syncContent(emitEvent) {
    const catalog = readCatalog();
    const categories = catalog.categories
      .filter((category) => category && category.name)
      .map((category) => {
        const id = category.id || String(category.name).toLowerCase().replace(/[^a-z0-9]+/g, "-");
        return {
          id,
          name: category.name,
          image: publicImage(category.image, fallbackCategoryImage),
          alt: `${category.name} collection`,
          href: shopUrl({ category: id })
        };
      });

    const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
    const products = catalog.products
      .filter((product) => product && product.name)
      .slice()
      .sort((a, b) => new Date(b.addedAt || 0) - new Date(a.addedAt || 0))
      .map((product) => {
        const normalized = utils.normalizeProduct(product);
        if (!normalized.published) return null;
        const categoryName = categoryNames.get(normalized.categoryId) || "Uncategorized";
        const image = publicImage(normalized.image, fallbackProductImage);
        const images = normalized.images.length
          ? normalized.images.map((item) => publicImage(item, fallbackProductImage))
          : [image];
        const cta = site?.productCta
          ? site.productCta(normalized, { compact: true })
          : {
            kind: "order",
            label: "Order",
            ariaLabel: `Order ${normalized.name} on WhatsApp`,
            message: `Hello ${window.RAFNA_BUSINESS?.name || "Rafna Investments"}, I would like to order the ${normalized.name}.`,
            pageUrl: productUrl(normalized.id)
          };

        return {
          ...normalized,
          category: categoryName,
          priceLabel: utils.formatPrice(normalized.price),
          image,
          images,
          alt: normalized.name,
          href: productUrl(normalized.id),
          message: cta.message,
          orderLabel: cta.label,
          orderAriaLabel: cta.ariaLabel || `Order ${normalized.name} on WhatsApp`,
          ctaKind: cta.kind,
          keywords: utils.productKeywords(normalized, categoryName)
        };
      })
      .filter(Boolean);

    content.categories = categories;
    content.products = products;
    window.RAFNA_CATALOG_DATA = { categories, products };

    if (emitEvent) {
      window.dispatchEvent(new CustomEvent("rafna:catalog-updated"));
    }
  }

  function getFeaturedProducts(limit) {
    const products = content.products.slice();
    const featured = products.filter((product) => product.featured);
    const rest = products.filter((product) => !product.featured);
    return [...featured, ...rest].slice(0, limit || products.length);
  }

  function getRelatedProducts(id, limit = 4) {
    const current = content.products.find((product) => product.id === id);
    const pool = content.products.filter((product) => product.id !== id);
    const sameCategory = current
      ? pool.filter((product) => product.categoryId === current.categoryId)
      : [];
    const featured = pool.filter((product) => product.featured && !sameCategory.includes(product));
    const others = pool.filter((product) => !sameCategory.includes(product) && !featured.includes(product));
    const seen = new Set();
    return [...sameCategory, ...featured, ...others]
      .filter((product) => {
        if (seen.has(product.id)) return false;
        seen.add(product.id);
        return true;
      })
      .slice(0, limit);
  }

  syncContent(false);

  window.RAFNA_CATALOG = {
    refresh: () => syncContent(true),
    getAllProducts: () => content.products.slice(),
    getProduct: (id) => content.products.find((product) => product.id === id) || null,
    getCategories: () => content.categories.slice(),
    getFeaturedProducts,
    getRelatedProducts
  };

  window.addEventListener("storage", (event) => {
    if (event.key === config.storageKey) syncContent(true);
  });
})();
