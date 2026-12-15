/*
 * Public-site adapter for the local admin catalogue.
 *
 * The admin dashboard stores products and categories under one localStorage key.
 * This adapter maps those records to the shape expected by js/app.js, so new
 * products, custom categories and uploaded images appear on the public site.
 */
(function () {
  "use strict";

  var seed = window.RAFNA_ADMIN_SEED;
  var config = window.RAFNA_ADMIN_CONFIG;
  var content = window.RAFNA_CONTENT;
  if (!seed || !config || !content) return;

  var fallbackCategoryImage = content.categories[0]?.image || "assets/images/category-mattresses.jpg";
  var fallbackProductImage = content.products[0]?.image || fallbackCategoryImage;

  function readCatalog() {
    try {
      var raw = window.localStorage.getItem(config.storageKey);
      if (!raw) return { categories: seed.categories, products: seed.products };
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.categories) || !Array.isArray(parsed.products)) {
        return { categories: seed.categories, products: seed.products };
      }
      return parsed;
    } catch (error) {
      return { categories: seed.categories, products: seed.products };
    }
  }

  function publicImage(value, fallback) {
    var path = String(value || "").trim();
    if (!path) return fallback;
    if (/^(data:|blob:|https?:|\/)/i.test(path)) return path;
    return path.replace(/^\.\.\//, "").replace(/^\.\//, "");
  }

  function formatPrice(value) {
    var amount = Number(value);
    return Number.isFinite(amount) && amount > 0
      ? `KSh ${amount.toLocaleString("en-KE")}`
      : "KSh —";
  }

  function syncContent(emitEvent) {
    var catalog = readCatalog();
    var categories = catalog.categories
      .filter((category) => category && category.name)
      .map((category) => ({
        id: category.id || category.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        name: category.name,
        image: publicImage(category.image, fallbackCategoryImage),
        alt: `${category.name} collection`,
        href: "#featured"
      }));

    var categoryNames = new Map(categories.map((category) => [category.id, category.name]));
    var products = catalog.products
      .filter((product) => product && product.name)
      .slice()
      .sort((a, b) => new Date(b.addedAt || 0) - new Date(a.addedAt || 0))
      .map((product) => ({
        id: product.id || product.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        name: product.name,
        category: categoryNames.get(product.categoryId) || "Uncategorized",
        price: formatPrice(product.price),
        image: publicImage(product.image, fallbackProductImage),
        alt: product.name,
        message: `Hello RAFNA Investments, I would like to order the ${product.name}.`,
        description: product.description || ""
      }));

    content.categories = categories;
    content.products = products;
    window.RAFNA_CATALOG_DATA = { categories, products };

    if (emitEvent) {
      window.dispatchEvent(new CustomEvent("rafna:catalog-updated"));
    }
  }

  syncContent(false);
  window.RAFNA_CATALOG = { refresh: () => syncContent(true) };

  window.addEventListener("storage", (event) => {
    if (event.key === config.storageKey) syncContent(true);
  });
})();
