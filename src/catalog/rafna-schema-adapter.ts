import type { SupabaseClient } from "@supabase/supabase-js";
import { getPublicStorageUrl } from "../supabase/client";
import type { PublicCatalogSchemaAdapter, RawCatalogPage } from "./schema-contract";
import type { CatalogCategory, CatalogProduct, StockStatus } from "./types";

// These are the existing columns supplied for the RAFNA catalogue. Keep this
// list aligned with the deployed schema; do not add guessed aliases here.
const CATEGORY_COLUMNS = [
  "id",
  "name",
  "slug",
  "description",
  "image_path",
  "is_visible",
  "is_featured",
  "featured_order",
  "display_order"
].join(",");

const PRODUCT_COLUMNS = [
  "id",
  "title",
  "slug",
  "category_id",
  "price",
  "original_price",
  "main_image_path",
  "stock_quantity",
  "stock_status",
  "status",
  "is_featured",
  "featured_order"
].join(",");

type Row = Record<string, unknown>;

function asRow(value: unknown): Row {
  return value && typeof value === "object" ? value as Row : {};
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function nullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function toStockStatus(value: unknown): StockStatus {
  const normalized = asString(value).toLowerCase().replace(/[_\s]+/g, "-");
  if (normalized === "in-stock") return "in-stock";
  if (normalized === "out-of-stock") return "out-of-stock";
  if (normalized === "on-request") return "on-request";
  throw new Error(`Unsupported products.stock_status value: ${normalized || "empty"}`);
}

function throwQueryError(resource: string, error: { code?: string; message?: string } | null): void {
  if (!error) return;
  const failure = new Error(error.message || `Supabase ${resource} query failed.`);
  Object.assign(failure, { code: error.code, resource });
  throw failure;
}

function mapCategory(rowValue: unknown, _client: SupabaseClient): CatalogCategory {
  const row = asRow(rowValue);
  const imagePath = asString(row.image_path);
  return {
    id: asString(row.id),
    slug: asString(row.slug),
    name: asString(row.name),
    description: asString(row.description),
    imageUrl: imagePath ? getPublicStorageUrl(imagePath) : "",
    published: row.is_visible === true,
    featured: row.is_featured === true,
    featuredOrder: nullableNumber(row.featured_order),
    displayOrder: nullableNumber(row.display_order)
  };
}

function mapProduct(
  rowValue: unknown,
  categories: readonly CatalogCategory[],
  _client: SupabaseClient
): CatalogProduct {
  const row = asRow(rowValue);
  const id = asString(row.id);
  const categoryId = asString(row.category_id);
  const imagePath = asString(row.main_image_path);
  const imageUrl = imagePath ? getPublicStorageUrl(imagePath) : "";
  const category = categories.find((item) => item.id === categoryId);

  return {
    id,
    slug: asString(row.slug),
    name: asString(row.title),
    // The confirmed public columns do not include a product description or
    // option lists, so do not query or invent those fields.
    description: "",
    price: Number(row.price),
    originalPrice: nullableNumber(row.original_price),
    stockQuantity: nullableNumber(row.stock_quantity),
    featuredOrder: nullableNumber(row.featured_order),
    categoryId,
    categoryName: category?.name || "",
    imageUrl,
    images: imageUrl ? [imageUrl] : [],
    sizes: [],
    types: [],
    variants: [],
    keywords: [],
    specs: [],
    stockStatus: toStockStatus(row.stock_status),
    featured: row.is_featured === true,
    published: row.status === "published"
  };
}

async function fetchPublishedCatalog(
  client: SupabaseClient,
  options: { pageSize: number; maxItems: number }
): Promise<RawCatalogPage> {
  const pageSize = Math.max(1, Math.min(100, Math.floor(options.pageSize) || 50));
  const maxItems = Math.max(pageSize, Math.min(1000, Math.floor(options.maxItems) || 200));

  const categoryResult = await client
    .from("categories")
    .select(CATEGORY_COLUMNS)
    .eq("is_visible", true)
    .order("is_featured", { ascending: false })
    .order("featured_order", { ascending: true, nullsFirst: false })
    .order("display_order", { ascending: true, nullsFirst: false })
    .limit(maxItems);
  throwQueryError("categories", categoryResult.error);

  const products: unknown[] = [];
  for (let start = 0; start < maxItems; start += pageSize) {
    const end = Math.min(start + pageSize, maxItems) - 1;
    const productResult = await client
      .from("products")
      .select(PRODUCT_COLUMNS)
      .eq("status", "published")
      // Intentionally do not filter by stock_quantity: zero-stock products
      // remain visible and use stock_status to offer a restocking enquiry.
      .order("is_featured", { ascending: false })
      .order("featured_order", { ascending: true, nullsFirst: false })
      .order("id", { ascending: true })
      .range(start, end);
    throwQueryError("products", productResult.error);

    const page = productResult.data || [];
    products.push(...page);
    if (page.length < end - start + 1) break;
  }

  return { categories: categoryResult.data || [], products };
}

async function fetchPublishedProduct(client: SupabaseClient, publicIdentifier: string): Promise<unknown | null> {
  const field = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(publicIdentifier)
    ? "id"
    : "slug";
  const result = await client
    .from("products")
    .select(PRODUCT_COLUMNS)
    .eq("status", "published")
    .eq(field, publicIdentifier)
    .maybeSingle();
  throwQueryError("product detail", result.error);
  return result.data;
}

export const publicCatalogSchemaAdapter: PublicCatalogSchemaAdapter = {
  fetchPublishedCatalog,
  fetchPublishedProduct,
  mapCategory,
  mapProduct
};
