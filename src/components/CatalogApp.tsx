import { useEffect, useMemo, useState, type SyntheticEvent } from "react";
import { catalogErrorMessage, findPublishedProduct, loadPublicCatalog } from "../catalog/catalog-store";
import { useCatalog } from "../catalog/use-catalog";
import type { CatalogCategory, CatalogProduct, ProductSpec, StockStatus } from "../catalog/types";

function Icon({ name, className = "icon" }: { name: string; className?: string }) {
  return <svg className={className} aria-hidden="true"><use href={`#icon-${name}`} /></svg>;
}

function imageFallback(event: SyntheticEvent<HTMLImageElement>): void {
  const image = event.currentTarget;
  if (image.dataset.fallbackApplied) return;
  image.dataset.fallbackApplied = "true";
  const fallback = window.RAFNA_SITE?.fallbackImage;
  if (fallback) image.src = fallback;
}

function StockBadge({ status }: { status: StockStatus }) {
  const labels: Record<StockStatus, string> = {
    "in-stock": "In Stock",
    "out-of-stock": "Out of Stock",
    "on-request": "Available on Request"
  };
  return <span className={`stock-badge stock-${status}`}>{labels[status]}</span>;
}

function CatalogMessage({ title, detail, onRetry }: { title: string; detail: string; onRetry?: () => void }) {
  return (
    <div className="catalog-message" role="status" aria-live="polite">
      <h2>{title}</h2>
      <p>{detail}</p>
      {onRetry && <button className="btn btn-outline catalog-retry" type="button" onClick={onRetry}>Try again</button>}
    </div>
  );
}

function ProductSkeletons({ count = 4 }: { count?: number }) {
  return <>{Array.from({ length: count }, (_, index) => (
    <article className="product-card catalog-skeleton-card" key={index} aria-hidden="true">
      <div className="product-image skeleton-block" />
      <div className="product-body">
        <span className="skeleton-line skeleton-block short" />
        <span className="skeleton-line skeleton-block" />
        <span className="skeleton-line skeleton-block medium" />
      </div>
    </article>
  ))}</>;
}

function CategorySkeletons() {
  return <>{Array.from({ length: 4 }, (_, index) => <div key={index} className="category-card category-skeleton skeleton-block" aria-hidden="true" />)}</>;
}

function catalogProblem(message: string) {
  return <CatalogMessage
    title="We couldn’t load the catalogue"
    detail={message || "Please try again shortly."}
    onRetry={() => { void loadPublicCatalog(true); }}
  />;
}

function CatalogRefreshNotice({ message }: { message: string }) {
  return <CatalogMessage
    title="Showing the last loaded catalogue"
    detail={message}
    onRetry={() => { void loadPublicCatalog(true); }}
  />;
}

function compareFeaturedProducts(a: CatalogProduct, b: CatalogProduct): number {
  const featuredDifference = Number(b.featured) - Number(a.featured);
  if (featuredDifference) return featuredDifference;
  const orderA = a.featuredOrder ?? Number.MAX_SAFE_INTEGER;
  const orderB = b.featuredOrder ?? Number.MAX_SAFE_INTEGER;
  return orderA - orderB || a.name.localeCompare(b.name);
}

function CategoryCard({ category }: { category: CatalogCategory }) {
  const href = `shop.html?category=${encodeURIComponent(category.id)}`;
  return (
    <a className="category-card" href={href} aria-label={`Explore ${category.name}`}>
      <img src={category.imageUrl || window.RAFNA_SITE?.fallbackImage || ""} alt={category.name} width={640} height={672} loading="lazy" decoding="async" onError={imageFallback} />
      <div className="category-label"><span>{category.name}</span><Icon name="arrow" /></div>
    </a>
  );
}

function productDetailHref(product: CatalogProduct): string {
  const detailUrl = new URL("product.html", document.baseURI);
  const currentUrl = new URL(window.location.href);
  const shopPath = new URL("shop.html", document.baseURI).pathname;
  const indexPath = new URL("index.html", document.baseURI).pathname;
  const homePath = new URL("./", document.baseURI).pathname;
  const fallback = new URL("shop.html", document.baseURI);
  if (product.categoryId) fallback.searchParams.set("category", product.categoryId);
  const canReturnToCurrentPage = [shopPath, indexPath, homePath].includes(currentUrl.pathname);
  const returnTo = canReturnToCurrentPage
    ? `${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`
    : `${fallback.pathname}${fallback.search}`;

  detailUrl.searchParams.set("id", product.id);
  detailUrl.searchParams.set("returnTo", returnTo);
  return `${detailUrl.pathname}${detailUrl.search}`;
}

function productReturnTarget(product: CatalogProduct): { href: string; label: string } {
  const fallback = new URL("shop.html", document.baseURI);
  if (product.categoryId) fallback.searchParams.set("category", product.categoryId);
  const shopPath = new URL("shop.html", document.baseURI).pathname;
  const indexPath = new URL("index.html", document.baseURI).pathname;
  const homePath = new URL("./", document.baseURI).pathname;
  const allowedPaths = new Set([shopPath, indexPath, homePath]);
  const candidate = new URLSearchParams(window.location.search).get("returnTo");
  let target = fallback;

  if (candidate && candidate.length <= 2000) {
    try {
      const parsed = new URL(candidate, document.baseURI);
      if (parsed.origin === window.location.origin && allowedPaths.has(parsed.pathname)) target = parsed;
    } catch {
      // Use the product's own collection as a safe fallback.
    }
  }

  const categoryReturn = target.pathname === shopPath
    && target.searchParams.get("category") === product.categoryId
    && target.searchParams.get("view") !== "shop"
    && Boolean(product.categoryId);
  const label = categoryReturn
    ? `Back to ${product.categoryName || "collection"}`
    : [indexPath, homePath].includes(target.pathname)
      ? "Back to home"
      : "Back to shop";
  return { href: `${target.pathname}${target.search}${target.hash}`, label };
}

function ProductCard({ product }: { product: CatalogProduct }) {
  const href = productDetailHref(product);
  const cta = window.RAFNA_SITE?.productCta(product);
  const whatsappHref = cta ? window.RAFNA_SITE?.whatsappUrl(cta.message) || "#" : "#";
  const orderKind = cta?.kind || "order";
  const originalPrice = product.originalPrice;
  const hasOriginalPrice = typeof originalPrice === "number" && Number.isFinite(originalPrice) && originalPrice > product.price;
  return (
    <article className="product-card" id={`product-${product.id}`}>
      <div className="product-image">
        <a className="product-media-link" href={href} aria-label={`View ${product.name} details`}>
          <img src={product.imageUrl || window.RAFNA_SITE?.fallbackImage || ""} alt={product.name} width={640} height={640} loading="lazy" decoding="async" onError={imageFallback} />
        </a>
        <StockBadge status={product.stockStatus} />
      </div>
      <div className="product-body">
        <p className="product-category">{product.categoryName}</p>
        <h3 className="product-name"><a className="product-name-link" href={href}>{product.name}</a></h3>
        <p className="product-price">
          <span className="product-price-current">KSh {product.price.toLocaleString("en-KE")}</span>
          {hasOriginalPrice && <del className="product-price-original">KSh {originalPrice.toLocaleString("en-KE")}</del>}
        </p>
        <a
          className={`btn ${orderKind === "order" ? "btn-navy" : "btn-outline"} product-order is-${orderKind}`}
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          data-whatsapp={cta?.message || ""}
          data-order-trigger
          data-order-product-id={product.id}
          aria-label={cta?.ariaLabel || `Order ${product.name} on WhatsApp`}
        >
          <Icon name="whatsapp" />
          <span>Order</span>
        </a>
      </div>
    </article>
  );
}

export function CategoryRail() {
  const snapshot = useCatalog();
  if (snapshot.status === "loading" && !snapshot.catalog) return <CategorySkeletons />;
  if (!snapshot.catalog) return catalogProblem(snapshot.message);
  if (!snapshot.catalog.categories.length) return <CatalogMessage title="Collections coming soon" detail="Please check back shortly for our latest categories." />;
  return <>{snapshot.catalog.categories.slice(0, 8).map((category) => <CategoryCard key={category.id} category={category} />)}</>;
}

export function ShopCategoryBanner() {
  const snapshot = useCatalog();
  const categoryId = document.documentElement.classList.contains("category-route")
    ? new URLSearchParams(window.location.search).get("category") || ""
    : "";
  if (!categoryId) return null;

  const category = snapshot.catalog?.categories.find((item) => item.id === categoryId) || null;
  if (!snapshot.catalog && snapshot.status === "loading") {
    return <div className="category-banner-loading" aria-hidden="true"><div className="container"><span className="skeleton-line skeleton-block" /></div></div>;
  }

  const backLink = (label: string) => (
    <a className="category-back-link" href="index.html#categories" onClick={(event) => {
      const referrer = document.referrer;
      if (!referrer || window.history.length < 2) return;
      try {
        if (new URL(referrer).origin === window.location.origin) {
          event.preventDefault();
          window.history.back();
        }
      } catch {
        // Keep the collection link as a safe fallback if the referrer is invalid.
      }
    }}><Icon name="arrow-left" className="icon icon-small" />{label}</a>
  );

  if (!category) {
    return <div className="category-banner-error">
      <div className="container category-banner-copy">
        {backLink("Back to collections")}
        <h1>Collection unavailable</h1>
        <p>We couldn’t find this collection. Browse the shop or return to categories.</p>
      </div>
    </div>;
  }

  return <div className="category-banner-scene">
    <img className="category-banner-image" src={category.imageUrl || window.RAFNA_SITE?.fallbackImage || ""} alt="" width={1600} height={720} loading="eager" decoding="async" onError={imageFallback} />
    <div className="category-banner-shade" aria-hidden="true" />
    <div className="container category-banner-copy">
      {backLink("Back")}
      <p className="eyebrow category-banner-eyebrow"><span className="eyebrow-line" /> RAFNA collection</p>
      <h1>{category.name}</h1>
      <p>{category.description.trim() || "Explore our thoughtfully selected collection."}</p>
    </div>
  </div>;
}

export function FeaturedProducts() {
  const snapshot = useCatalog();
  if (snapshot.status === "loading" && !snapshot.catalog) return <ProductSkeletons count={4} />;
  if (!snapshot.catalog) return catalogProblem(snapshot.message);
  const products = snapshot.catalog.products.slice().sort(compareFeaturedProducts).slice(0, 4);
  const refreshNotice = snapshot.status === "error" ? <CatalogRefreshNotice message={snapshot.message} /> : null;
  if (!products.length) return <>{refreshNotice}<CatalogMessage title="New products are on the way" detail="There are no published products to show right now." /></>;
  return <>{refreshNotice}{products.map((product) => <ProductCard key={product.id} product={product} />)}</>;
}

interface ShopFilters {
  q: string;
  category: string;
  min: string;
  max: string;
  size: string;
  type: string;
  availability: string;
  sort: string;
}

function initialShopFilters(): ShopFilters {
  const params = new URLSearchParams(window.location.search);
  const q = params.get("q") || "";
  return {
    q,
    category: params.get("category") || "all",
    min: params.get("min") || "",
    max: params.get("max") || "",
    size: params.get("size") || "all",
    type: params.get("type") || "all",
    availability: params.get("availability") || "all",
    sort: params.get("sort") || (q ? "relevance" : "featured")
  };
}

function uniqueOptions(values: string[]): string[] {
  const seen = new Set<string>();
  return values.map((value) => value.trim()).filter((value) => {
    const key = value.toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function searchScore(product: CatalogProduct, query: string): number {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return 0;
  const name = product.name.toLowerCase();
  const searchable = [
    product.name,
    product.description,
    product.categoryName,
    ...product.keywords,
    ...product.sizes,
    ...product.types,
    ...product.variants,
    ...product.specs.map((spec: ProductSpec) => `${spec.label} ${spec.value}`)
  ].join(" ").toLowerCase();
  return terms.reduce((score, term) => score + (name.includes(term) ? 3 : searchable.includes(term) ? 1 : 0), 0);
}

export function ShopCatalogResults() {
  const snapshot = useCatalog();
  const [filters, setFilters] = useState<ShopFilters>(initialShopFilters);
  const catalog = snapshot.catalog;
  const categoryPage = document.documentElement.classList.contains("category-route");
  const categoryQuery = categoryPage ? new URLSearchParams(window.location.search).get("category") || "" : "";
  const requestedCategoryId = categoryQuery === "all" ? "" : categoryQuery;

  useEffect(() => {
    const panel = document.querySelector<HTMLElement>("#shop-filters");
    const trigger = document.querySelector<HTMLButtonElement>("#shop-filter-toggle");
    const closeButton = document.querySelector<HTMLButtonElement>("#shop-filter-close");
    const applyButton = document.querySelector<HTMLButtonElement>("#shop-filter-apply");
    const scrim = document.querySelector<HTMLButtonElement>("#shop-filter-scrim");
    if (!panel || !trigger || !scrim) return;

    const mobileQuery = window.matchMedia("(max-width: 980px)");
    const isOpen = () => document.body.classList.contains("filter-panel-open");
    const closePanel = (restoreFocus = false) => {
      document.body.classList.remove("filter-panel-open");
      scrim.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
      panel.setAttribute("role", "region");
      panel.removeAttribute("aria-modal");
      if (restoreFocus) trigger.focus();
    };
    const openPanel = () => {
      if (!mobileQuery.matches) return;
      document.body.classList.add("filter-panel-open");
      scrim.hidden = false;
      trigger.setAttribute("aria-expanded", "true");
      panel.setAttribute("role", "dialog");
      panel.setAttribute("aria-modal", "true");
      closeButton?.focus();
    };
    const togglePanel = () => isOpen() ? closePanel(true) : openPanel();
    const onScrimClick = () => closePanel(true);
    const onCloseButtonClick = () => closePanel(true);
    const onApplyButtonClick = () => closePanel(true);
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isOpen()) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closePanel(true);
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = Array.from(panel.querySelectorAll<HTMLElement>("button, input, select, [href]"))
        .filter((element) => !element.hasAttribute("disabled") && element.offsetParent !== null);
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
    };
    const onMediaChange = () => { if (!mobileQuery.matches) closePanel(); };

    trigger.addEventListener("click", togglePanel);
    closeButton?.addEventListener("click", onCloseButtonClick);
    applyButton?.addEventListener("click", onApplyButtonClick);
    scrim.addEventListener("click", onScrimClick);
    document.addEventListener("keydown", onKeyDown);
    if (typeof mobileQuery.addEventListener === "function") mobileQuery.addEventListener("change", onMediaChange);
    else mobileQuery.addListener(onMediaChange);
    return () => {
      trigger.removeEventListener("click", togglePanel);
      closeButton?.removeEventListener("click", onCloseButtonClick);
      applyButton?.removeEventListener("click", onApplyButtonClick);
      scrim.removeEventListener("click", onScrimClick);
      document.removeEventListener("keydown", onKeyDown);
      if (typeof mobileQuery.removeEventListener === "function") mobileQuery.removeEventListener("change", onMediaChange);
      else mobileQuery.removeListener(onMediaChange);
      closePanel();
    };
  }, []);

  useEffect(() => {
    const search = document.querySelector<HTMLInputElement>("#shop-search");
    if (search) search.placeholder = categoryPage ? "Search in this category..." : "Search products...";
    const filterCategory = document.querySelector<HTMLElement>("#shop-category-field");
    if (filterCategory) filterCategory.hidden = categoryPage;
  }, [categoryPage]);

  useEffect(() => {
    const form = document.querySelector<HTMLFormElement>("#shop-filter-form");
    const categorySelect = document.querySelector<HTMLSelectElement>("#shop-category");
    const sizeSelect = document.querySelector<HTMLSelectElement>("#shop-size");
    const typeSelect = document.querySelector<HTMLSelectElement>("#shop-type");
    const availabilitySelect = document.querySelector<HTMLSelectElement>("#shop-availability");
    const results = document.querySelector<HTMLElement>("#shop-results");
    const clearButton = document.querySelector<HTMLButtonElement>("#shop-clear");
    if (!form || !categorySelect || !sizeSelect || !typeSelect || !availabilitySelect || !results || !catalog) return;

    const current = filters;
    const categories = catalog.categories;
    const categoryProducts = current.category === "all"
      ? catalog.products
      : catalog.products.filter((product) => product.categoryId === current.category);
    const sizes = uniqueOptions(categoryProducts.flatMap((product) => product.sizes));
    const types = uniqueOptions(categoryProducts.flatMap((product) => product.types));

    function replaceOptions(select: HTMLSelectElement, placeholder: string, options: Array<{ id: string; name: string }>, selected: string) {
      const values = [{ id: "all", name: placeholder }, ...options];
      select.replaceChildren(...values.map((option) => new Option(option.name, option.id)));
      select.value = values.some((option) => option.id === selected) ? selected : "all";
    }

    replaceOptions(categorySelect, "All categories", categories.map((item) => ({ id: item.id, name: item.name })), current.category);
    replaceOptions(sizeSelect, "Any size", sizes.map((value) => ({ id: value, name: value })), current.size);
    replaceOptions(typeSelect, "Any type", types.map((value) => ({ id: value, name: value })), current.type);
    const adjustedFilters = { ...current };
    if (current.category !== "all" && !categories.some((item) => item.id === current.category)) adjustedFilters.category = "all";
    if (current.size !== "all" && !sizes.some((value) => value.toLowerCase() === current.size.toLowerCase())) adjustedFilters.size = "all";
    if (current.type !== "all" && !types.some((value) => value.toLowerCase() === current.type.toLowerCase())) adjustedFilters.type = "all";
    if (!["all", "in-stock", "out-of-stock", "on-request"].includes(current.availability)) adjustedFilters.availability = "all";
    if (!["featured", "relevance", "price-asc", "price-desc", "name-asc"].includes(current.sort)) adjustedFilters.sort = "featured";
    availabilitySelect.value = adjustedFilters.availability;
    const sizeField = sizeSelect.closest<HTMLElement>(".filter-field");
    const typeField = typeSelect.closest<HTMLElement>(".filter-field");
    const attributeHint = document.querySelector<HTMLElement>("#shop-filter-hint");
    if (sizeField) sizeField.hidden = sizes.length === 0;
    if (typeField) typeField.hidden = types.length === 0;
    if (attributeHint) attributeHint.hidden = sizes.length === 0 && types.length === 0;
    if (JSON.stringify(adjustedFilters) !== JSON.stringify(current)) setFilters(adjustedFilters);

    const search = document.querySelector<HTMLInputElement>("#shop-search");
    const min = document.querySelector<HTMLInputElement>("#shop-min-price");
    const max = document.querySelector<HTMLInputElement>("#shop-max-price");
    const sort = document.querySelector<HTMLSelectElement>("#shop-sort");
    if (search) search.value = current.q;
    if (min) min.value = current.min;
    if (max) max.value = current.max;
    if (sort) sort.value = adjustedFilters.sort;

    const handleFormChange = () => setFilters({
      q: search?.value || "",
      category: categorySelect.value || "all",
      min: min?.value || "",
      max: max?.value || "",
      size: sizeSelect.value || "all",
      type: typeSelect.value || "all",
      availability: availabilitySelect.value || "all",
      sort: sort?.value || "featured"
    });
    const clearAll = () => {
      const category = categoryPage ? requestedCategoryId : "all";
      setFilters({ q: "", category, min: "", max: "", size: "all", type: "all", availability: "all", sort: "featured" });
      if (search) search.value = "";
      if (min) min.value = "";
      if (max) max.value = "";
      categorySelect.value = category;
      sizeSelect.value = "all";
      typeSelect.value = "all";
      availabilitySelect.value = "all";
      if (sort) sort.value = "featured";
    };
    const handleResultClick = (event: MouseEvent) => {
      if ((event.target as Element | null)?.closest('[data-action="clear-filters"]')) clearAll();
    };
    const preventSubmit = (event: SubmitEvent) => event.preventDefault();

    form.addEventListener("submit", preventSubmit);
    form.addEventListener("input", handleFormChange);
    form.addEventListener("change", handleFormChange);
    clearButton?.addEventListener("click", clearAll);
    results.addEventListener("click", handleResultClick);
    return () => {
      form.removeEventListener("submit", preventSubmit);
      form.removeEventListener("input", handleFormChange);
      form.removeEventListener("change", handleFormChange);
      clearButton?.removeEventListener("click", clearAll);
      results.removeEventListener("click", handleResultClick);
    };
  }, [catalog, filters.category, categoryPage, requestedCategoryId]);

  useEffect(() => {
    const count = document.querySelector<HTMLElement>("#shop-count");
    if (!count) return;
    if (!catalog && snapshot.status === "loading") count.textContent = "Loading products…";
    else if (!catalog) count.textContent = "Products temporarily unavailable";
    else if (!filteredProducts.length) count.textContent = categoryPage ? "No products in this collection" : "No products found";
    else count.textContent = filteredProducts.length === 1 ? "1 product found" : `${filteredProducts.length} products found`;
  });

  useEffect(() => {
    const url = new URL(window.location.href);
    const entries: Array<[keyof ShopFilters, string]> = [
      ["q", filters.q], ["category", filters.category], ["min", filters.min],
      ["max", filters.max], ["size", filters.size], ["type", filters.type],
      ["availability", filters.availability], ["sort", filters.sort]
    ];
    entries.forEach(([key, value]) => {
      const defaultValue = key === "category" || key === "size" || key === "type" || key === "availability" ? "all" : key === "sort" ? "featured" : "";
      if (!value || value === defaultValue) url.searchParams.delete(key);
      else url.searchParams.set(key, value);
    });
    if (categoryPage) url.searchParams.delete("view");
    else if (filters.category !== "all") url.searchParams.set("view", "shop");
    else url.searchParams.delete("view");
    url.hash = "";
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  }, [filters]);

  const filteredProducts = useMemo(() => {
    if (!catalog) return [];
    const query = filters.q.trim();
    const min = filters.min === "" ? null : Number(filters.min);
    const max = filters.max === "" ? null : Number(filters.max);
    const products = catalog.products.filter((product) => {
      if (!product.published) return false;
      if (filters.category !== "all" && product.categoryId !== filters.category) return false;
      if (min !== null && Number.isFinite(min) && product.price < min) return false;
      if (max !== null && Number.isFinite(max) && product.price > max) return false;
      if (filters.size !== "all" && !product.sizes.some((size) => size.toLowerCase() === filters.size.toLowerCase())) return false;
      if (filters.type !== "all" && !product.types.some((type) => type.toLowerCase() === filters.type.toLowerCase())) return false;
      if (filters.availability !== "all" && product.stockStatus !== filters.availability) return false;
      if (query && searchScore(product, query) === 0) return false;
      return true;
    });

    if (filters.sort === "price-asc") products.sort((a, b) => a.price - b.price);
    else if (filters.sort === "price-desc") products.sort((a, b) => b.price - a.price);
    else if (filters.sort === "name-asc") products.sort((a, b) => a.name.localeCompare(b.name));
    else if (filters.sort === "relevance") products.sort((a, b) => searchScore(b, query) - searchScore(a, query) || a.name.localeCompare(b.name));
    else products.sort(compareFeaturedProducts);
    return products;
  }, [catalog, filters]);

  if (!catalog && snapshot.status === "loading") return <ProductSkeletons count={6} />;
  if (!catalog) return catalogProblem(snapshot.message);
  const refreshNotice = snapshot.status === "error" ? <CatalogRefreshNotice message={snapshot.message} /> : null;
  const selectedCategory = catalog.categories.find((category) => category.id === requestedCategoryId);
  if (categoryPage && !selectedCategory) {
    return <>{refreshNotice}<div className="shop-empty">
      <span className="empty-icon"><Icon name="box" /></span>
      <h2>Collection not found</h2>
      <p>This collection may no longer be available. Browse the current categories to continue.</p>
      <a className="btn btn-navy" href="index.html#categories">Browse categories</a>
    </div></>;
  }
  if (!filteredProducts.length) {
    const hasProductFilters = Boolean(
      filters.q || filters.min || filters.max || filters.size !== "all" || filters.type !== "all" || filters.availability !== "all"
    );
    return <>{refreshNotice}<div className="shop-empty">
      <span className="empty-icon"><Icon name="search" /></span>
      <h2>{categoryPage && !hasProductFilters ? "No products in this category yet" : "No products match these filters"}</h2>
      <p>{categoryPage && !hasProductFilters
        ? "This collection is being updated. Explore another category or check back soon."
        : "Try adjusting your search or filters to see more products."}</p>
      {hasProductFilters
        ? <button className="btn btn-navy" type="button" data-action="clear-filters">Clear filters</button>
        : <a className="btn btn-outline" href="index.html#categories">Browse categories</a>}
    </div></>;
  }
  return <>{refreshNotice}{filteredProducts.map((product) => <ProductCard key={product.id} product={product} />)}</>;
}

function ProductDetailSkeleton() {
  return <div className="product-detail-skeleton" aria-hidden="true">
    <div className="skeleton-media skeleton-block" />
    <div className="skeleton-copy">
      <span className="skeleton-line skeleton-block short" />
      <span className="skeleton-line skeleton-block title" />
      <span className="skeleton-line skeleton-block price" />
      <span className="skeleton-line skeleton-block" />
      <span className="skeleton-line skeleton-block medium" />
      <span className="skeleton-line skeleton-block button" />
    </div>
  </div>;
}

function ProductNotFound() {
  useEffect(() => {
    document.title = "Product not found | RAFNA Investments";
    const breadcrumb = document.querySelector<HTMLElement>("#breadcrumb-name");
    if (breadcrumb) breadcrumb.textContent = "Product not found";
  }, []);
  return <section className="product-not-found">
    <span className="empty-icon"><Icon name="box" /></span>
    <h1>We couldn’t find that product</h1>
    <p>It may have been removed or is no longer available. Browse the full catalogue to find something similar.</p>
    <a className="btn btn-navy" href="shop.html">Browse all products</a>
  </section>;
}

function ProductLoadError({ message }: { message: string }) {
  return <section className="product-not-found">
    <span className="empty-icon"><Icon name="box" /></span>
    <h1>Product details are temporarily unavailable</h1>
    <p>{message || "Please try again soon."}</p>
    <a className="btn btn-navy" href="shop.html">Browse all products</a>
  </section>;
}

function ProductDetail({ product }: { product: CatalogProduct }) {
  const [activeImage, setActiveImage] = useState(0);
  const [size, setSize] = useState(product.sizes[0] || "");
  const [variant, setVariant] = useState(product.variants[0] || "");
  const images = product.images.length ? product.images : product.imageUrl ? [product.imageUrl] : [];
  const originalPrice = product.originalPrice;
  const hasOriginalPrice = typeof originalPrice === "number" && Number.isFinite(originalPrice) && originalPrice > product.price;
  const returnTarget = productReturnTarget(product);
  const cta = window.RAFNA_SITE?.productCta(product, { size, variant });

  useEffect(() => {
    document.title = `${product.name} | RAFNA Investments`;
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (description) description.content = `${product.name} — ${product.description}`.slice(0, 160);
    const breadcrumb = document.querySelector<HTMLElement>("#breadcrumb-name");
    if (breadcrumb) breadcrumb.textContent = product.name;
    const detail = document.querySelector<HTMLElement>("#product-detail");
    detail?.setAttribute("aria-busy", "false");
    if (detail) {
      window.RAFNA_SITE?.hydrateBusinessInfo(detail);
      window.RAFNA_SITE?.hydrateWhatsAppLinks(detail);
    }
  }, [product]);

  return <section className="product-detail-grid">
    <div className="product-gallery">
      <div className="gallery-main">
        <img className="gallery-main-image" src={images[activeImage] || window.RAFNA_SITE?.fallbackImage || ""} alt={`${product.name} — view ${activeImage + 1}`} width={1024} height={1024} loading="eager" decoding="async" onError={imageFallback} />
      </div>
      {images.length > 1 && <div className="gallery-thumbs" aria-label="Product image gallery">
        {images.map((image, index) => <button key={`${image}-${index}`} className={`gallery-thumb${index === activeImage ? " is-active" : ""}`} type="button" onClick={() => setActiveImage(index)} aria-label={`Show image ${index + 1} of ${images.length}`} aria-pressed={index === activeImage}>
          <img src={image} alt="" width={80} height={80} loading="lazy" decoding="async" onError={imageFallback} />
        </button>)}
      </div>}
    </div>
    <div className="product-info">
      <p className="eyebrow"><span className="eyebrow-line" /> {product.categoryName}</p>
      <h1>{product.name}</h1>
      <div className="product-meta-line">
        <p className="product-detail-price">KSh {product.price.toLocaleString("en-KE")}</p>
        {hasOriginalPrice && <p className="product-detail-original"><del>KSh {originalPrice.toLocaleString("en-KE")}</del></p>}
        <StockBadge status={product.stockStatus} />
      </div>
      <p className="product-detail-description">{product.description || "Contact us for more information about this product and available options."}</p>
      {(product.sizes.length > 0 || product.variants.length > 0) && <div className="product-options">
        {product.sizes.length > 0 && <div className="product-option">
          <label htmlFor="product-size">Size</label>
          <select className="input select-input" id="product-size" value={size} onChange={(event) => setSize(event.target.value)}>
            {product.sizes.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </div>}
        {product.variants.length > 0 && <div className="product-option">
          <label htmlFor="product-variant">Variant</label>
          <select className="input select-input" id="product-variant" value={variant} onChange={(event) => setVariant(event.target.value)}>
            {product.variants.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </div>}
      </div>}
      <div className="product-order-panel">
        <a className={`btn ${product.stockStatus === "in-stock" ? "btn-gold" : "btn-outline"} product-whatsapp-btn is-${cta?.kind || "order"}`} href={cta ? window.RAFNA_SITE?.whatsappUrl(cta.message) : "#"} target="_blank" rel="noopener noreferrer" data-whatsapp={cta?.message || ""} data-order-trigger data-order-product-id={product.id} data-order-size={size} data-order-variant={variant} aria-label={cta?.ariaLabel || `Order ${product.name} on WhatsApp`}>
          <Icon name="whatsapp" /><span>Order</span>
        </a>
        <p className={`stock-note${product.stockStatus === "out-of-stock" ? " stock-note-warning" : ""}`}>
          {product.stockStatus === "out-of-stock"
            ? "This product is currently out of stock. Send a WhatsApp restocking enquiry instead."
            : product.stockStatus === "on-request"
              ? "Available on request. Send a WhatsApp enquiry and we will confirm availability."
              : "Review and send your WhatsApp order request. Rafna Investments will confirm availability and details."}
        </p>
      </div>
      <div className="product-support" aria-label="Customer support">
        <p>Need help before ordering?</p>
        <div className="product-support-links">
          <a data-business-phone href="tel:" aria-label="Call Rafna Investments"><span data-business-phone-text /></a>
          <a data-whatsapp={`I have a question about ${product.name}.`} href="#" aria-label={`Ask Rafna Investments about ${product.name}`}>WhatsApp support</a>
          <a data-business-location href="#" target="_blank" rel="noopener noreferrer"><span data-business-location-text /><span>Get directions</span></a>
        </div>
      </div>
      <div className="product-specs">
        <h2>Product specifications</h2>
        {product.specs.length ? <dl className="spec-list">{product.specs.map((spec) => <div className="spec-row" key={`${spec.label}-${spec.value}`}><dt>{spec.label}</dt><dd>{spec.value}</dd></div>)}</dl> : <p className="product-spec-empty">Specifications will be added soon.</p>}
      </div>
      <a className="back-link product-back-link" href={returnTarget.href}><Icon name="arrow-left" className="icon icon-small" /> {returnTarget.label}</a>
    </div>
  </section>;
}

export function ProductDetailPage() {
  const snapshot = useCatalog();
  const identifier = new URLSearchParams(window.location.search).get("id") || "";
  const [lookedUpProduct, setLookedUpProduct] = useState<CatalogProduct | null>(null);
  const [lookupFinished, setLookupFinished] = useState(false);
  const [lookupError, setLookupError] = useState("");
  const listedProduct = snapshot.catalog?.products.find((item) => item.id === identifier) || null;

  useEffect(() => {
    const detail = document.querySelector<HTMLElement>("#product-detail");
    detail?.setAttribute("aria-busy", String(snapshot.status === "loading" && !snapshot.catalog));
  }, [snapshot.status, snapshot.catalog]);

  useEffect(() => {
    setLookedUpProduct(null);
    setLookupFinished(false);
    setLookupError("");
    if (!identifier || !snapshot.catalog || listedProduct) return;
    let active = true;
    void findPublishedProduct(identifier).then((product) => {
      if (!active) return;
      setLookedUpProduct(product);
      setLookupFinished(true);
    }).catch((error: unknown) => {
      if (!active) return;
      setLookupError(catalogErrorMessage(error));
      setLookupFinished(true);
    });
    return () => { active = false; };
  }, [identifier, snapshot.catalog, listedProduct]);

  const product = listedProduct || lookedUpProduct;
  if (!product && snapshot.status === "loading") return <ProductDetailSkeleton />;
  if (!product && snapshot.status === "error") return <ProductLoadError message={snapshot.message} />;
  if (!product && lookupError) return <ProductLoadError message={lookupError} />;
  if (!product && lookupFinished) return <ProductNotFound />;
  if (!product && snapshot.status === "ready") return <ProductNotFound />;
  if (!product) return <ProductDetailSkeleton />;
  return <>
    {snapshot.status === "error" && snapshot.catalog && <CatalogRefreshNotice message={snapshot.message} />}
    <ProductDetail key={product.id} product={product} />
  </>;
}

export function RelatedProducts() {
  const snapshot = useCatalog();
  const identifier = new URLSearchParams(window.location.search).get("id") || "";
  const current = snapshot.catalog?.products.find((product) => product.id === identifier) || null;
  const candidates = snapshot.catalog?.products.filter((product) => product.id !== current?.id) || [];
  const sameCategory = current ? candidates.filter((product) => product.categoryId === current.categoryId) : [];
  const related = [...sameCategory, ...candidates.filter((product) => !sameCategory.includes(product))].slice(0, 4);

  useEffect(() => {
    const section = document.querySelector<HTMLElement>("#related-section");
    if (!section) return;
    const settled = snapshot.status !== "loading" || Boolean(snapshot.catalog);
    section.hidden = settled && related.length === 0;
    section.setAttribute("aria-busy", String(!settled));
  }, [snapshot.status, snapshot.catalog, related.length]);

  if (!snapshot.catalog && snapshot.status === "loading") return <ProductSkeletons count={4} />;
  if (!related.length) return null;
  return <>{related.map((product) => <ProductCard key={product.id} product={product} />)}</>;
}
