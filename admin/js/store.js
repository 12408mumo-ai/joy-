(function () {
  "use strict";

  const seed = window.RAFNA_ADMIN_SEED;
  const config = window.RAFNA_ADMIN_CONFIG;
  const utils = window.RAFNA_PRODUCT_UTILS;
  if (!seed || !config) return;

  const clone = (value) => JSON.parse(JSON.stringify(value));
  const normalize = (value) => utils?.normalizeProduct ? utils.normalizeProduct(value) : value;
  const defaultCategoryImage = seed.categories[0]?.image || "";

  function initialState() {
    return {
      categories: clone(seed.categories),
      products: seed.products.map(normalize)
    };
  }

  function withCategoryImages(categories) {
    return categories.map((category) => {
      const seedMatch = seed.categories.find((item) => item.id === category.id);
      return {
        ...category,
        image: category.image || seedMatch?.image || defaultCategoryImage
      };
    });
  }

  function load() {
    try {
      const raw = window.localStorage.getItem(config.storageKey);
      if (!raw) return initialState();
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.products) || !Array.isArray(parsed.categories)) return initialState();
      return {
        categories: withCategoryImages(parsed.categories),
        products: parsed.products.map(normalize)
      };
    } catch (error) {
      return initialState();
    }
  }

  let state = load();

  function persistOrThrow() {
    try {
      window.localStorage.setItem(config.storageKey, JSON.stringify(state));
    } catch (error) {
      throw new Error("Could not save the images locally. Try smaller files or connect Firebase Cloud Storage.");
    }
  }

  function sortByNewest(products) {
    return products.slice().sort((a, b) => new Date(b.addedAt) - new Date(a.addedAt));
  }

  function slugify(value) {
    return String(value)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "category";
  }

  function uniqueCategoryId(name, ignoreId) {
    const base = slugify(name);
    const existing = state.categories
      .filter((category) => category.id !== ignoreId)
      .some((category) => category.id === base);
    return existing ? `${base}-${Date.now().toString(36)}` : base;
  }

  window.RAFNA_ADMIN_STORE = {
    getProducts() {
      return sortByNewest(clone(state.products));
    },

    getProduct(id) {
      const product = state.products.find((item) => item.id === id);
      return product ? clone(product) : null;
    },

    getCategories() {
      return clone(state.categories);
    },

    getCategory(id) {
      const category = state.categories.find((item) => item.id === id);
      return category ? clone(category) : null;
    },

    categoryUsage(id) {
      return state.products.filter((product) => product.categoryId === id).length;
    },

    addProduct(product) {
      const record = normalize({
        ...product,
        id: `product-${Date.now().toString(36)}`,
        price: Number(product.price),
        published: product.published !== false,
        addedAt: new Date().toISOString(),
        dateLabel: "Just now",
        isRecent: true
      });
      state.products.unshift(record);
      persistOrThrow();
      return clone(record);
    },

    updateProduct(id, updates) {
      const index = state.products.findIndex((product) => product.id === id);
      if (index === -1) throw new Error("Product not found.");
      state.products[index] = normalize({
        ...state.products[index],
        ...updates,
        id,
        price: Number(updates.price)
      });
      persistOrThrow();
      return clone(state.products[index]);
    },

    updateStockStatus(id, stockStatus) {
      const index = state.products.findIndex((product) => product.id === id);
      if (index === -1) throw new Error("Product not found.");
      state.products[index] = normalize({ ...state.products[index], stockStatus });
      persistOrThrow();
      return clone(state.products[index]);
    },

    setFeatured(id, featured) {
      const index = state.products.findIndex((product) => product.id === id);
      if (index === -1) throw new Error("Product not found.");
      state.products[index] = normalize({ ...state.products[index], featured: Boolean(featured) });
      persistOrThrow();
      return clone(state.products[index]);
    },

    setPublished(id, published) {
      const index = state.products.findIndex((product) => product.id === id);
      if (index === -1) throw new Error("Product not found.");
      state.products[index] = normalize({ ...state.products[index], published: Boolean(published) });
      persistOrThrow();
      return clone(state.products[index]);
    },

    deleteProduct(id) {
      state.products = state.products.filter((product) => product.id !== id);
      persistOrThrow();
    },

    addCategory(category) {
      const record = {
        id: uniqueCategoryId(category.name),
        name: category.name.trim(),
        description: category.description.trim(),
        image: category.image || defaultCategoryImage
      };
      state.categories.push(record);
      persistOrThrow();
      return clone(record);
    },

    updateCategory(id, updates) {
      const index = state.categories.findIndex((category) => category.id === id);
      if (index === -1) throw new Error("Category not found.");
      state.categories[index] = {
        ...state.categories[index],
        name: updates.name.trim(),
        description: updates.description.trim(),
        image: updates.image || state.categories[index].image || defaultCategoryImage
      };
      persistOrThrow();
      return clone(state.categories[index]);
    },

    deleteCategory(id) {
      if (this.categoryUsage(id) > 0) {
        throw new Error("Move or delete the products in this category first.");
      }
      state.categories = state.categories.filter((category) => category.id !== id);
      persistOrThrow();
    },

    resetDemo() {
      state = initialState();
      persistOrThrow();
    }
  };
})();
