import type { SupabaseClient } from "@supabase/supabase-js";
import type { CatalogCategory, CatalogProduct } from "./types";

export interface RawCatalogPage {
  categories: unknown[];
  products: unknown[];
}

/**
 * Boundary between RAFNA's customer-facing product model and the admin team's
 * confirmed Supabase schema. No database table or column names are assumed in
 * this public application. Implement this adapter only after the admin repo or
 * live project confirms the exact schema and relationships.
 */
export interface PublicCatalogSchemaAdapter {
  /** Must apply the actual published/visible predicates and enforce a bounded result. */
  fetchPublishedCatalog(
    client: SupabaseClient,
    options: { pageSize: number; maxItems: number }
  ): Promise<RawCatalogPage>;

  /** Must return null for a missing, deleted, unpublished, or otherwise private product. */
  fetchPublishedProduct(client: SupabaseClient, publicIdentifier: string): Promise<unknown | null>;

  /** Map confirmed database rows and resolve image references using product-images Storage. */
  mapCategory(row: unknown, client: SupabaseClient): CatalogCategory;
  mapProduct(
    row: unknown,
    categories: readonly CatalogCategory[],
    client: SupabaseClient
  ): CatalogProduct;
}

/**
 * Deliberately unconfigured until the separate admin application's real schema
 * is available. Keeping this null prevents accidental queries against the
 * unverified SQL proposal currently stored in supabase/schema.sql.
 */
export const publicCatalogSchemaAdapter: PublicCatalogSchemaAdapter | null = null;
