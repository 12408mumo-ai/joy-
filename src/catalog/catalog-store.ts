import type { SupabaseClient } from "@supabase/supabase-js";
import { getPublicStorageUrl, getSupabaseClient } from "../supabase/client";
import { publicCatalogSchemaAdapter } from "./schema-contract";
import type { CatalogCategory, CatalogProduct, PublicCatalog, StockStatus } from "./types";

const CACHE_KEY = "rafna-public-catalog-v2";
const CACHE_TTL_MS = 45_000;
const PAGE_SIZE = 50;
const MAX_ITEMS = 200;

export interface CatalogSnapshot {
  status: "loading" | "ready" | "error";
  catalog: PublicCatalog | null;
  message: string;
  refreshedAt: number;
}

let snapshot: CatalogSnapshot = readCache();
let request: Promise<PublicCatalog | null> | null = null;
let expiresAt = snapshot.status === "ready" ? snapshot.refreshedAt + CACHE_TTL_MS : 0;
let legacyCatalogPublished = false;
const listeners = new Set<() => void>();

function readCache(): CatalogSnapshot {
  if (typeof window === "undefined") {
    return { status: "loading", catalog: null, message: "", refreshedAt: 0 };
  }

  try {
    const cached = JSON.parse(window.sessionStorage.getItem(CACHE_KEY) || "null");
    if (cached?.catalog && Date.now() - Number(cached.refreshedAt) < CACHE_TTL_MS) {
      return {
        status: "ready",
        catalog: cached.catalog as PublicCatalog,
        message: "",
        refreshedAt: Number(cached.refreshedAt)
      };
    }
  } catch {
    // A blocked or malformed session cache is safe to ignore.
  }

  return { status: "loading", catalog: null, message: "", refreshedAt: 0 };
}

function notify(): void {
  listeners.forEach((listener) => listener());
}

function publishLegacyCatalog(catalog: PublicCatalog): void {
  if (typeof window === "undefined") return;
  const productUrl = (id: string) => `product.html?id=${encodeURIComponent(id)}`;
  window.RAFNA_CATALOG_DATA = {
    categories: catalog.categories.map((category) => ({
      ...category,
      image: category.imageUrl,
      href: `shop.html?category=${encodeURIComponent(category.id)}`
    })),
    products: catalog.products.map((product) => ({
      ...product,
      category: product.categoryName,
      priceLabel: `KSh ${product.price.toLocaleString("en-KE")}`,
      image: product.imageUrl,
      alt: product.name,
      href: productUrl(product.id)
    }))
  };
  window.dispatchEvent(new CustomEvent("rafna:catalog-updated"));
  legacyCatalogPublished = true;
}

function validStockStatus(value: unknown): value is StockStatus {
  return value === "in-stock" || value === "out-of-stock" || value === "on-request";
}

function validateCategory(category: CatalogCategory): CatalogCategory | null {
  if (!category || typeof category.id !== "string" || !category.id.trim()) return null;
  if (typeof category.name !== "string" || !category.name.trim()) return null;
  return {
    ...category,
    id: category.id.trim(),
    name: category.name.trim(),
    description: String(category.description || ""),
    imageUrl: category.imageUrl ? getPublicStorageUrl(category.imageUrl) : ""
  };
}

function validateProduct(product: CatalogProduct): CatalogProduct | null {
  if (!product || typeof product.id !== "string" || !product.id.trim()) return null;
  if (typeof product.name !== "string" || !product.name.trim()) return null;
  if (!Number.isFinite(Number(product.price)) || Number(product.price) <= 0) return null;
  if (!validStockStatus(product.stockStatus)) return null;
  if (product.published !== true) return null;

  const images = Array.isArray(product.images) ? product.images : [];
  const imageUrl = product.imageUrl || images[0] || "";
  return {
    ...product,
    id: product.id.trim(),
    name: product.name.trim(),
    description: String(product.description || ""),
    price: Number(product.price),
    categoryId: String(product.categoryId || ""),
    categoryName: String(product.categoryName || ""),
    imageUrl: imageUrl ? getPublicStorageUrl(imageUrl) : "",
    images: (images.length ? images : imageUrl ? [imageUrl] : []).map(getPublicStorageUrl),
    sizes: Array.isArray(product.sizes) ? product.sizes.map(String) : [],
    types: Array.isArray(product.types) ? product.types.map(String) : [],
    variants: Array.isArray(product.variants) ? product.variants.map(String) : [],
    keywords: Array.isArray(product.keywords) ? product.keywords.map(String) : [],
    specs: Array.isArray(product.specs) ? product.specs : [],
    featured: Boolean(product.featured),
    published: true
  };
}

function mapAndValidateCatalog(
  raw: { categories: unknown[]; products: unknown[] },
  adapter: NonNullable<typeof publicCatalogSchemaAdapter>,
  client: SupabaseClient
): PublicCatalog {
  const categories = raw.categories
    .map((row) => validateCategory(adapter.mapCategory(row, client)))
    .filter((category): category is CatalogCategory => category !== null && category.published !== false);
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const products = raw.products
    .map((row) => validateProduct(adapter.mapProduct(row, categories, client)))
    .filter((product): product is CatalogProduct => product !== null)
    .map((product) => ({
      ...product,
      categoryName: product.categoryName || categoryById.get(product.categoryId)?.name || ""
    }));
  return { categories, products };
}

export function subscribeCatalog(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getCatalogSnapshot(): CatalogSnapshot {
  return snapshot;
}

export function catalogErrorMessage(error: unknown): string {
  const failure = error && typeof error === "object" ? error as {
    message?: unknown;
    resource?: unknown;
    code?: unknown;
  } : {};
  const detail = typeof failure.message === "string" && failure.message.trim()
    ? failure.message.trim()
    : "The request failed without an error message.";
  const resource = typeof failure.resource === "string" ? failure.resource : "";
  const code = typeof failure.code === "string" && failure.code ? ` (${failure.code})` : "";
  const request = resource ? `The public ${resource} request failed${code}.` : "The public catalogue request failed.";
  return `${request} ${detail}`;
}

export async function loadPublicCatalog(force = false): Promise<PublicCatalog | null> {
  if (request) return request;
  if (!force && snapshot.status === "ready" && Date.now() < expiresAt) {
    if (snapshot.catalog && !legacyCatalogPublished) publishLegacyCatalog(snapshot.catalog);
    return snapshot.catalog;
  }

  snapshot = {
    status: snapshot.catalog ? "ready" : "loading",
    catalog: snapshot.catalog,
    message: "",
    refreshedAt: snapshot.refreshedAt
  };
  notify();

  request = (async () => {
    try {
      const client = getSupabaseClient();
      const raw = await publicCatalogSchemaAdapter.fetchPublishedCatalog(client, {
        pageSize: PAGE_SIZE,
        maxItems: MAX_ITEMS
      });
      const catalog = mapAndValidateCatalog(raw, publicCatalogSchemaAdapter, client);
      const refreshedAt = Date.now();
      snapshot = { status: "ready", catalog, message: "", refreshedAt };
      expiresAt = refreshedAt + CACHE_TTL_MS;
      try {
        window.sessionStorage.setItem(CACHE_KEY, JSON.stringify({ catalog, refreshedAt }));
      } catch {
        // Session cache is an optimization only; the current page still works.
      }
      publishLegacyCatalog(catalog);
      notify();
      return catalog;
    } catch (error) {
      snapshot = {
        status: "error",
        catalog: snapshot.catalog,
        message: catalogErrorMessage(error),
        refreshedAt: snapshot.refreshedAt
      };
      notify();
      return null;
    } finally {
      request = null;
    }
  })();

  return request;
}

export async function findPublishedProduct(identifier: string): Promise<CatalogProduct | null> {
  const catalog = await loadPublicCatalog();
  if (!catalog) return null;
  const existing = catalog.products.find((product) => product.id === identifier);
  if (existing) return existing;

  const client = getSupabaseClient();
  const row = await publicCatalogSchemaAdapter.fetchPublishedProduct(client, identifier);
  if (!row) return null;
  const mapped = validateProduct(publicCatalogSchemaAdapter.mapProduct(row, catalog.categories, client));
  if (!mapped) return null;
  const category = catalog.categories.find((item) => item.id === mapped.categoryId);
  const product = { ...mapped, categoryName: mapped.categoryName || category?.name || "" };
  const updatedCatalog: PublicCatalog = {
    ...catalog,
    products: [...catalog.products.filter((item) => item.id !== product.id), product]
  };
  snapshot = { ...snapshot, catalog: updatedCatalog };
  try {
    window.sessionStorage.setItem(CACHE_KEY, JSON.stringify({ catalog: updatedCatalog, refreshedAt: snapshot.refreshedAt }));
  } catch {
    // The current route remains usable when browser storage is unavailable.
  }
  publishLegacyCatalog(updatedCatalog);
  notify();
  return product;
}

export function startCatalogRevalidation(): void {
  if (typeof window === "undefined") return;
  const revalidateIfStale = () => {
    if (document.visibilityState === "hidden") return;
    if (snapshot.status === "ready" && Date.now() >= expiresAt) void loadPublicCatalog(true);
  };
  window.addEventListener("focus", revalidateIfStale);
  document.addEventListener("visibilitychange", revalidateIfStale);
}
